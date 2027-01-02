# Design: Testing and Mocking the Musical Service Layer

**Purpose:** Describe how the musical service layer is tested, what the Tone doubles do and do not model, and which behaviours only browser listening can verify.

## Test Shape

- **Pure unit tests** for the math: time conversions round-trip (div 2/4/8/16, fractional sixteenths), `next*`/`addBeats`/`addInterval` semantics at odd signatures, `getBeatsFromSignature`, Timeline generation (pre-roll, carry-forward, fallback, post-roll, `getLoopWindow`), and `getMetronomeNotes` accents.
- **Service tests** with the real factories composed over doubles (Transport scheduler/window firing, loop behaviour, tempo sync, signature sync boundaries, Metronome step playback, Mode validation, Pattern step playback and mode gating, Song/SongParts/Signature stores).
- **Screen/app tests** driving the real service graph over the transport double using the **shared drivers under `$APP/src/test/helpers/`** — transport reset/repeat/loop-start/tick/refresh drivers (`src/test/helpers/transport/`), timeline fixtures (`makeMeasureFixture`/`makeTimelineFixture`), the recording-sampler factory (`createRecordingSamplerDoubleClass`), and browser/DOM helpers (`flushAsync`, `renderApplication`, `findLabelledControl`, `findButtonByAccessibleName`, `setInputValue`/`setSelectValue` under `src/test/helpers/browser/`) — while each suite keeps its local `vi.mock('tone')` factory. Repeat lookup is first-match in the Transport/Metronome suites and last-match in the screen suite. Each mount composes a fresh provider graph (re-registering repeats/handlers and re-applying default BPM), so the screen suite resets the transport mock per test; `MeasureGroup.test.tsx` captures the instance via a probe component calling `useAudioServices()`. `VisualizationScreen.test.tsx`, `app.test.tsx`, `OptionsBar.test.tsx`, `EditUI.test.tsx`, and `MeasureGroup.test.tsx` drive the real provider graph over the transport double, while `BeatSpaces.test.tsx`, `LedSpaces.test.tsx`, and `appSettings.test.ts` pin the props-only visualisation defaults/custom properties and the App Settings storage contract. Together they cover stopped and playing `MeasureGroup` signature edits through Options → Edit (no flash-back, new `loopEnd`, next-`loopStart` wrap), live tempo through the options-bar slider/steppers and edit UI, Flash/LEDs switching mid-play without restarting playback, drawer squeeze and Flash/LED option changes with focus restoration, App Settings persistence, edit-stage dismiss/focus, and options-bar hide/focus/pin. See the named test files for exact cases instead of enumerating every assertion. Pattern coverage is in `createModeService.test.ts`, `createPatternService.test.ts`, `PatternGridEditor.test.tsx`, and the extended `VisualizationScreen.test.tsx` cases; each app mount creates two sampler instances in provider order (Metronome first, Pattern second), so the screen suite clears its sampler registry per test and selects the Metro sampler with index `0`.
- Verification command, from `$APP`: `npm run ci` (Prettier check, ESLint, `tsc --noEmit`, build, full Vitest suite with coverage; **coverage thresholds lines/functions/statements ≥ 90, branches ≥ 70**). The suite spans 24 test files. Root `npm run ci` at `$METRO` runs root Prettier plus `turbo run ci` over the sole workspace package `@stickfoo/metro-one`, and the lefthook pre-commit hook runs `npm run clean`, then `npm run peer:check`, then root `npm run ci` (`$METRO/lefthook.yml`).

## The Transport Double

`$APP/src/test/helpers/transport/` provides:

- `transportMock` — a structural stand-in for Tone's Transport: mutable `position` string, `loop`/`loopStart`/`loopEnd`/`timeSignature` fields, `bpm` backed by `transportBpmMock`, `on`/`off` handler capture (`transportHandlers`), and `scheduleRepeat` capture (`scheduledRepeats`). `getTicksAtTime` derives ticks from the mocked `position` (scaled by `PPQ` 192), unless `transportTicksMock.value` is set, in which case it returns that fixed tick count. `getDraw` executes scheduled callbacks immediately.
- `ToneSamplerDouble` — records `triggerAttackRelease` note, duration, scheduled time, and velocity, with a controllable `onload`.

Tests drive time by setting `transportMock.position` (and/or `transportTicksMock`) and invoking captured repeat/`loopStart` callbacks with Tone-style arguments, using the shared helpers `resetTransportMock`, `getRepeatCallback`/`tickAt`/`refreshAt`/`getLoopStartHandler`, the timeline fixtures (`makeMeasureFixture`/`makeTimelineFixture`), and the recording-sampler factory (`createRecordingSamplerDoubleClass`) rather than per-suite local drivers.

Coverage facts, matching `vite.config.ts`:

- `include`: `src/**/*.ts`, `src/**/*.tsx`.
- `exclude`: test files (`src/**/*.test.ts`, `src/**/*.test.tsx`), `src/test/**`, **`src/**/types.ts`** (type-only files, excluded because they previously reported a meaningless `0%`), and `src/index.ts`.
- Executable barrels (`index.ts`) stay **included**; service indexes export no compositions, and provider files under `$APP/src/providers/` are covered through app mounts.
- `src/index.ts` is excluded; the entry file `src/index.tsx` is matched by `include: src/**/*.tsx`, and `App` composition is tested via `app.test.tsx`. All test helpers under `src/test/**` are unmeasured.
- **Coverage thresholds are configured** (lines/functions/statements ≥ 90, branches ≥ 70 in `vite.config.ts`), and coverage output goes to the default `$APP/coverage/` directory (gitignored).

## Contract Pins Worth Keeping

These tests encode real Tone contracts that production code depends on; keep them when changing doubles:

- `loopStart` handlers are invoked as `handler(contextSeconds, transportSeconds)` — the first argument drives derivation, never the second.
- Tick callbacks receive scheduled seconds; step audio times are asserted exact (window firing, lag catch-up, div 2/8/16 step counts).
- Creating the Transport sets `timeSignature` to 1 before rewriting position.
- Stopped signature edits reapply the loop window on `start()` (`loopEnd` string assertions); playing edits apply at wrap.
- The downbeat fires exactly once per bar across consecutive wraps.

## Known Fidelity Limits

- The double's `getTicksAtTime` ignores its argument by default and derives from mutable `position` state, so scheduler tests set position then invoke callbacks with unrelated times. This masked two real-Tone defects (wrong `loopStart` argument domain; stale loop window) that only browser listening exposed. Prefer setting `transportTicksMock` and passing realistic callback arguments in new timing tests.
- The `Draw` double executes immediately, so Flash anticipation cannot be observed in tests; it is pinned only by the production `Draw.schedule` call and verified by eye/ear.
- jsdom has no `AudioContext`; the `tone` module is always mocked in unit tests. Tests establish scheduling and state behaviour — they do **not** verify audible output, sample audibility under retriggering, or real loop seamlessness.
- Browser listening remains the verification for: click placement vs Flash at high BPM, sub-quarter evenness at div 8/16, loop seamlessness over many wraps, and tempo-change robustness. Record the outcome in the plan/report that prompted the change.
- Pattern playback is verified over doubles for cell-to-step mapping, mode gating, signature/div derivation, and UI state; audible lane output, sample timing by ear, and high-BPM accuracy remain browser-listening evidence.
