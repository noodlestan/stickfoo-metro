# Design: Metro One Components

**Purpose:** Identify ownership and boundaries of the application components and playback services.

Unprefixed Metro source locations are relative to `$METRO`; playback service
locations prefixed with `$APP` are relative to the package root. Both roots are
defined in the [Tone.js playback architecture ADR](../adr/tonejs.md).

## App

**Responsibility:** Compose the application-wide system context, router, root providers, and route table.

**Location:** `apps/one/src/app.tsx`

**Relationships:** Wraps the router with `SystemContextProvider`; configures `AppRoot` as the router root and renders `Routes` inside the router.

## AppRoot

**Responsibility:** Establish the application service and UI-root provider boundary for the active route.

**Location:** `apps/one/src/app/AppRoot.tsx`

**Relationships:** The router renders this root around its route content. It nests `UIRootProvider` inside `AppServicesProvider` inside `AudioServicesProvider`.

## VisualizationScreen

**Responsibility:** Render the default `/` screen as the 100% shell stage around the active visualisation (`Flash` or `LEDs`), derive the displayed beat count and current beat, own the shell bar, the stage (visualisation/edit/App Settings), the drawer, and the option state, and navigate to About.

**Location:** `apps/one/src/app/screens/VisualizationScreen.tsx`

**Relationships:** The fixed full-viewport stage carries `data-shell-stage`, with `data-drawer-open`, `data-edit-stage`, and `data-app-settings` state markers. It passes `BeatSpaces` or `LedSpaces` as the `beatSpaces` slot of `Flash`, selected by `data-visualisation-mode`. It derives the beat count from the sounding signature (`signatureService.num()`) and the current beat from `metronomeService.currentBeat()` (no `Transport` import in the screen). It renders `OptionsBar` (contents and behaviour: see [shell and options](ui-shell-and-options.md)), `PlayPauseOverlay`, `VisualisationOptionsDrawer` (hosting `FlashOptions`/`LedOptionsView`), `EditUI`, and `AppSettings`, and navigates to `/about`. `OptionsBar` and `PlayPauseOverlay` persist in the visualisation and edit stages; `AppSettings` takes stage precedence over both; the drawer renders only in the visualisation stage. The `appSettings.ts` preference (`metro-one:app-settings:v1`) is owned by [shell and options](ui-shell-and-options.md). See [shell and options](ui-shell-and-options.md) for hide/focus/pin/drawer behaviour and [visualisation modes](ui-visualisation-modes.md) for option defaults.

## OptionsBar

**Responsibility:** Render the shell options toggle and bar contents for tempo, visualisation selection, and stage toggles.

**Location:** `$APP/src/app/shell/OptionsBar.tsx` (styles in `$APP/src/app/shell/OptionsBar.module.scss`)

**Relationships:** Composed by `VisualizationScreen` inside the `data-shell-stage` stage, where it persists in the visualisation and edit stages. It reads tempo and the active mode through `useAudioServices()` (`tempoService`, `modeService`) and reports visualisation, edit, drawer, App Settings, About, and pin changes through callbacks to the screen. The bar renders the `Mode` select (`Metro`/`Pattern`) writing `modeService.setMode`. Hide/focus/pin behaviour is owned by [shell and options](ui-shell-and-options.md).

## PlayPauseOverlay

**Responsibility:** Render the persistent Play/Pause toggle, the polite `Playing`/`Stopped` live region, the `Beat X of Y` readout, and the start-failure alert.

**Location:** `$APP/src/app/shell/PlayPauseOverlay.tsx` (styles in `$APP/src/app/shell/PlayPauseOverlay.module.scss`)

**Relationships:** Composed by `VisualizationScreen`, where it persists in the visualisation and edit stages alongside `OptionsBar`; the screen passes `currentBeat` as a prop. It consumes `metronomeService` via `useAudioServices()` for `isPlaying` and the start/stop handlers. Behaviour is owned by [shell and options](ui-shell-and-options.md).

## VisualisationOptionsDrawer

**Responsibility:** Render the bottom options drawer container when open.

**Location:** `$APP/src/app/shell/VisualisationOptionsDrawer.tsx` (styles in `$APP/src/app/shell/VisualisationOptionsDrawer.module.scss`)

**Relationships:** Composed by `VisualizationScreen` only in the visualisation stage; its children are `FlashOptions` or `LedOptionsView`, selected by the active visualisation. Drawer squeeze, focus, and dismissal behaviour is owned by [shell and options](ui-shell-and-options.md).

## FlashOptions

**Responsibility:** Edit the Flash visualisation options presented in the drawer.

**Location:** `$APP/src/app/shell/FlashOptions.tsx`

**Relationships:** Rendered by `VisualizationScreen` inside `VisualisationOptionsDrawer` when `Flash` is active; it writes options through `onChange` to the screen state passed to `BeatSpaces`. Option values and defaults are owned by [visualisation modes](ui-visualisation-modes.md).

## LedOptionsView

**Responsibility:** Edit the LEDs visualisation options presented in the drawer.

**Location:** `$APP/src/app/shell/LedOptions.tsx`

**Relationships:** Rendered by `VisualizationScreen` inside `VisualisationOptionsDrawer` when `LEDs` is active; it writes options through `onChange` to the screen state passed to `LedSpaces`. Option values and defaults are owned by [visualisation modes](ui-visualisation-modes.md).

## AppSettings

**Responsibility:** Render the full-stage App Settings surface for the global default visualisation preference.

**Location:** `$APP/src/app/shell/AppSettings.tsx` (styles in `$APP/src/app/shell/AppSettings.module.scss`)

**Relationships:** Composed by `VisualizationScreen` with `data-app-settings`, taking stage precedence over the visualisation and edit stages. The `appSettings.ts` persistence contract (`metro-one:app-settings:v1`, `$APP/src/app/shell/appSettings.ts`) is owned by [shell and options](ui-shell-and-options.md).

## Flash

**Responsibility:** Provide the full-stage layout for the default screen's visualisation: a single beat-spaces section filling the stage.

**Location:** `apps/one/src/app/flash/Flash.tsx` (styles in `apps/one/src/app/flash/Flash.module.scss`)

**Relationships:** Renders as a `Surface` (`tag="main"`, `aria-label="Visualization"`, `variant="stage"`, stretched to height). It places the `beatSpaces` slot in a section labelled `Beat spaces`; `VisualizationScreen` supplies it.

## BeatSpaces

**Responsibility:** Render one space per beat in the measure, showing the beat number and its current, previous, or upcoming state.

**Location:** `apps/one/src/app/flash/BeatSpaces.tsx` (styles in `apps/one/src/app/flash/BeatSpaces.module.scss`)

**Relationships:** A props-only component taking `beatsPerMeasure`, an optional `currentBeat` (defaulting to 1), and an optional `options?: FlashBeatOptions`. It renders an ordered list (`aria-label="Beats"`) whose items carry `data-state` (`is-current`, `is-previous`, or `is-upcoming`, from `getBeatState`). The options supply the `--__beat-current`, `--__beat-previous`, `--__beat-upcoming`, `--__beat-number-colour`, `--__beat-number-weight`, and `--__beat-number-vmin` custom properties (`--__beats` sizes the numbers); defaults are canonically listed in [visualisation modes](ui-visualisation-modes.md).

## LedSpaces

**Responsibility:** Render one LED indicator per beat, showing its current, previous, or upcoming state.

**Location:** `$APP/src/app/visualisations/leds/LedSpaces.tsx` (styles in `$APP/src/app/visualisations/leds/LedSpaces.module.scss`)

**Relationships:** A props-only visualisation supplied by `VisualizationScreen` as the `beatSpaces` slot of `Flash` when `data-visualisation-mode` selects `LEDs`; it takes `beatsPerMeasure`, an optional `currentBeat`, optional `options`, and an optional `loopCount`. It shares `getBeatState` with `BeatSpaces`. Option values and defaults are owned by [visualisation modes](ui-visualisation-modes.md).

## EditUI

**Responsibility:** Compose the delivered edit stage contents.

**Location:** `$APP/src/app/edit-ui/EditUI.tsx` (styles in `$APP/src/app/edit-ui/EditUI.module.scss`)

**Relationships:** Rendered by `VisualizationScreen` in the `data-edit-stage` section. It hosts `MeasureGroup` inside an `OptionGroup` and exactly one mode-specific editor: `MetroGridEditorSlot` (renders `null`) in Metro mode or `PatternGridEditor` in Pattern mode (selected by `modeService.mode()`). Edit groups are owned by [edit UI](ui-edit-ui.md).

## OptionGroup

**Responsibility:** Render a collapsible titled group wrapper for edit controls.

**Location:** `$APP/src/app/edit-ui/OptionGroup.tsx` (styles in `$APP/src/app/edit-ui/OptionGroup.module.scss`)

**Relationships:** Used by `EditUI` for the `Measure` group. Group behaviour is owned by [edit UI](ui-edit-ui.md).

## MeasureGroup

**Responsibility:** Edit tempo and the configured time signature, applying tempo live and signature immediately when stopped or at the next loop while playing.

**Location:** `apps/one/src/app/edit-ui/MeasureGroup.tsx`

**Relationships:** Tempo is bound to `tempoService.bpm()` (30–260 BPM) and writes through `tempoService.setBpm`. Numerator (1–12) and beat-unit (2, 4, 8, 16) edits read the configured signature via `Song` `getPartSignature` and write it via `songService.updatePartSignature` for the default song part, then call `Transport.syncSoundingSignature()`; stopped sounding sync happens through that operation, so there is no direct sounding-store write and no `SongParts` read in the form. While playing, the sounding signature syncs at the next loop. See the [musical service layer design](musical-service-layer.md) for the configured-versus-sounding boundary.

## PatternGridEditor

**Responsibility:** Render the Pattern v1 grid: two fixed lane rows (`Click`, `Wood`) with one on/off toggle cell per step of the current sounding signature.

**Location:** `$APP/src/app/edit-ui/PatternGridEditor.tsx` (styles in `$APP/src/app/edit-ui/PatternGridEditor.module.scss`)

**Relationships:** Rendered by `EditUI` in Pattern mode inside the mode-specific slot. It reads `patternService.stepsPerMeasure()`, `patternService.isCellOn()`, and `patternService.toggleCell()` via `useAudioServices()`. Each cell is a standard-ui `Button` with `aria-label="{Lane} step {n}"`, `aria-pressed`, and `data-pattern-cell`/`data-lane`/`data-step`. It renders no lane add/remove, sample assignment, or lane volume controls.

## AboutScreen

**Responsibility:** Render the About destination and return to the default Visualization route.

**Location:** `apps/one/src/app/screens/AboutScreen.tsx`

**Relationships:** Registered by `Routes` at `/about` and navigates to `/` through the existing router.

## Test Helpers

**Responsibility:** Keep browser, Tone, sampler, and transport doubles separate from application tests.

**Location:** `$APP/src/test/helpers/`

**Ownership:** Under `browser/`, `installDialogMethodsStub.ts` is a jsdom-only `HTMLDialogElement.showModal`/`close` test double invoked by `renderApplication.tsx` (no production dialog workaround remains), and `installMatchMediaStub.ts` supplies and restores the `matchMedia` double. Under `tone/`, `contextMock.ts` and `contextResumeMock.ts` double the Tone context and its resume. Under `sampler/`, `ToneSamplerDouble.ts` records sample maps, options, `triggerAttackRelease` calls, and disposal. Under `transport/`, `transportMock.ts` doubles the Tone Transport (including `transportHandlers` handler capture for `on`/`off`, `transportTicksMock`, and the immediate-executing Draw double `drawMock`), `scheduledRepeats.ts` collects the `{ callback, interval }` repeats scheduled through the transport double, and `transportBpmMock.ts` doubles the transport BPM value. Under `timeline/`, `makeTimelineFixture.ts` supplies `makeMeasureFixture`, `makeTimelineFixture`, and `makeDefaultTimelineFixture`. Coverage excludes the helper directory.

## ToneService

**Responsibility:** Resume the Tone audio context on explicit startup and expose reactive readiness. Concurrent starts share the in-flight startup.

**Location:** `$APP/src/app/audio/services/Tone/`

**Relationships:** `metronomeService` awaits this service before starting the transport.

## TempoService

**Responsibility:** Expose reactive BPM state, defaulting to 100 BPM, and clamp updates to 30–260 BPM rounded to two decimal places.

**Location:** `$APP/src/app/audio/services/Tempo/`

**Relationships:** Exported as a standalone service and never writes to Tone directly. The Transport service injects it and syncs it to `transport.bpm.value` with a Solid effect, so BPM changes apply live during playback without a restart.

## SongPartsService

**Responsibility:** Own the song part records: the `parts` signal, `setParts`, and `getPart` with the `MISSING_PART` fallback.

**Location:** `$APP/src/app/audio/services/SongParts/`

**Relationships:** Has no dependencies. `SongService` reads and writes parts through it.

## SongService

**Responsibility:** Own the title, arrangement, and loop signals, the arrangement-track memo, validated `updatePartSignature`, the `getPartSignature` configured read (with the `DEFAULT_SIGNATURE` fallback), and the default one-part song seeded by `createAudioServices`.

**Location:** `$APP/src/app/audio/services/Song/`

**Relationships:** Depends on `SongPartsService`. `MeasureGroup` reads and writes the configured signature through `getPartSignature`/`updatePartSignature` rather than reading `SongParts` directly.

## SignatureService

**Responsibility:** Own the sounding signature store: expose reactive numerator and denominator values, defaulting to 4/4, reject unsupported updates through validated `setNum`/`setDiv`/`setSignature`, and derive the signature track from the Song arrangement (`createSignatureTrack`). Supported numerators are 1–12; supported denominators are 2, 4, 8, and 16.

**Location:** `$APP/src/app/audio/services/Signature/`

**Relationships:** This is the sounding signature: Transport emits it at sync boundaries (`start()`, `jumpToTime`, measure entry, and `loopStart`) through `onSoundingSignature`, and the provider composition (`$APP/src/providers/AudioServices/private/createAudioServices.ts`) subscribes and writes the store; audio and display read it. `MeasureGroup` does not write it. `metronomeService` reads both values — the numerator for its accent patterns and the denominator for its note duration (`${div}n`) — and the denominator drives scheduling through the Timeline's quarter conversion, so it changes beat spacing and loop duration. `VisualizationScreen` derives its beat count from `num()`.

## TransportService

**Responsibility:** Own the Tone transport, the schedule registry and scheduler, the sounding timeline snapshot, loop-window application, the tempo sync effect, sounding-signature notifications, and the Draw-deferred UI time. It sets `timeSignature = 1` so position and loop strings read in cumulative quarters. It exposes `onSoundingSignature` for subscription to sounding-signature notifications, `syncSoundingSignature` (guarded stopped-edit refresh: refreshes the sounding snapshot and emits the current measure's signature; a no-op while playing), and the `soundingTimeline` read-only snapshot accessor over the private sounding timeline.

**Location:** `$APP/src/app/audio/services/Transport/` (composed by `createAudioServices` in `$APP/src/providers/AudioServices/private/createAudioServices.ts`)

**Relationships:** Consumers subscribe declaratively with `createTransportSchedule` (the Metronome subscribes at `beat` intervals while on); the scheduler itself runs on `4n` event and `32n` UI Tone repeats. Callers read the sounding timeline snapshot through `soundingTimeline`, subscribe to sounding-signature notifications through `onSoundingSignature`, and trigger guarded stopped-edit sounding sync through `syncSoundingSignature`. A Solid effect syncs `tempoService.bpm()` to `transport.bpm.value`, so tempo applies live. `metronomeService` starts and stops playback through it; stopping pauses Tone and rewinds to the loop start (`TRANSPORT_START`). See the [musical service layer design](musical-service-layer.md) for the scheduler and loop model.

## TimelineService

**Responsibility:** Provide the memo composing pre-roll measures, arrangement measures (signature carried forward when a part omits one), an empty-arrangement fallback, and a post-roll end measure, exposed as `createTimelineTrack`. The pure lookups now live in the music-time core, not here.

**Location:** `$APP/src/app/audio/services/Timeline/`

**Relationships:** Depends on `SongService` and `SignatureService`. `Transport` reads `createTimelineTrack()` at its sounding-sync boundaries.

## CurrentMeasureService

**Responsibility:** Select the current measure over transport time and `Transport`'s sounding snapshot (`soundingTimeline`), including the sounding pre-roll offset.

**Location:** `$APP/src/app/audio/services/CurrentMeasure/`

**Relationships:** Depends on `Transport` (`time`, `loopCount`, `soundingTimeline`) only; it reads no `TimelineService` and currently has no production consumer by design.

## SamplerService

**Responsibility:** Expose the `createSampler({ map })` factory, which builds a Tone `Sampler` routed to the destination for a note-to-sample map and returns a per-consumer `{ isReady, sampler }` instance (`isReady` flips when the samples finish loading).

**Location:** `$APP/src/app/audio/services/Sampler/`

**Relationships:** The Metronome owns its own instance, created through `createSampler` with its C1/C2 map (`/audio/metronome/click.wav` and `/audio/metronome/wood.mp3`), and triggers it for each scheduled Metro beat. The Pattern service owns a second instance with the same C1/C2 map and triggers it for on-cells.

## MetronomeService

**Responsibility:** Play accent-pattern metronome notes from its own sampler instance as a consumer of the Transport scheduler, and expose derived playback state.

**Location:** `$APP/src/app/audio/services/Metronome/`

**Relationships:** It is composed by `createAudioServices` (`$APP/src/providers/AudioServices/private/`) from the Tone, Signature, Sampler, Transport, and Mode services and consumed via `useAudioServices()`. It subscribes to the transport schedule at `beat` intervals while on and in Metro mode (`modeService.mode() === 'metro'`), reading the sounding signature's numerator and denominator to select notes (accent patterns) and duration (`${div}n`) from its C1/C2 sampler instance. `isPlaying` is derived directly from the transport's playing signal, and `currentBeat` uses the capped derivation (`Math.min(beat + 1, signatureService.num())` outside pre-roll, beat 1 in pre-roll), consumed via `useAudioServices()` by `VisualizationScreen` and `PlayPauseOverlay` for `currentBeat`/`isPlaying`. There is no `tempoService` dependency (`Transport` remains the sole tempo-to-Tone sync owner). On start it awaits Tone readiness, guards against a stop issued during the await and against an already-playing transport, then starts the transport; on stop it invalidates a pending start, turns its schedule off, and stops the transport (pause plus rewind, so the beat resets to one). It remains the Transport start/stop/`isPlaying`/`currentBeat` lifecycle owner used by `PlayPauseOverlay` in both modes.

## PatternService

**Responsibility:** Own the Pattern v1 cell state and playback engine: two fixed lanes (`Click`/C1 and `Wood`/C2) with on/off cells stored over a fixed 48-step space, derived `stepsPerMeasure` (`signatureService.num() * 4`), and a Transport-schedule consumer that triggers on-cells.

**Location:** `$APP/src/app/audio/services/Pattern/`

**Relationships:** Composed by `createAudioServices` from Signature, Tempo, Sampler, Transport, and Mode services. It owns its own C1/C2 sampler instance. While `modeService.mode() === 'pattern'`, it subscribes at `beat` intervals and computes each of a beat's four sub-step times as `currentTime + beatStep * (60 / (tempoService.bpm() * signatureService.div()))`, reading `cells()` live so cell edits apply to subsequent steps. `stepsPerMeasure()` derives from the sounding signature, so signature changes apply immediately when stopped and at the next loop while playing. Cells outside the active step range are retained but hidden and silent.

## ModeService

**Responsibility:** Own the active playback mode (`metro` default or `pattern`) through a reactive `mode` accessor and validated `setMode`.

**Location:** `$APP/src/app/audio/services/Mode/`

**Relationships:** Composed by `createAudioServices`; read by `OptionsBar` for the `Mode` select and by `MetronomeService`/`PatternService` to gate their Transport schedules. It is not persisted.

The [musical service layer ADR](../adr/musical-service-layer.md) records the service decision and test evidence. The [application and playback overview](overview.md) describes the lifecycle in context.
