# Design: Tone and Solid Workarounds, Technical Debt

**Purpose:** Record the platform workarounds the musical service layer depends on, and the technical debt accepted with the port.

Paths use the roots defined in the [musical service layer ADR](../adr/musical-service-layer.md). Each workaround lists the symptom it prevents and where it lives; each debt item lists its risk and intended remedy.

## Workarounds

### W1. `timeSignature = 1` must be set before any position string is parsed

Tone parses `"100:0:0"` as 100 _bars_ under the current time signature (default 4), i.e. 400 quarters of ticks. The port sets `transport.timeSignature = 1` as the first statement of `createTransportService`, before `rewind()` and the loop effect assign position/loop strings, so the first component reads as cumulative quarters. (The PoC set it in `ToneService.start()` — too late for creation-time assignments.) The redundant assignment in the Tone service is harmless.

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

`src/app/settings/deferDetachedDialogShow.ts` monkey-patches `HTMLDialogElement.showModal` to defer detached dialogs until connected, working around `@no-comply/standard-ui@0.0.11`. Remove it (and the `onDiscard` reliance; `onClose` is the reliable dismissal sync) when the upstream fix is installed.

### W9. AudioContext startup warnings (pre-existing)

Creating samplers at import time makes Tone attempt to start its context before a user gesture, logging "An AudioContext was prevented from starting automatically". This predates the port (the baseline slot sampler did the same). Deferring sampler creation to first `start()` would silence it; accepted for now.

## Technical Debt

- **D1. Sounding-signature ownership is split.** Transport syncs the sounding store at boundaries, but `SettingsForm` also writes it directly for stopped edits, and `Song.updatePartSignature` neither syncs nor (until its validation fix) validated. A future edit path (saved-setups loader) that bypasses Settings would reintroduce stale display. Remedy before library extraction: Transport emits measure/loop events and the app owns the sounding store; `Song` becomes the single write path.
- **D2. Import-time seeding side effects.** `Song/index.ts` seeds the default song and `Transport/index.ts` calls `setLoopOn` at import. Works for app-lifetime singletons; brittle for tests/HMR and extraction. Remedy: construct the graph explicitly in the app entry; inject the Tone transport into `createTransportService` instead of calling `getTransport()` inside the factory.
- **D3. Mock fidelity limits.** The transport double derives `getTicksAtTime` from a mutable `position` string and ignores its argument by default, so tests can pass while real Tone contract details (argument domains, loop stamps, lookahead) are violated — this hid two production defects. Tests now pin the known contracts, but real timing behaviour is only verifiable by listening in a browser (see [testing and mocking](testing-and-mocking.md)).
- **D4. Dual time-derivation paths.** Registration-time reads parse the `position` string; callback-time reads use ticks. Both must stay consistent with the same conversion helpers.
- **D5. Loop-window application is belt-and-braces.** The window is applied at `start()`, at `jumpToTime` refreshes, and by an effect keyed on `loopCount`. Correct today, but the coupling is indirect; a single explicit `applyLoopWindow` call site at each sync boundary would be clearer.
- **D6. `CurrentMeasure` reads the live Timeline memo**, not Transport's sounding snapshot, so it would diverge from Flash during queued edits. It currently has no production consumer; do not adopt it for display without switching it to the sounding snapshot.
- **D7. Unproven beyond one bar.** Multi-measure arrangements are unit-tested as pure data, but only the single-measure loop has been heard in a real browser. Loop subranges (stored `loop.start`/`loop.end`) are ignored by `getLoopWindow`; there is no true pause API (`stop()` is pause+rewind); subdivisions are hard-coded by `div` rather than a user setting; Settings hard-codes `DEFAULT_PART_ID`. All are roadmap seams, not current defects.
- **D8. Folder cycle at the edges.** `time/utils.ts` imports Timeline lookups and `makeMeasures` imports `getBeatsFromSignature` from the Signature service. Break by moving those pure helpers into the music-time core before extraction.
