# Design: Visualisation Modes

**Purpose:** Define the visualisation contract shared by Metro and Pattern playback, and the three planned visualisations — Flash, LEDs, Classic — each with its own options.

> See [Metro/Pattern shell and options](ui-shell-and-options.md) for how visualisations are switched and optioned (dropdown + bottom drawer that squeezes the viz). Visualisation content is identical in Metro and Pattern: the viz renders the same measure/beat/step stream either mode produces.

## Shared Contract

- Every visualisation renders the current playback position (beat/step within the measure) in sync with audio (Draw-synced to audio time; never anticipating clicks).
- Play-state readouts — **tempo, measure/pattern length, loop count, elapsed time** — are part of the visualisation, not the shell. Each visualisation decides via its own options which readouts it shows.
- Switching visualisation never interrupts playback or changes configuration; it only changes rendering.
- Each visualisation owns its options (colours, sizes, show/hide readouts, etc.), presented in the non-modal bottom drawer.

## Flash (base visualisation, delivered in MVP)

Full-screen beat spaces: one space per beat, current/previous/upcoming states, beat number centred. Delivered behaviour is specified in [UX MVP](ux-mvp.md) (which will be retired as this design is implemented); Flash gains its own options surface (colours, sizes, readout toggles) with the drawer work.

## LEDs (second visualisation — next milestone's only new feature)

A row/set of LED-like beat indicators: lit/unlit (and accent/muted styling) per beat or step, designed for peripheral viewing. Options (when built): LED size/spacing, on/off/accent colours, show/hide loop count and elapsed time, per-step vs per-beat granularity in Pattern mode.

## Classic (third visualisation — later milestone)

A physical-metronome visualisation: an animated swinging arm driven by the beat stream at the current tempo. Its options (when built) cover arm styling/range and readout visibility. Requires beat-synced arm animation (phase-continuous pendulum, not per-beat jumps).

## Sequencing

1. **Flash** — exists (MVP); gains drawer options in the shell milestone.
2. **LEDs** — introduced as the single new feature of the shell-refactor milestone, proving the viz-switching contract.
3. **Classic** — introduced later, together with Flash/LED option completion.
