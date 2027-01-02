# Design: Musical Service Layer

**Purpose:** Describe the ported musical-time service layer in Metro One — its timeline, scheduler, signature/tempo application boundaries, and consumers.

Metro source paths without a variable prefix are relative to `$METRO`; paths prefixed with `$APP` are relative to the Metro One package root. The roots are defined in the [musical service layer ADR](../adr/musical-service-layer.md). Port source paths under `$STUDIO_SANDBOX` refer to the Studio Sandbox PoC in the workspace.

## Provenance

The layer was ported from the hand-written Studio Sandbox PoC (`$STUDIO_SANDBOX/src/audio`) under planning plan `port-studio-service-layer`, preserving PoC names and semantics (`Song`, `SongPart`, `Arrangement`, `Timeline`, `FooTime`) so the code can later be extracted into libraries without a second rename. Adaptations are limited to explicit dependency injection — factories take explicit dependencies (no service locator for factory dependencies), except sanctioned Tone platform access: `getTransport()`/`getDraw()` confined to the `Transport` factory and the `Tone` service — current Tone APIs, and correctness fixes listed in [workarounds and technical debt](workarounds-and-technical-debt.md).

## Musical-Time Vocabulary

All timing is expressed in musical units, never in Tone bar/beat/sixteenth notation outside the conversion helpers:

- `FooTime` — `{ measure, beat, frame }`. `beat` counts **signature beats** (eighth notes in 4/8); `frame` is a fraction of one signature beat.
- `FooSignature` — `{ num, div }`, for example `{ num: 4, div: 8 }` is four eighth-note beats.
- `FooMeasure` — one timeline measure: its signature, its length in **quarter units** (`beats = num / (div / 4)`, so 4/8 measures 2 quarters), and its cumulative quarter position (`startBeat`).
- Quarter conversion: a signature beat spans `4 / div` quarters. Measure durations therefore change with `div` at constant BPM: 4/2 takes twice as long as 4/4, 4/8 half as long.
- `TimelineTrack` — the ordered `measures` plus a pre-roll `offset`. Arrangement starts at Tone quarter 100 (`TRANSPORT_BEAT_OFFSET`) so pre-roll measures can carry negative indexes; Tone ticks cannot go negative.

## Services

Playback services live under `$APP/src/app/audio/services/`. Factories take explicit dependencies and are composed by the `createAudioServices` factory inside `AudioServicesProvider` (`$APP/src/providers/AudioServices/`); service `index.ts` files export factories, constants, and types only.

| Service          | Owns                                                                                                                                                                                                                                                                                                                               |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tempo`          | Pure bounded/rounded BPM signal. Never writes to Tone directly.                                                                                                                                                                                                                                                                    |
| `Signature`      | The **sounding** signature store (validated `setNum`/`setDiv`/`setSignature`), written by the provider composition (`$APP/src/providers/AudioServices/private/createAudioServices.ts`) from Transport's sounding-signature notifications, supported-value constants, and the signature-track derivation from the Song arrangement. |
| `SongParts`      | Song part records (`SongPart[]`) with the `MISSING_PART` fallback.                                                                                                                                                                                                                                                                 |
| `Song`           | Title, arrangement, and loop signals; the arrangement-track memo; validated `updatePartSignature`; seeds the default one-part song.                                                                                                                                                                                                |
| `Timeline`       | The memo service only: composing pre-roll measures, arrangement measures (signature carried forward when a part omits one), an empty-arrangement fallback, and a post-roll end measure.                                                                                                                                            |
| `Transport`      | Tone transport ownership, the scheduler (below), the sounding timeline snapshot, loop application, tempo sync effect, sounding-signature notifications (`onSoundingSignature`), the stopped-edit `syncSoundingSignature` operation, and the `soundingTimeline` snapshot accessor.                                                  |
| `Metronome`      | A transport-schedule consumer: accent-pattern notes per signature beat from its own C1/C2 sampler instance. It has no tempo dependency and exposes its capped `currentBeat` consumed by the screen.                                                                                                                                |
| `Sampler`        | The `createSampler({ map })` factory returning per-consumer `{ isReady, sampler }` instances.                                                                                                                                                                                                                                      |
| `Tone`           | Context resume lifecycle.                                                                                                                                                                                                                                                                                                          |
| `CurrentMeasure` | Selector over transport time and `Transport`'s sounding snapshot. Currently has no production consumer by design.                                                                                                                                                                                                                  |
| `Mode`           | The active playback mode store: `metro` (default) or `pattern`, validated against `SUPPORTED_MODES`.                                                                                                                                                                                                                               |
| `Pattern`        | A transport-schedule consumer in Pattern mode: owns the fixed two-lane on/off cell state, derives steps per measure from the sounding signature, and plays on-cells from its own C1/C2 sampler instance.                                                                                                                           |

Pure time math lives in `$APP/src/app/audio/time/` (`constants.ts`, `utils.ts`): frame sizes, `nextMeasure`/`nextBeat`/`nextFrame`, `addBeats`/`addInterval`/`nextDivision`, and the Tone conversions `toToneTime`, `fromToneTime`, `fooTimeFromQuarters`, `fooTimeFromTicks`. The moved helpers `findMeasure`, `findFirstMeasure`, `findMeasureByToneBeat`, `TimelineError`, `getLoopWindow` (with `LoopWindow`), and `getBeatsFromSignature` now live in `$APP/src/app/audio/time/` alongside `constants.ts`/`utils.ts` and the Tone conversions; `services/Timeline/` is the memo service only.

## Data Flow and Signature Boundaries

There are two signature states by design:

- **Configured signature** — the `SongPart.signature` edited in the Edit UI (`MeasureGroup`, `songService.updatePartSignature`). Changing it rebuilds the arrangement/signature tracks and the Timeline memo immediately.
- **Sounding signature** — the `Signature` store plus Transport's private `soundingTimeline` snapshot. Audio and display read this. It syncs from the configured timeline only at boundaries: `start()` from stopped, `jumpToTime`, measure entry during playback, and `loopStart`. While playing, an edit therefore applies at the next loop wrap, never mid-measure. Transport emits the sounding signature from those boundaries through `onSoundingSignature`, and the provider composition (`$APP/src/providers/AudioServices/private/createAudioServices.ts`) subscribes and writes the `Signature` store. While stopped, `MeasureGroup` calls `Transport.syncSoundingSignature()` (guarded, a no-op while playing), which refreshes the sounding snapshot and emits the current measure's signature, so the stopped display updates at once and `Play` never flashes back to a previous value; while playing the edit still applies at the next loop wrap, never mid-measure.

Tempo is live: the Tempo store signal is synced to `transport.bpm.value` by a Transport effect, so BPM changes apply from the next beats without restart.

`VisualizationScreen` derives its beat count solely from the sounding store (`signatureService.num()`) and its current beat from `metronomeService.currentBeat()`. `PatternService.stepsPerMeasure()` reads the same sounding `signatureService.num()`, so the Pattern grid and playback follow the same signature boundary as the visualisations. `BeatSpaces` and `LedSpaces` are props-only visualisations sharing `getBeatState`; their option defaults and drawer controls are owned by [visualisation modes](ui-visualisation-modes.md).

## Scheduler Model

Transport keeps a registry of schedules `{ id, fn, interval, next }` where `next` is a `FooTime`. Two Tone repeats drive it:

- A `4n` **event tick**. On each tick it derives the musical time from the callback's scheduled seconds (`getTicksAtTime`), then fires every step whose time lies in the upcoming window `[tickTime, tickTime + 1 quarter)`, in order, passing each step its exact future audio time. Lag catch-up fires accumulated missed steps with their calculated times. A safety cap (`TRANSPORT_MAX_FIRES_PER_TICK`) bounds the loop.
- A `32n` **UI tick** that refreshes transport `time` for display. UI updates are deferred through Tone `Draw` to their audio time so visualisations do not anticipate clicks by Tone's lookahead.

Consumers subscribe declaratively with `createTransportSchedule(transportService, fn, interval, shouldSchedule?)`, a Solid effect that schedules while playing and unschedules on cleanup. The Metronome subscribes at `beat` intervals while `modeService.mode()` is `metro`; the Pattern service subscribes at `beat` intervals while it is `pattern` and schedules four sub-steps per beat (one quarter of a signature beat each). Pattern uses the beat interval because `nextFrame` advances strictly past the current frame: a `sixteenth` schedule registered or loop-reset at beat frame 0 would start at frame 0.25 and skip step 0. Each sub-step's audio time is `currentTime + beatStep * 60 / (bpm * div)`.

## Loop Model

The finite Timeline describes **one loop cycle**. `getLoopWindow` computes Tone-quarter loop points from the measures (first arrangement measure to the end of the last, pre-roll and post-roll excluded). Tone's tick-accurate loop jump emits `loopStart` before invoking events at the wrapped ticks; the handler refreshes the sounding snapshot, resets every schedule's `next` to the loop-start time, emits the first measure's signature, increments `loopCount` (which reapplies the window). `stop()` pauses and rewinds to the loop start; Tone `stop()` is never used because it would reset ticks to zero, invalid at the 100-quarter offset.

Because the Pattern service reads the sounding signature and is reset at `loopStart`, signature edits queued while playing change its step count and step duration at the loop wrap, never mid-measure.

See also [workarounds and technical debt](workarounds-and-technical-debt.md) and [testing and mocking](testing-and-mocking.md).
