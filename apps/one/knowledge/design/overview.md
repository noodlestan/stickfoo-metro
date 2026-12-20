# Design: Metro One Application Structure

**Purpose:** Describe the implemented Phase 1 application structure and the playback service scheduling lifecycle.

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

The router must remain outside `AppServicesProvider`: the service provider reads router location state. The UI root consumes system and settings contexts provided by the surrounding application boundary.

## Routes and Screens

`apps/one/src/app/navigation/Routes.tsx` declares `/` as the default `VisualizationScreen` route and `/about` as the `AboutScreen` route. The About screen returns to `/`, which renders Visualization. These are the implemented Phase 1 screen boundaries.

The Settings overlay is opened from Visualization and starts closed. `VisualizationScreen` owns its visibility with local SolidJS signal state; `SettingsTrigger` exposes the trigger and expanded state, while `SettingsDialog` owns the dialog content and close action. Opening and closing the overlay leaves the Visualization route in place.

The Phase 1 route and provider structure is separate from the playback service layer. `AudioProof` is a separate control that starts Tone and a short oscillator; it does not invoke `metronomeService`. See the [Tone.js playback architecture ADR](../adr/tonejs.md) and [playback service inventory](components.md) for the implemented service boundaries.

## Playback Services

The playback services are under `$APP/src/app/audio/services/`. The `$APP` and `$METRO` roots are defined in the [Tone.js playback architecture ADR](../adr/tonejs.md).

The module-level `metronomeService` is composed from the Tone, Signature, Sampler, and Transport services. Its start lifecycle awaits Tone context startup, registers a quarter-note repeat with the Transport service, then starts the transport. For each scheduled callback, the metronome passes the scheduled time and current beat to the Sampler service, advances the beat using the signature numerator, and wraps back to beat one. The Sampler selects the measure-start sample for beat one when ready and otherwise uses the ordinary sample.

Stopping clears the scheduled transport event, stops the transport, and resets the current beat to one. The Tempo service's BPM value is currently independent of `Tone.Transport.bpm`; the Signature denominator is also not used to change the quarter-note transport schedule. The [Tone.js playback architecture ADR](../adr/tonejs.md) records the decision, boundaries, and test evidence.

## Phase 1 Verification

Run these commands from the Stickfoo Metro repository root unless a command names a workspace:

```bash
npm run test:unit --workspace @stickfoo/metro-one -- --run
npm run test:unit --workspace @stickfoo/metro-one -- --run --coverage
npm run build --workspace @stickfoo/metro-one
npm run dev --workspace @stickfoo/metro-one
npm run ci
```

The package's Vitest configuration is in `apps/one/vite.config.ts`. Coverage includes application and provider source, excludes tests and test helpers, and declares no numeric threshold.

Each Phase 1 implementation iteration was delivered as one atomic commit. Commit policy varied by plan and is recorded in each plan's Commit table.
