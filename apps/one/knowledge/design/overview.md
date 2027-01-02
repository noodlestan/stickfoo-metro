# Design: Metro One Application Structure

**Purpose:** Describe the delivered application structure and the playback service scheduling lifecycle.

Metro source paths without a variable prefix are relative to `$METRO`; playback service paths prefixed with `$APP` are relative to the package root. Both roots are defined in the [Tone.js playback architecture ADR](../adr/tonejs.md).

## Application Entry

The browser document is `apps/one/index.html`. It provides the `root` element and loads `apps/one/src/index.tsx`, which mounts the default `App` export with SolidJS `render`.

The application composition is owned by `apps/one/src/app.tsx`. It places `SystemContextProvider` outside `Router`, supplies `AppRoot` as the router root, and renders the route declarations inside the router.

`apps/one/src/app/AppRoot.tsx` composes `AudioServicesProvider` outside `AppServicesProvider` outside `UIRootProvider`. The implemented provider order is:

1. `SystemContextProvider`
2. `Router`
3. `AudioServicesProvider`
4. `AppServicesProvider`
5. `UIRootProvider`
6. The active route screen

The router must remain outside `AppServicesProvider`: the service provider reads router location state. `UIRootProvider` consumes `useSystemContext()`, registers `STANDARD_UI_SETTINGS`/`STANDARD_UI_SETTINGS_GROUPS`, provides the mode/theme/surface/context-root contexts, and renders `ThemeStandard` — no `DebugStyles` ships in the UI root.

## Routes and Screens

`apps/one/src/app/navigation/Routes.tsx` declares `/` as the default `VisualizationScreen` route and `/about` as the `AboutScreen` route. The About screen returns to `/`, which renders Visualization.

`VisualizationScreen` (`apps/one/src/app/screens/VisualizationScreen.tsx`) renders a fixed full-viewport stage (`data-shell-stage`) with a visually-hidden `Metro One` `h1`. `Flash` (`aria-label="Visualization"`) hosts only the `beatSpaces` slot (`BeatSpaces` or `LedSpaces` selected by `data-visualisation-mode`). `OptionsBar`, `PlayPauseOverlay`, `VisualisationOptionsDrawer`, `EditUI`, and `AppSettings` are composed by the screen with `data-drawer-open`, `data-edit-stage`, and `data-app-settings` state markers. The beat count comes from `signatureService.num()` and the current beat from `metronomeService.currentBeat()`. See [shell and options](ui-shell-and-options.md) for the delivered controls and behaviour and [components](components.md) for component ownership.

Shell stage state (`isEditing`, `isAppSettingsOpen`, `isOptionsOpen`, `isOptionsPinned`, `isDrawerOpen`, `visualisation`, `defaultVisualisation`, `flashOptions`, `ledOptions`) and the `appSettings.ts` preference live in `VisualizationScreen`. App Settings is global-defaults-only and the edit UI is where tempo and signature are edited. See [shell and options](ui-shell-and-options.md) and [edit UI](ui-edit-ui.md).

The route and provider structure is separate from the playback service layer. See the [musical service layer design](musical-service-layer.md), the [musical service layer ADR](../adr/musical-service-layer.md), and the [playback service inventory](components.md) for the implemented service boundaries; the [Tone.js playback architecture ADR](../adr/tonejs.md) scheduling paragraphs are superseded by them.

## Playback Services

The playback services are under `$APP/src/app/audio/services/`. The `$APP` and `$METRO` roots are defined in the [Tone.js playback architecture ADR](../adr/tonejs.md).

There are two sanctioned composition roots. The providers (`SystemContextProvider`, `AppServicesProvider`, `UIRootProvider`) wire UI/system contexts only. `AudioServicesProvider` (`$APP/src/providers/AudioServices/`) composes the audio graph via its private `createAudioServices` factory, and consumers read it through `useAudioServices()`.

The music-time core is `$APP/src/app/audio/time/`: it holds the pure helpers over musical-time data (the `findMeasure*` lookups, `TimelineError`, `getLoopWindow`, `getBeatsFromSignature`, plus `constants.ts`/`utils.ts` conversions), so `services/Timeline/` is the memo service only.

The `metronomeService` instance obtained via `useAudioServices()` is a consumer of the ported musical service layer: it subscribes to the Transport scheduler at signature-beat intervals and plays accent-pattern notes from its own sampler instance. Playback runs on a computed Timeline loop (one-bar groove by default); the beat unit scales both beat spacing and loop duration, tempo changes apply live, and signature changes apply at the next loop while playing (immediately when stopped). See the [musical service layer design](musical-service-layer.md) and the [musical service layer ADR](../adr/musical-service-layer.md); the earlier [Tone.js playback architecture ADR](../adr/tonejs.md) scheduling paragraphs are superseded by them.

The `patternService` is a sibling Transport-schedule consumer that plays the fixed two-lane Pattern grid at four steps per signature beat while `modeService.mode()` is `pattern`; the metronome schedule is gated to `metro` mode. `ModeService` owns the active mode (default `metro`), exposed through `useAudioServices()` and the options bar's `Mode` select.

Stopping pauses the transport and rewinds to the loop start, so the current beat resets to one.

## Verification

Run these commands from the Stickfoo Metro repository root unless a command names a workspace:

```bash
npm run test --workspace @stickfoo/metro-one
npm run test:ci --workspace @stickfoo/metro-one
npm run build --workspace @stickfoo/metro-one
npm run dev --workspace @stickfoo/metro-one
npm run preview --workspace @stickfoo/metro-one
npm run start --workspace @stickfoo/metro-one
npm run ci
```

The `start` script composes `build` then `preview` (`$APP/package.json`), and the `$METRO` lefthook pre-commit sequence is `clean` → `peer:check` → `ci` (`$METRO/lefthook.yml`).

The package's Vitest configuration is in `apps/one/vite.config.ts`. Test counts and coverage figures are canonically described in [testing and mocking](testing-and-mocking.md).

Verification is `npm run ci` in `apps/one` and at the repository root.
