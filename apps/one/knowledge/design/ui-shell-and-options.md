# Design: Metro/Pattern Shell and Options

**Purpose:** Describe the delivered Metro One shell: 100% stage, options call-out bar, persistent play/pause overlay, squeezing visualisation options drawer, App Settings, and the Metro/Pattern mode chooser, with save/load deferred to later milestones.

## Modes: Metro vs Pattern

The options bar has a `Mode` select with `Metro` (default, not persisted) and `Pattern`. Metro mode uses the two samples: the measure-start sample `click.wav` (C1) on beat 1 and the ordinary beat sample `wood.mp3` (C2) on every other beat, with no per-beat accents/mutes or sample selection yet (accents editor owned by Milestone: Metro Accents Editor). Pattern mode plays the fixed two-lane grid documented in [edit UI](ui-edit-ui.md): `Click` (`C1`, `/audio/metronome/click.wav`) and `Wood` (`C2`, `/audio/metronome/wood.mp3`) sound together on their on-cells at four steps per signature beat over the sounding signature. Switching mode while playing swaps the active Transport schedule without restarting playback or changing Metro mode's behaviour.

## 100% Stage

`$APP/src/app/screens/VisualizationScreen.tsx` + `.module.scss`: a fixed full-viewport stage (`data-shell-stage`), with a visually-hidden `Metro One` `h1`, and grid rows `minmax(0, 1fr)` (or `minmax(0, 1fr) auto` when `data-drawer-open="true"`). Three stage states:

- visualisation — `Flash` `Surface` with `aria-label="Visualization"` hosting `BeatSpaces` or `LedSpaces` by `data-visualisation-mode`;
- edit UI — `data-edit-stage` hosting `EditUI`;
- App Settings — `data-app-settings`, highest precedence.

No headers/footers permanently occupy stage space.

## Permanent Overlays

`OptionsBar` (top-left toggle labelled `Options`, `data-options-toggle`, `aria-expanded`) and `$APP/src/app/shell/PlayPauseOverlay.tsx` (bottom-right, dynamic `Play`/`Pause` button, `Beat X of Y`, polite `Playing`/`Stopped` live region, and `Failed to start metronome.` alert). `PlayPauseOverlay` reuses `metronomeService.start()`/`stop()` exactly (stop = pause plus rewind, no true-pause service). Both components render in the visualisation and edit stages and remain mounted while App Settings is open; `VisualisationOptionsDrawer` renders only in the visualisation stage, and `AppSettings` takes stage precedence over both the visualisation and edit stages.

## Options Bar

Delivered bar contents in order:

1. `−` button (`aria-label="Decrease tempo"`)
2. `Tempo (BPM)` `RangeInput` (30–260, step 1, `tempoService.setBpm`)
3. `+` button (`aria-label="Increase tempo"`)
4. `{bpm} BPM` readout
5. `Mode` `Select` (`Metro`, `Pattern`; default `Metro`)
6. `Visualisation` `Select` (`Flash`, `LEDs` only)
7. `Edit`/`Visualisation` toggle (`aria-expanded`)
8. `Visualisation options` button (`data-viz-options-toggle`, `aria-expanded`, shown because both delivered visualisations have options)
9. `Settings` button (`aria-expanded`, opens App Settings)
10. `About`
11. `Pin`/`Unpin`

The preset name, unsaved indicator, Save, and Load are absent (owned by Milestone: Metro Save/Load).

Hide/focus behaviour (from `OptionsBar.tsx` and `VisualizationScreen.tsx`): unpinned bar hides immediately on pointer leave from `[data-shell-options]` unless a control inside the bar holds focus; pin overrides leave-hide; activating Edit dismisses the bar and focuses `[data-edit-stage]`, while pointer leave with an EditUI control focused keeps focus and the edit stage.

## Visualisation Options Drawer

`$APP/src/app/shell/VisualisationOptionsDrawer.tsx` + `.module.scss`: non-modal `section` (`aria-label="Visualisation options"`, `data-viz-drawer`, `id="viz-options-drawer"`, `max-block-size: 45dvh`, `overflow-y: auto`), anchored to the stage bottom. Opening sets `data-drawer-open="true"` so the visualisation squeezes above the drawer (`minmax(0, 1fr) auto`) rather than being covered, and closing re-expands it. Rendered only in the visualisation stage. Contents switch between `$APP/src/app/shell/FlashOptions.tsx` and `LedOptionsView` (option values and defaults are canonically owned by [visualisation modes](ui-visualisation-modes.md) — point to it, do not duplicate them). Focus moves to the drawer's Close button on open; closing restores focus to `[data-viz-options-toggle]`, falling back to `[data-options-toggle]` when the bar is hidden.

## App Settings

`$APP/src/app/shell/AppSettings.tsx` full-stage surface (`data-app-settings`, `Display level={2}` "App Settings") with exactly one preference, `Default visualisation` (`Flash`/`LEDs`), plus `Close`. No default mode, default preset, tempo, signature, accent, lane, or sample controls. `$APP/src/app/shell/appSettings.ts` contract: key `metro-one:app-settings:v1`, JSON `{"defaultVisualisation":"flash"|"leds"}` only; `loadAppSettings()` reads once at screen creation and seeds both the visualisation and default signals, with missing/invalid/malformed/throwing storage falling back to `flash`; changing the preference applies immediately and calls `saveAppSettings()`, which writes best-effort and swallows exceptions.

## Save and Load

Absent/unimplemented (owned by Milestone: Metro Save/Load); no preset state, naming, or storage exists. Save/Load intent is future framing only.
