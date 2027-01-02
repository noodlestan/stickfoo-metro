# Design: Metro/Pattern Shell and Options

**Purpose:** Define the post-MVP application shell: two listening modes (**Metro** and **Pattern**) sharing one playback model, one 100%-screen stage, a call-out options bar, persistent play/pause overlay, app settings, and unified save/load.

> The delivered MVP interface is documented separately in [UX MVP](ux-mvp.md); that document is being diluted as this design is implemented.

## Modes: Metro vs Pattern

The app has exactly two listening modes. They differ only in **what you hear** and **how you configure it** — playback mechanics (tempo, measure length, loop) are shared.

- **Metro** — one fixed voice: 2 or 3 fixed samples (measure-start, ordinary beat, and the subdivision sample as the feature's third sample) sounding on the beat structure, with per-beat editable accents/mutes and an accent-volume amount. See [Metro/Pattern edit UI](ui-edit-ui.md).
- **Pattern** — different lanes, one assignable sample per lane, each with editable volume and on/off cells. The pattern is still one measure.

There is no separate Practice mode. Practice-time behaviours (counting loops or elapsed time, speedup/slowdown, muting windows) are play options inside both modes (edit UI groups), not a mode.

Song mode is a later composition over patterns/loops and is out of scope here; the shell must not preclude it.

## 100% Stage

Whatever the current mode, it uses 100% of the screen:

- The **visualisation** (see [visualisation modes](ui-visualisation-modes.md)) fills the stage while playing/listening.
- The **edit UI** (see [Metro/Pattern edit UI](ui-edit-ui.md)) fills the stage while configuring — the user explicitly called this the _edit UI_, not "edit mode".
- Nothing else (headers, footers, settings forms) permanently occupies stage space.

## Permanent Overlays

Two controls float over the stage at all times, in both the visualisation and the edit UI:

- **Options call-out button** — top-left corner. Opens/closes the options bar.
- **Play/pause button** — bottom-right corner. Starts and pauses playback from any view (visualisation or edit UI) without opening anything.

## Options Bar

A bar called out from the top-left button, containing exactly:

1. **Mode chooser** — Metro / Pattern.
2. **Tempo control** — current tempo slider with `−`/`+` quick buttons on either side.
3. **Edit button** — switch the stage to the edit UI (and back to the visualisation).
4. **Visualisation dropdown** — switch visualisation (Flash / LEDs / Classic).
5. **Visualisation options button** — opens the visualisation options drawer (only when the current visualisation has options).
6. **Preset name** — the current preset's name.
7. **Unsaved indicator** — shown when the current configuration differs from the named preset.
8. **Save button** — save as new or override the existing preset.
9. **Load button** — open the unified load screen.
10. **Settings button** — open App Settings.
11. **Pin button** — make the options bar sticky so it does not disappear automatically.
12. **About button**.

Unpinned, the bar disappears automatically (timeout/leave); pinned, it stays until unpinned or closed. Its exact motion/timing is an implementation detail of the shell, not a mode concern.

## Visualisation Options Drawer

The visualisation options open in a **non-modal drawer from the bottom**:

- It must not hide the visualisation: the viz **squeezes** (shrinks/reflows) so options and visualisation remain visible side by side (stacked: options below, viz above).
- On small screens not all options fit at once. Whether they scroll, use tabs, or both is decided during implementation of that visualisation's options — the contract is only: viz stays visible, options stay reachable.
- Contents are per-visualisation (colours, sizes, show/hide toggles, and which readouts the viz displays — tempo, measure/pattern length, loop count, elapsed time, etc.). See [visualisation modes](ui-visualisation-modes.md).

## App Settings

The Settings button opens **App Settings** — global application preferences only, distinct from per-mode play options:

- Default mode (Metro or Pattern at startup).
- Default visualisation.
- Default preset.

App Settings contains no tempo, signature, accent, lane, or sample controls; those are play options in the edit UI.

## Save and Load

Available in either mode, from the options bar:

- **Save** — choose **new** (name a new preset) or **override existing** (replace the named preset). The preset name + unsaved indicator in the options bar reflect this state.
- **Load** — one unified load screen listing existing presets with their names and attributes, with a **Metro / Pattern** filter at the top (a Song filter joins it later). Loading applies the preset to the current mode; deleting requires confirmation.

Presets are mode-specific content (a Metro preset stores Metro configuration; a Pattern preset stores lanes/cells/sample assignments/volumes) under one shared save/load surface.
