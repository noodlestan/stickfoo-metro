# Design: Visualisation Modes

**Purpose:** Define the visualisation contract shared by Metro and Pattern playback, and the delivered Flash and LEDs visualisations plus planned Classic, each with its own options.

> See [Metro/Pattern shell and options](ui-shell-and-options.md) for how visualisations are switched and optioned (dropdown + bottom drawer that squeezes the viz). Visualisation content is identical in Metro and Pattern: the viz renders the same measure/beat/step stream either mode produces. Both visualisations render the same sounding beat stream (`signatureService.num()` / `metronomeService.currentBeat()`, Draw-synced).

## Shared Contract

- Every visualisation renders the current playback position (beat/step within the measure) in sync with audio (Draw-synced to audio time; never anticipating clicks).
- No tempo, measure/pattern-length, or elapsed-time readouts are delivered; the only delivered readout is LEDs' optional `Loops: N` (`showLoopCount`, default off, `transportService.loopCount()`).
- Switching visualisation never interrupts playback or changes configuration; it only changes rendering.
- Each visualisation owns its options (colours, sizes, show/hide readouts, etc.), presented in the non-modal bottom drawer. Accent/muted styling and per-step visualisation granularity remain absent/future; delivered Pattern mode uses the same beat-granular visualisation contract and its grid editor is documented in [edit UI](ui-edit-ui.md).

## Flash (delivered)

Full-screen beat spaces: one space per beat, current/previous/upcoming states, beat number centred. `BeatSpaces.tsx` (`aria-label="Beats"`, `data-state` via `getBeatState`, centred beat number, `--__beats` and the six option custom properties). `FlashOptions.tsx` / `DEFAULT_FLASH_BEAT_OPTIONS`:

- current beat colour `#ffffff`
- previous `#808080`
- upcoming `#000000`
- beat number colour `#ff0000`
- beat number weight `700` (select `400`/`700`)
- beat number size `70vmin` (`RangeInput` 30–120vmin, step 5)

See [components](components.md) for component ownership.

## LEDs (delivered)

A row/set of LED-like beat indicators: lit/unlit per beat. `$APP/src/app/visualisations/leds/LedSpaces.tsx` (`aria-label="LEDs"`, `data-leds`, `getBeatState` reuse, one lit/unlit dot per beat, optional `Loops: N` readout). `LedOptions.tsx` (`LedOptionsView`) / `DEFAULT_LED_OPTIONS`:

- LED size `32px` (16–64px, step 4)
- spacing `12px` (4–32px, step 2)
- lit `#ffffff`
- unlit `#3a3a3a`
- show loop count off

Accent/muted styling and per-step visualisation granularity remain absent/future (Pattern playback itself is sub-step; visualisations render the beat stream in both modes).

## Classic (absent)

Absent and owned by Milestone: Metro Classic Viz. A physical-metronome visualisation: an animated swinging arm driven by the beat stream at the current tempo. Its options (when built) cover arm styling/range and readout visibility. Requires beat-synced arm animation (phase-continuous pendulum, not per-beat jumps).

## Sequencing

Flash and LEDs are delivered; Classic and option completion beyond the enumerations above belong to later milestones.
