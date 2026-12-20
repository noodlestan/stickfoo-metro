# Design: UX MVP

**Purpose:** Define the minimum user experience for the Metro One MVP.

## Inputs

The MVP has three inputs:

- Time-signature top number: integer `1–12`.
- Time-signature bottom number: `2`, `4`, `8`, or `16`.
- Tempo in BPM.

## Stop Behaviour

Stop halts playback and resets the visualisation to beat 1. Pause is later scope.

## Flash Visualisation

The MVP full-screen beat visualisation is named `Flash` and is divided into the beats in the measure:

- current beat: white;
- previous beats: gray;
- upcoming beats: black;
- beat number centred in its space, using the largest practical bold red font.

Colour contrast and accessibility are validated during implementation.
