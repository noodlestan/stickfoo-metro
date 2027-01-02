# Design: Metro/Pattern Edit UI

**Purpose:** Define the delivered Metro edit UI groups and empty grid-editor slot; deferred groups and editors are future.

> This is the **edit UI**, not an "edit mode": it occupies 100% of the stage on demand (see [Metro/Pattern shell and options](ui-shell-and-options.md)) while playback controls stay one tap away. The word "settings" survives only as `App Settings` for global defaults (see [Metro/Pattern shell and options](ui-shell-and-options.md)); otherwise these controls are **options**.

## Principles

`$APP/src/app/edit-ui/EditUI.tsx` (`data-edit-ui`, vertically scrollable) and `OptionGroup.tsx` (`aria-expanded` header button, `data-option-group-content`): Measure expanded by default. `MetroGridEditorSlot` renders `null`. Opening Edit dismisses the options bar and focuses `[data-edit-stage]`; `OptionsBar`/`PlayPauseOverlay` persist (see [Metro/Pattern shell and options](ui-shell-and-options.md) for hide/focus detail). The edit UI fills the stage instead of showing an overlay over a hidden stage.

## Common Groups (both modes)

### Measure

Expanded by default. Delivered labels and bounds from `MeasureGroup.tsx`:

- `Tempo (BPM)` (30–260)
- `Beats per measure` (1–12 integers)
- `Beat unit` (`2`, `4`, `8`, `16`)

Point to [components](components.md) for `MeasureGroup` ownership and `musical-service-layer.md` for live-tempo / stopped-immediate / next-loop signature semantics.

### Practice Time

Not delivered in the current shell (absent until its owning milestone, adopted bundle A). Descriptive text retained as future framing only.

Either/or session bounds:

- **Time to practise** (elapsed-time limit), or
- **Count loops** (loop-count limit).

Exactly one bounds a session; selecting one disables the other.

### Count

Not delivered in the current shell (absent until its owning milestone, adopted bundle A). Descriptive text retained as future framing only.

- **Num beats** count-in / count display options for the current measure structure (beat counting affordances shared by both modes).

### Speedup / Slowdown

Not delivered in the current shell (absent until its owning milestone, adopted bundle A). Descriptive text retained as future framing only.

- **When** it engages (after N loops / at elapsed time / immediately — exact trigger set decided in implementation).
- **By how much** (tempo step or percentage per engagement).
- **Limits** (minimum/maximum BPM the ramp respects, in addition to the global 30–260 bounds).

### Mute

Not delivered in the current shell (absent until its owning milestone, adopted bundle A). Descriptive text retained as future framing only.

- **When** muting engages (e.g. every Nth loop, after N loops).
- **For how long** (duration in loops/time).

Mute applies to playback in whichever mode is active; it is one shared group, not per-mode behaviour.

## Mode-Specific Grid Editors

`MetroGridEditorSlot` currently renders `null` (Metro grid editor arrives with Milestone: Metro Accents Editor); the Pattern grid editor is absent with Pattern mode (Milestone: Metro Pattern). Retained bullet descriptions are future framing only.

### Metro Grid Editor

- **Enable/disable accents** (the feature toggle; accents are off by default, populated from the factory accent table on first enable).
- **Per-beat accent on/off** cells for every beat of the current measure.
- **Per-beat mute** cells (a muted beat sounds nothing, accent or not).
- **Accent amount** — a slider for the volume difference between accented and non-accented beats (accent velocity as a percentage/multiple of ordinary velocity).
- **Sample assignment per role** — choose the samples for the fixed roles: measure-start sample, ordinary beat sample, and subdivision sample (the subdivision sample is a feature; today only the first two exist).

Metro therefore still sounds one fixed voice; when delivered, the grid editor will edit _which_ beats are accented or muted and _how much_ accents stand out.

### Pattern Grid Editor

- **Lanes** — add/remove lanes.
- **Sample per lane** — assign a sample to each lane.
- **Cells** — on/off per lane × step cell.
- **Volume per lane** — editable lane volume.

Pattern playback is the lanes sounding together on the shared measure grid; there are no per-beat accents in Pattern mode (lane volumes and cell on/off are its dynamics).
