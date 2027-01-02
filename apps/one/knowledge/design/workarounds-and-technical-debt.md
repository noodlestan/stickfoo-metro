# Design: Tone and Solid Workarounds, Technical Debt

**Purpose:** Record the platform workarounds the musical service layer depends on, and the technical debt accepted with the port.

Paths use the roots defined in the [musical service layer ADR](../adr/musical-service-layer.md). Each workaround lists the symptom it prevents and where it lives; each debt item lists its risk and intended remedy.

## Workarounds

### W1. `timeSignature = 1` must be set before any position string is parsed

Tone parses `"100:0:0"` as 100 _bars_ under the current time signature (default 4), i.e. 400 quarters of ticks. `Transport` is the owner: `createTransportService` sets `transport.timeSignature = 1` as its first statement, before `rewind()`/loop assignments (including the loop effect's position/loop strings), so the first component reads as cumulative quarters. (The PoC set it in `ToneService.start()` — too late for creation-time assignments.) The `Tone` service assignment is retained as a harmless redundancy.

### W2. Derive musical time from scheduled seconds inside callbacks

Tone invokes scheduled callbacks ahead of their audio time (lookahead, default 0.1s). Reading `transport.position` at invocation returns ticks at _now_, lagging by the lookahead and pre-dating a loop wrap. The tick, UI tick, and `loopStart` handling therefore convert the callback's scheduled seconds with `transport.getTicksAtTime(seconds)` and map ticks to `FooTime` with our own conversion. Position-string parsing (`fromToneTime`) is kept only for registration-time reads outside callbacks. This also avoids the Tone warning "Events scheduled inside of scheduled callbacks should use the passed in scheduling time", which the position getter triggers internally via a no-argument `toSeconds()`.

### W3. `loopStart` event arguments are in different domains

Tone emits `loopStart(tickTime, elapsedTransportSeconds)`: the first argument is context time (the scheduled boundary), the second is elapsed transport seconds. Only the first may be passed to `getTicksAtTime`. Passing the second yields ticks hundreds of quarters out, resets schedules into the fallback measure, and silences clicks from the second loop onward. The handler uses the first argument with a first-measure fallback.

### W4. Loop enable ordering against Tone's loop-value stamp

Tone's `loop` setter stamps a timeline value at `now()` (lookahead-shifted); ticks already in flight evaluate the previous retained value. `applyLoopWindow` therefore sets `loopStart`/`loopEnd` first and `loop = true` last (and `loop = false` explicitly when off), so an in-flight tick never pairs new points with stale loop state for more than the stamp window.

### W5. Flash sync through `Draw`

Callbacks run a lookahead before their audio time, so setting the UI `time` signal inside the `32n` callback makes Flash anticipate clicks by ~100ms (a third of a beat at 200bpm). UI updates are deferred with `getDraw().schedule(..., seconds)` to their audio time. Signature sync for audio decisions stays immediate where the scheduler needs it; the measure tracker dedupes double pushes.

### W6. `createRoot` around memo/effect singletons

Service singletons are created at module import, outside any Solid root. Effects, memos, and cleanups created there warn ("computations created outside a `createRoot`…") and are never disposed. Singleton construction in `Song`, `Signature`, `Timeline`, `Transport`, and `Metronome` index files is wrapped in `createRoot`, making the app-lifetime computations owned. Signal-only singletons need no wrap.

### W7. Quarter units vs signature-beat units

`FooMeasure.beats` and `startBeat` are quarters; `FooTime.beat`/`frame` and interval sizes are signature-beat units. Every crossing between the two must scale by `4 / div` (see `addBeats`, `fooTimeFromQuarters`). The PoC mixed these up in `nextBeat`/`nextFrame` comparisons, the past-end clamp, and `addBeats` — all fixed and pinned by div-8 tests. Contributors must keep the discipline: compare beats to `signature.num`, quarters to `beats`/`startBeat`.

### W8. Detached-dialog `showModal` deferral (pre-existing)

`src/app/settings/deferDetachedDialogShow.ts` monkey-patches `HTMLDialogElement.showModal` to defer detached dialogs until connected, working around `@no-comply/standard-ui@0.0.13`. Remove it (and the `onDiscard` reliance; `onClose` is the reliable dismissal sync) when the upstream fix is installed.

### W9. AudioContext startup warnings (pre-existing)

Creating samplers at import time makes Tone attempt to start its context before a user gesture, logging "An AudioContext was prevented from starting automatically". This predates the port (the baseline slot sampler did the same). Deferring sampler creation to first `start()` would silence it; accepted for now.

## Technical Debt

- **D1. Import-time seeding (sanctioned MVP composition).** App-lifetime `index.ts` singletons are composed outside the providers in the seed order `SongParts` → `Song` → `Signature` → `Timeline` → `Transport` → `Metronome`/`CurrentMeasure`; `Song` seeds the default song at import, and `Transport/index.ts` calls `setLoopOn(songService.loop().on)` at import. The sanctioned Tone access points are `getTransport()` in the `Transport` factory, `getDraw()` there, and the `Tone` service. Its remedy — explicit entry-point graph construction and Tone transport injection into `createTransportService` — remains deferred to library extraction / post-MVP entry-point construction, not an open defect of this plan.
- **D2. Mock fidelity limits.** The transport double derives `getTicksAtTime` from a mutable `position` string and ignores its argument by default, so tests can pass while real Tone contract details (argument domains, loop stamps, lookahead) are violated — this hid two production defects. Tests now pin the known contracts, but real timing behaviour is only verifiable by listening in a browser (see [testing and mocking](testing-and-mocking.md)).
- **D3. Dual time-derivation paths.** Registration-time reads parse the `position` string; callback-time reads use ticks. Both must stay consistent with the same conversion helpers.
- **D4. Loop-window application is belt-and-braces.** The window is applied at `start()` and by an effect keyed on `loopCount` (`jumpToTime` refreshes the sounding snapshot without applying the window). Correct today, but the coupling is indirect; a single explicit `applyLoopWindow` call site at each sync boundary would be clearer.
- **D5. Unproven beyond one bar.** Multi-measure arrangements are unit-tested as pure data, but only the single-measure loop has been heard in a real browser. Loop subranges (stored `loop.start`/`loop.end`) are ignored by `getLoopWindow`; there is no true pause API (`stop()` is pause+rewind); subdivisions are hard-coded by `div` rather than a user setting; Settings hard-codes `DEFAULT_PART_ID`. All are roadmap seams, not current defects.
- **D6. Sanctioned-mandated dependencies.** `@noodlestan/tsconfig` and `@noodlestan/conventions-unit-tests` stay in the root `package.json` despite having no references in this repository: the peer registry Dependency Set `Root TS` mandates them, and `peer:check` fails if either is removed.
- **D7. Shared tsconfig strictness relaxed in the app.** `apps/one/tsconfig.json` extends `@noodlestan/tsconfig/vite/tsconfig-solid.json` but overrides `declaration: false`, `noPropertyAccessFromIndexSignature: false`, and `noUncheckedIndexedAccess: false` to match the pre-existing codebase without refactoring it in the tsconfig commit. Sites: `BeatSpaces.tsx:26` (SCSS-module class access `styles.BeatSpaces`), `Flash.tsx:18,20,23` (computed `classList` key + module accesses), `createTransportService.test.ts:123`, `VisualizationScreen.test.tsx:465`, `getRepeatCallback.ts:23` (record index access on transport handlers), and `contextMock.ts:4`/`contextResumeMock.ts:4` (TS2742 on hoisted Vitest chunk types under `declaration`). Remedy: typed SCSS-module declarations and bracket-access fixes, then delete the overrides. The root `tsconfig.json` is an editor config only (Vite-Solid base); `$APP` remains the compilation authority.
- **D8. Coverage thresholds held at demo values.** `vite.config.ts` carries the standard-ui-demo Vitest pattern (`include: src/**`, `v8`, text reporters, thresholds `lines/functions/statements ≥ 90`, `branches ≥ 70`) with the demo's values unlowered; current `src/**` coverage measures Statements 94.93%, Branches 78.86%, Functions 96.86%, Lines 94.73%, so no lowering was required. The separate demo `vitest.config.ts` file must not be copied verbatim: Vitest prefers it over `vite.config.ts` and loses the Solid plugin pipeline (JSX parse failures). Thresholds are global only; concentrated gaps (`deferDetachedDialogShow.ts`, `Date` fallback branches in utilities) stay visible in per-file reports.
