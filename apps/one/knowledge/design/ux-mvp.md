> ⚠️ **MVP UI NOTES — SUPERSEDED AS THE TARGET UX.** This document describes the delivered MVP only. The target interface is defined by [Metro/Pattern shell and options](ui-shell-and-options.md), [Metro/Pattern edit UI](ui-edit-ui.md), and [visualisations](ui-visualisation-modes.md). Retire or replace MVP-specific notes here as those documents are implemented.

**Purpose:** Define the minimum user experience for the Metro One MVP, as implemented.

## Inputs

The MVP has three inputs, edited in the Settings dialog (`apps/one/src/app/settings/SettingsForm.tsx`):

- Tempo in BPM: a number input from 30 to 260, step 1, defaulting to 100. The tempo service clamps updates to 30–260 BPM rounded to two decimal places.
- Beats per measure (time-signature top number): a number input from 1 to 12; only integer values in that range are applied.
- Beat unit (time-signature bottom number): a select offering `2`, `4`, `8`, or `16`. The denominator changes beat spacing and loop duration: a signature beat spans `4 / div` quarters, so at equal BPM a denominator of 2 makes beats twice as long as 4, while 8 and 16 halve and quarter them.

## Settings Application Timing

- Tempo applies live: the Transport service syncs the tempo signal to the Tone transport BPM with an effect, so changes take effect during playback without a restart.
- Signature edits update the configured signature on the default song part. When playback is stopped, the settings form calls `Transport.syncSoundingSignature()` and the provider-layer sync applies the new sounding signature immediately, so the display and the next start use the new value at once. While playing, the sounding signature — and with it the displayed beat count, beat spacing, and loop duration — applies at the next loop wrap, never mid-measure.

## Start and Stop Behaviour

- Start metronome is disabled while playing; Stop metronome is disabled while stopped. The start handler also no-ops when already playing, awaits Tone readiness before starting the transport, and shows a `Failed to start metronome.` alert if startup rejects.
- Stop halts playback: the transport pauses and rewinds to the loop start, so the current beat resets to 1. There is no separate pause control.
- A polite live region announces `Playing` or `Stopped`, and the text `Beat X of Y` shows the current beat within the measure. The beat count comes from the sounding signature; the current beat comes from the transport time.

## Samples

- Beat 1 is the measure start: it plays the measure-start sample `click.wav` at full velocity, replacing the ordinary beat sample. Every other beat plays `wood.mp3` — at full velocity on accented beats and at half velocity otherwise.
- Sample readiness is exposed but not enforced: the sampler reports `isReady` as false until its samples finish loading (`onload`), and the metronome re-exports that signal, but neither starting playback nor the beat tick checks it. There is no fallback to the ordinary sample before loading finishes — a beat-1 tick before `click.wav` has loaded still triggers the beat-one sample rather than `wood.mp3`.

## Flash Visualisation

The MVP full-screen beat visualisation is named `Flash` (`apps/one/src/app/flash/Flash.tsx`) and is divided into the beats in the measure by `BeatSpaces` (`apps/one/src/app/flash/BeatSpaces.tsx`): one space per beat, each carrying a `data-state` of `is-current`, `is-previous`, or `is-upcoming` and the beat number centred in its space.

As implemented in `apps/one/src/app/flash/BeatSpaces.module.scss`:

- current beat (`is-current`): white background;
- previous beats (`is-previous`): gray background;
- upcoming beats (`is-upcoming`): black background;
- beat number: red, bold (font-weight 700), sized with `clamp(1rem, calc(70vmin / var(--__beats, 4)), 10rem)` so the numbers scale with the beat count.

The Flash stage labels its sections `Beat spaces` and `Controls`, and the beat list is labelled `Beats`.
