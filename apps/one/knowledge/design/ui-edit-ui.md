# Design: Metro/Pattern Edit UI

**Purpose:** Define the shared, scrollable option groups of the Metro/Pattern edit UI and the two mode-specific grid editors composed into it.

> This is the **edit UI**, not an "edit mode": it occupies 100% of the stage on demand (see [Metro/Pattern shell and options](ui-shell-and-options.md)) while playback controls stay one tap away. The word "settings" is retired for these controls — they are **options**.

## Principles

- **Vertically scrollable** over the full stage height; long option lists must never clip.
- Options are **grouped and collapsible**. Groups expand/collapse independently; the Measure group is expanded by default.
- **Composition, not inheritance:** Metro and Pattern edit UIs are composed from the same common groups. Each mode composes all common groups plus exactly one mode-specific grid editor. Neither mode owns a private copy of the common options.
- While a mode is playing, its visualisation **or** its edit UI fills the stage — never a settings dialog over a hidden stage.

## Common Groups (both modes)

### Measure

Expanded by default. The three foundational play options:

- **Tempo** (BPM).
- **Num beats** (beats per measure).
- **Beat base** (the beat unit / denominator currently offered as 2, 4, 8, 16).

### Practice Time

Either/or session bounds:

- **Time to practise** (elapsed-time limit), or
- **Count loops** (loop-count limit).

Exactly one bounds a session; selecting one disables the other.

### Count

- **Num beats** count-in / count display options for the current measure structure (beat counting affordances shared by both modes).

### Speedup / Slowdown

- **When** it engages (after N loops / at elapsed time / immediately — exact trigger set decided in implementation).
- **By how much** (tempo step or percentage per engagement).
- **Limits** (minimum/maximum BPM the ramp respects, in addition to the global 30–260 bounds).

### Mute

- **When** muting engages (e.g. every Nth loop, after N loops).
- **For how long** (duration in loops/time).

Mute applies to playback in whichever mode is active; it is one shared group, not per-mode behaviour.

## Mode-Specific Grid Editors

Exactly one grid editor is composed per mode, after the common groups.

### Metro Grid Editor

- **Enable/disable accents** (the feature toggle; accents are off by default, populated from the factory accent table on first enable).
- **Per-beat accent on/off** cells for every beat of the current measure.
- **Per-beat mute** cells (a muted beat sounds nothing, accent or not).
- **Accent amount** — a slider for the volume difference between accented and non-accented beats (accent velocity as a percentage/multiple of ordinary velocity).
- **Sample assignment per role** — choose the samples for the fixed roles: measure-start sample, ordinary beat sample, and subdivision sample (the subdivision sample is a feature; today only the first two exist).

Metro therefore still sounds one fixed voice; the grid edits _which_ beats are accented or muted and _how much_ accents stand out.

### Pattern Grid Editor

- **Lanes** — add/remove lanes.
- **Sample per lane** — assign a sample to each lane.
- **Cells** — on/off per lane × step cell.
- **Volume per lane** — editable lane volume.

Pattern playback is the lanes sounding together on the shared measure grid; there are no per-beat accents in Pattern mode (lane volumes and cell on/off are its dynamics).
