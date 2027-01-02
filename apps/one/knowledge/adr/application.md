# ADR: Metro One Application

**Status:** Accepted

## Source Roots

The roots below are relative to `$WORKSPACE`, the workspace root defined in the workspace guide. `$APP` is the Metro One package under `$METRO`.

| Variable | Workspace-relative root                                       | Purpose                          |
| -------- | ------------------------------------------------------------- | -------------------------------- |
| `$METRO` | `checkouts/stickfoo-metro`                                    | Metro implementation repository  |
| `$APP`   | `checkouts/stickfoo-metro/apps/one` (under `$METRO/apps/one`) | Metro One implementation package |

## Context

After the Flash MVP surface and the ported musical service layer were integrated, the stable application-level decisions lived only in the [application structure design](../design/overview.md), the [shell and options design](../design/ui-shell-and-options.md), and the [edit UI design](../design/ui-edit-ui.md). Those documents describe how the screen and shell work; this ADR records the decisions they evidence, without duplicating the audio-layer decisions owned by the [musical service layer ADR](musical-service-layer.md).

## Decision

- **Solid/Vite app structure and router ownership of screens.** The application entry mounts the `App` component, which places `SystemContextProvider` outside the `Router`, supplies `AppRoot` as the router root, and renders the route declarations. `Routes` declares `/` as the default `VisualizationScreen` route and `/about` as the `AboutScreen` route, so the router owns which screen is active and the screen composition stays separate from the playback service layer. See the [stack ADR](stack.md) for stack detail and the [application structure design](../design/overview.md) for provider order.
- **`VisualizationScreen` owns shell stage and overlay composition.** The screen owns the fixed full-viewport stage, `OptionsBar`, `PlayPauseOverlay`, `VisualisationOptionsDrawer`, `EditUI`, and `AppSettings`; entering Edit dismisses the options bar and focuses the edit stage; App Settings holds only the default visualisation persisted under `metro-one:app-settings:v1`. See [shell and options](../design/ui-shell-and-options.md) for current detail.
- **Edit UI signature and tempo application semantics.** Tempo applies live. Signature edits update the configured signature on the default song part; when stopped, `Transport.syncSoundingSignature()` emits the current measure signature and the provider-layer sync applies it immediately, and while playing it follows at the next loop. The mechanism is owned by the [musical service layer ADR](musical-service-layer.md) and the [musical service layer design](../design/musical-service-layer.md); see [musical service layer](../design/musical-service-layer.md).
- **Seeded default one-part song as the MVP groove.** The application seeds a default one-part song whose arrangement times the Tone loop, forming the one-bar MVP groove by default. The seeded song, arrangement, and loop window are part of the musical service layer described in the [musical service layer design](../design/musical-service-layer.md). `AudioServicesProvider`/`createAudioServices` (`$APP/src/providers/AudioServices/`) compose and seed the graph, and consumers use `useAudioServices()`, cross-referencing the amended D1 debt item in [workarounds and technical debt](../design/workarounds-and-technical-debt.md).
- **Beat-one measure-start sample behaviour.** On beat 1 the measure-start sample `click.wav` (C1) plays at velocity `1`, replacing the ordinary beat sample `wood.mp3` (C2), which plays at velocity `1` on accented beats and `0.5` otherwise. Sampler readiness is exposed as `isReady` but does not gate playback or beat selection, so there is no fallback to the ordinary sample before loading finishes. This behaviour is recorded as an accepted MVP decision by Plan: Record MVP Decisions (`record-mvp-decisions`) in the planning repository; see [tonejs](tonejs.md) and [components](../design/components.md).

## Consequences

- Screen structure and shell overlay visibility are owned by the application/screen layer, while audio scheduling, signature application, and loop timing remain owned by the musical service layer and its ADR.
- Edit UI signature edits can be understood as two distinct states for signature — configured versus sounding — while tempo changes take effect immediately during playback.
- The MVP groove is available on load from the seeded one-part song, with no song selection step required before playback.
- The provider composition ships `ThemeStandard` only, with no dev-tools UI: `DebugStyles`/`@no-comply/solid-dev-tools` is absent from `UIRootProvider`, `vite.config.ts`, and `$APP/package.json` (see the [stack ADR](stack.md) and [dependencies ADR](dependencies.md)).

See also the [application structure design](../design/overview.md), the [shell and options design](../design/ui-shell-and-options.md), the [edit UI design](../design/ui-edit-ui.md), the [dependencies ADR](dependencies.md), and the [Tone.js playback services ADR](tonejs.md).
