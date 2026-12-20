# Design: Metro One Components

**Purpose:** Identify ownership and boundaries of the implemented Phase 1 application components and playback services.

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

**Relationships:** The router renders this root around its route content. It nests `UIRootProvider` inside `AppServicesProvider`.

## VisualizationScreen

**Responsibility:** Render the default `/` screen, the prototype Visualization content boundary, navigation to About, and the Settings overlay owner state.

**Location:** `apps/one/src/app/screens/VisualizationScreen.tsx`

**Relationships:** Uses `SettingsTrigger` and `SettingsDialog`; navigates to `/about`. The local visibility signal controls only whether the dialog is shown.

## SettingsTrigger

**Responsibility:** Render the Settings button and expose dialog semantics and current expanded state.

**Location:** `apps/one/src/app/settings/SettingsTrigger.tsx`

**Relationships:** Receives visibility and open-handler props from `VisualizationScreen`.

## SettingsDialog

**Responsibility:** Render the Settings modal shell, placeholder content, and close action.

**Location:** `apps/one/src/app/settings/SettingsDialog.tsx`

**Relationships:** Receives visibility and close-handler props from `VisualizationScreen`. It uses `deferDetachedDialogShow` as a temporary workaround for the installed Standard UI dialog behavior; the helper is pending an upstream fix.

## AboutScreen

**Responsibility:** Render the About destination and return to the default Visualization route.

**Location:** `apps/one/src/app/screens/AboutScreen.tsx`

**Relationships:** Registered by `Routes` at `/about` and navigates to `/` through the existing router.

## Test Helpers

**Responsibility:** Keep browser API doubles separate from application tests.

**Location:** `apps/one/src/test/helpers/browser/`

**Ownership:** `installDialogMethodsStub.ts` supplies and restores the dialog method doubles used by browser-render tests in jsdom. `installMatchMediaStub.ts` supplies and restores the `matchMedia` double. The consolidated Phase 1 screen and interaction tests are in `apps/one/src/app.test.tsx`; coverage excludes the helper directory.

## ToneService

**Responsibility:** Resume the Tone audio context on explicit startup and expose reactive readiness. Concurrent starts share the in-flight startup.

**Location:** `$APP/src/app/audio/services/Tone/`

**Relationships:** `metronomeService` awaits this service before scheduling playback. `AudioProof` also calls the exported `toneService` before starting its oscillator.

## TempoService

**Responsibility:** Expose reactive BPM state, defaulting to 100 BPM, and clamp updates to 30–260 BPM rounded to two decimal places.

**Location:** `$APP/src/app/audio/services/Tempo/`

**Relationships:** Exported as a standalone service. It is not injected into the metronome and does not update `Tone.Transport.bpm`.

## SignatureService

**Responsibility:** Expose reactive numerator and denominator values, defaulting to 4/4, and reject unsupported updates. Supported numerators are 1–12; supported denominators are 2, 4, 8, and 16.

**Location:** `$APP/src/app/audio/services/Signature/`

**Relationships:** `metronomeService` reads the numerator to wrap its beat count. The current transport schedule does not use the denominator.

## TransportService

**Responsibility:** Adapt Tone.Transport start and stop operations, register a repeating quarter-note callback, and clear a scheduled event by its returned id.

**Location:** `$APP/src/app/audio/services/Transport/`

**Relationships:** `metronomeService` registers its beat callback and controls the transport lifecycle. The service does not connect the Tempo service's BPM state to Tone.Transport.

## SamplerService

**Responsibility:** Load ordinary and measure-start sample slots, expose readiness, dispose a replaced sampler, and trigger the selected sample at the provided scheduled time.

**Location:** `$APP/src/app/audio/services/Sampler/`

**Relationships:** `metronomeService` requests a sample for each scheduled beat. The measure-start slot is selected for beat one when ready; otherwise the ordinary slot is used.

## MetronomeService

**Responsibility:** Coordinate Tone readiness, transport scheduling, sample triggering, playback state, and beat-one reset.

**Location:** `$APP/src/app/audio/services/Metronome/`

**Relationships:** Its exported singleton is composed from the Tone, Signature, Sampler, and Transport services. On start it awaits Tone readiness, schedules a quarter-note callback, and starts the transport. On stop it invalidates a pending start, clears its scheduled event, stops the transport, and resets the beat to one.

## AudioProof

**Responsibility:** Provide a separate proof control that resumes Tone and starts a short 440 Hz sine oscillator.

**Location:** `$APP/src/app/audio/AudioProof.tsx`

**Relationships:** `VisualizationScreen` renders this control. It uses `toneService` but does not invoke `metronomeService`.

The [Tone.js playback architecture ADR](../adr/tonejs.md) records the service decision and test evidence. The [application and playback overview](overview.md) describes the lifecycle in context.
