# ADR: Metro One Musical Service Layer

**Status:** Accepted

## Source Roots

The roots below are relative to `$WORKSPACE`, the workspace root defined in the workspace guide. `$APP` is the Metro One package under `$METRO`.

| Variable          | Workspace-relative root                                       | Purpose                          |
| ----------------- | ------------------------------------------------------------- | -------------------------------- |
| `$METRO`          | `checkouts/stickfoo-metro`                                    | Metro implementation repository  |
| `$APP`            | `checkouts/stickfoo-metro/apps/one` (under `$METRO/apps/one`) | Metro One implementation package |
| `$STUDIO_SANDBOX` | `checkouts/studio/apps/sandbox`                               | Studio Sandbox PoC (port source) |

## Context

Before the port, Metro One's playback layer was a thin adaptation of the Studio Sandbox PoC boundaries: a Metronome beat counter over a quarter-note repeat, a BPM applied only at start, and a beat-unit (`div`) setting that playback never read. The PoC itself contained a fuller hand-written abstraction — a musical timeline, a custom transport scheduler, barline signature application, and accent patterns — designed for song arrangement, of which Metro One's one-bar groove loop is a degenerate case and whose arrangement model maps onto the roadmap's groove switching, Pattern Mode, and Song Mode.

## Decision

Port the PoC musical service layer into Metro One (`$APP/src/app/audio/`), preserving its names and semantics (`Song`, `SongPart`, `Arrangement`, `Timeline`, `FooTime`) for later library extraction, with these adaptations:

- Explicit factory dependency injection instead of the PoC service locator; per-instance signals instead of module-level stores.
- Current Tone APIs only (`getTransport()`), with `timeSignature = 1` established at Transport creation.
- Div-correct time conversions and unit-consistent beat math (the PoC was only correct for div 4).
- A computed loop window from the Timeline (offset 100 quarters retained for pre-roll), tick times derived from scheduled seconds, window-based step firing with per-step audio times, and `Draw`-synced UI updates.
- A sounding-timeline snapshot so signature edits apply at the next loop while playing, immediately when stopped; tempo stays live via a Transport-side sync.
- DAW-only PoC surface (event playback, lanes, tracks) is not ported.

This supersedes the scheduling portions of the [Tone.js playback services ADR](tonejs.md); its service-boundary rationale (pure Tempo/Signature stores, focused Tone doubles) remains in force.

## Consequences

- Beat unit now governs feel and loop duration (2 = half speed, 8 = double, 16 = quadruple at equal BPM); signature and tempo changes behave musically (next loop / live respectively).
- The pure core (time math, Timeline generation) is unit-tested across signatures; the scheduler is testable through factory doubles, though real timing behaviour still requires browser listening (see [testing and mocking](../design/testing-and-mocking.md)).
- Tone/Solid boundary workarounds and accepted debt are recorded in [workarounds and technical debt](../design/workarounds-and-technical-debt.md); explicit entry-point graph construction is delivered by `createAudioServices` inside `AudioServicesProvider`, while Tone transport injection into `createTransportService` remains deferred (D1 in [workarounds and technical debt](../design/workarounds-and-technical-debt.md)), so extraction stays pending.

See also the [musical service layer design](../design/musical-service-layer.md).
