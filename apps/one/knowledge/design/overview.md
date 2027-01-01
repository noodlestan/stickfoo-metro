# Design: Metro One Application Structure

**Purpose:** Describe the completed MVP application structure and the playback service scheduling lifecycle.

Metro source paths without a variable prefix are relative to `$METRO`; playback service paths prefixed with `$APP` are relative to the package root. Both roots are defined in the [Tone.js playback architecture ADR](../adr/tonejs.md).

## Application Entry

The browser document is `apps/one/index.html`. It provides the `root` element and loads `apps/one/src/index.tsx`, which mounts the default `App` export with SolidJS `render`.

The application composition is owned by `apps/one/src/app.tsx`. It places `SystemContextProvider` outside `Router`, supplies `AppRoot` as the router root, and renders the route declarations inside the router.

`apps/one/src/app/AppRoot.tsx` composes `AppServicesProvider` outside `UIRootProvider`. The implemented provider order is:

1. `SystemContextProvider`
2. `Router`
3. `AppServicesProvider`
4. `UIRootProvider`
5. The active route screen

The router must remain outside `AppServicesProvider`: the service provider reads router location state. The UI root consumes system and settings contexts provided by the surrounding application boundary. `UIRootProvider` renders `ThemeStandard` and the system/settings contexts only — no `@no-comply/solid-dev-tools` `DebugStyles` ships in the UI root.

## Routes and Screens

`apps/one/src/app/navigation/Routes.tsx` declares `/` as the default `VisualizationScreen` route and `/about` as the `AboutScreen` route. The About screen returns to `/`, which renders Visualization.

`VisualizationScreen` (`apps/one/src/app/screens/VisualizationScreen.tsx`) renders the `Flash` stage as the default screen: `BeatSpaces` in the beat-spaces section and the controls in the controls section. The controls show the `Beat X of Y` text, a polite live region announcing `Playing` or `Stopped`, Start and Stop buttons (Start is disabled while playing; Stop is disabled while stopped), an About button, and the Settings trigger and dialog. Visualization also renders the `Display` `Metro One` heading and shows a `Failed to start metronome.` alert when `metronomeService.start()` rejects. The beat count comes from the sounding signature (`signatureService.num()`) and the current beat from `metronomeService.currentBeat()`.

The Settings overlay is opened from Visualization and starts closed. `VisualizationScreen` owns its visibility with local SolidJS signal state; `SettingsTrigger` exposes the trigger (`aria-haspopup="dialog"`) and expanded state, while `SettingsDialog` hosts the live `SettingsForm` and the Close action. Its `onClose` syncs the parent visibility state for ESC and backdrop dismissals. Opening and closing the overlay leaves the Visualization route in place.

The route and provider structure is separate from the playback service layer. See the [musical service layer design](musical-service-layer.md), the [musical service layer ADR](../adr/musical-service-layer.md), and the [playback service inventory](components.md) for the implemented service boundaries; the [Tone.js playback architecture ADR](../adr/tonejs.md) scheduling paragraphs are superseded by them.

## Playback Services

The playback services are under `$APP/src/app/audio/services/`. The `$APP` and `$METRO` roots are defined in the [Tone.js playback architecture ADR](../adr/tonejs.md).

There are two sanctioned composition roots. The providers (`SystemContextProvider`, `AppServicesProvider`, `UIRootProvider`) wire UI/system contexts only. The audio singletons are composed in the service `index.ts` files outside the providers, in the documented seed order `SongParts` → `Song` → `Signature` → `Timeline` → `Transport` → `Metronome`/`CurrentMeasure`; screens and settings import those singletons directly.

The music-time core is `$APP/src/app/audio/time/`: it holds the pure helpers over musical-time data (the `findMeasure*` lookups, `TimelineError`, `getLoopWindow`, `getBeatsFromSignature`, plus `constants.ts`/`utils.ts` conversions), so `services/Timeline/` is the memo service only.

The module-level `metronomeService` is a consumer of the ported musical service layer: it subscribes to the Transport scheduler at signature-beat intervals and plays accent-pattern notes from its own sampler instance. Playback runs on a computed Timeline loop (one-bar groove by default); the beat unit scales both beat spacing and loop duration, tempo changes apply live, and signature changes apply at the next loop while playing (immediately when stopped). See the [musical service layer design](musical-service-layer.md) and the [musical service layer ADR](../adr/musical-service-layer.md); the earlier [Tone.js playback architecture ADR](../adr/tonejs.md) scheduling paragraphs are superseded by them.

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

The package's Vitest configuration is in `apps/one/vite.config.ts`. Coverage includes `src/app.tsx`, `src/app/**/*.ts`, `src/app/**/*.tsx`, `src/providers/**/*.ts`, and `src/providers/**/*.tsx`; it excludes test files, `src/test/**`, and `src/**/types.ts`, and `src/index.tsx` sits outside `include`. No numeric threshold is declared.

Verification is `npm run ci` in `apps/one` and at the repository root.
