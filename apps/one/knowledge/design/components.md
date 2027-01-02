# Design: Metro One Components

**Purpose:** Identify ownership and boundaries of the completed MVP application components and playback services.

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

**Responsibility:** Render the default `/` screen as the `Flash` stage, derive the displayed beat count and current beat, own the Settings overlay visibility state and start/stop controls, and navigate to About.

**Location:** `apps/one/src/app/screens/VisualizationScreen.tsx`

**Relationships:** Passes `BeatSpaces` as the `beatSpaces` slot and the controls fragment as the `controls` slot of `Flash`. It derives the beat count from the sounding signature (`signatureService.num()`) and the current beat from `metronomeService.currentBeat()` (no `Transport` import in the screen), shows `Beat X of Y` and the polite `Playing`/`Stopped` live region, disables Start while playing and Stop while stopped, and shows a `Failed to start metronome.` alert when `metronomeService.start()` rejects. It uses `SettingsTrigger` and `SettingsDialog`, and navigates to `/about`.

## Flash

**Responsibility:** Provide the full-screen stage layout for the default screen: a beat-spaces section above a controls section.

**Location:** `apps/one/src/app/flash/Flash.tsx` (styles in `apps/one/src/app/flash/Flash.module.scss`)

**Relationships:** Renders as a `Surface` (`tag="main"`, `aria-label="Visualization"`, `variant="stage"`, stretched to height). It places the `beatSpaces` slot in a section labelled `Beat spaces` and the `controls` slot in a section labelled `Controls`; `VisualizationScreen` supplies both.

## BeatSpaces

**Responsibility:** Render one space per beat in the measure, showing the beat number and its current, previous, or upcoming state.

**Location:** `apps/one/src/app/flash/BeatSpaces.tsx` (styles in `apps/one/src/app/flash/BeatSpaces.module.scss`)

**Relationships:** A props-only component taking `beatsPerMeasure` and an optional `currentBeat` (defaulting to 1). It renders an ordered list (`aria-label="Beats"`) whose items carry `data-state` (`is-current`, `is-previous`, or `is-upcoming`, from `getBeatState`) and the `--__beats` custom property used to size the numbers. In the styles, the current space is white, previous beats are gray, upcoming beats are black, and every number is centred in red bold type.

## SettingsTrigger

**Responsibility:** Render the Settings button and expose dialog semantics and current expanded state.

**Location:** `apps/one/src/app/settings/SettingsTrigger.tsx`

**Relationships:** Receives visibility and open-handler props from `VisualizationScreen`.

## SettingsDialog

**Responsibility:** Render the Settings modal shell hosting the live settings form, and the Close action.

**Location:** `apps/one/src/app/settings/SettingsDialog.tsx`

**Relationships:** Receives visibility and close-handler props from `VisualizationScreen`. It renders `SettingsForm` inside the modal and passes `props.onClose` as the modal's `onClose` so parent state stays in sync for ESC and backdrop dismissals, which bypass the discard path. It uses `deferDetachedDialogShow` as a temporary workaround for the installed Standard UI dialog behavior; the helper is pending an upstream fix.

## SettingsForm

**Responsibility:** Edit tempo and the configured time signature, applying tempo live and signature immediately when stopped or at the next loop while playing.

**Location:** `apps/one/src/app/settings/SettingsForm.tsx`

**Relationships:** Tempo is bound to `tempoService.bpm()` (30–260 BPM) and writes through `tempoService.setBpm`. Numerator (1–12) and beat-unit (2, 4, 8, 16) edits read the configured signature via `Song` `getPartSignature` and write it via `songService.updatePartSignature` for the default song part, then call `Transport.syncSoundingSignature()`; stopped sounding sync happens through that operation, so there is no direct sounding-store write and no `SongParts` read in the form. While playing, the sounding signature syncs at the next loop. See the [musical service layer design](musical-service-layer.md) for the configured-versus-sounding boundary.

## AboutScreen

**Responsibility:** Render the About destination and return to the default Visualization route.

**Location:** `apps/one/src/app/screens/AboutScreen.tsx`

**Relationships:** Registered by `Routes` at `/about` and navigates to `/` through the existing router.

## Test Helpers

**Responsibility:** Keep browser, Tone, sampler, and transport doubles separate from application tests.

**Location:** `$APP/src/test/helpers/`

**Ownership:** Under `browser/`, `installDialogMethodsStub.ts` supplies and restores the dialog method doubles used by browser-render tests in jsdom, and `installMatchMediaStub.ts` supplies and restores the `matchMedia` double. Under `tone/`, `contextMock.ts` and `contextResumeMock.ts` double the Tone context and its resume. Under `sampler/`, `ToneSamplerDouble.ts` records sample maps, options, `triggerAttackRelease` calls, and disposal. Under `transport/`, `transportMock.ts` doubles the Tone Transport (including `transportHandlers` handler capture for `on`/`off`, `transportTicksMock`, and the immediate-executing Draw double `drawMock`), `scheduledRepeats.ts` collects the `{ callback, interval }` repeats scheduled through the transport double, and `transportBpmMock.ts` doubles the transport BPM value. Coverage excludes the helper directory.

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

**Relationships:** Depends on `SongPartsService`. `SettingsForm` reads and writes the configured signature through `getPartSignature`/`updatePartSignature` rather than reading `SongParts` directly.

## SignatureService

**Responsibility:** Own the sounding signature store: expose reactive numerator and denominator values, defaulting to 4/4, reject unsupported updates through validated `setNum`/`setDiv`/`setSignature`, and derive the signature track from the Song arrangement (`createSignatureTrack`). Supported numerators are 1–12; supported denominators are 2, 4, 8, and 16.

**Location:** `$APP/src/app/audio/services/Signature/`

**Relationships:** This is the sounding signature: Transport emits it at sync boundaries (`start()`, `jumpToTime`, measure entry, and `loopStart`) through `onSoundingSignature`, and the provider composition (`$APP/src/providers/AudioServices/private/createAudioServices.ts`) subscribes and writes the store; audio and display read it. `SettingsForm` does not write it. `metronomeService` reads both values — the numerator for its accent patterns and the denominator for its note duration (`${div}n`) — and the denominator drives scheduling through the Timeline's quarter conversion, so it changes beat spacing and loop duration. `VisualizationScreen` derives its beat count from `num()`.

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

**Relationships:** The Metronome owns its own instance, created through `createSampler` with its C1/C2 map (`/audio/metronome/click.wav` and `/audio/metronome/wood.mp3`), and triggers it for each scheduled beat.

## MetronomeService

**Responsibility:** Play accent-pattern metronome notes from its own sampler instance as a consumer of the Transport scheduler, and expose derived playback state.

**Location:** `$APP/src/app/audio/services/Metronome/`

**Relationships:** It is composed by `createAudioServices` (`$APP/src/providers/AudioServices/private/`) from the Tone, Signature, Sampler, and Transport services and consumed via `useAudioServices()`. It subscribes to the transport schedule at `beat` intervals while on, reading the sounding signature's numerator and denominator to select notes (accent patterns) and duration (`${div}n`) from its C1/C2 sampler instance. `isPlaying` is derived directly from the transport's playing signal, and `currentBeat` uses the capped derivation (`Math.min(beat + 1, signatureService.num())` outside pre-roll, beat 1 in pre-roll) consumed by `VisualizationScreen`. There is no `tempoService` dependency (`Transport` remains the sole tempo-to-Tone sync owner). On start it awaits Tone readiness, guards against a stop issued during the await and against an already-playing transport, then starts the transport; on stop it invalidates a pending start, turns its schedule off, and stops the transport (pause plus rewind, so the beat resets to one).

The [musical service layer ADR](../adr/musical-service-layer.md) records the service decision and test evidence. The [application and playback overview](overview.md) describes the lifecycle in context.
