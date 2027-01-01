# ADR: Metro One Tone.js Playback Services

**Status:** Accepted — scheduling paragraphs superseded by the [musical service layer ADR](musical-service-layer.md) (timeline scheduler, computed loop, div-aware playback); service-boundary rationale remains in force.

## Source Roots

The roots below are relative to `$WORKSPACE`, the workspace root defined in the workspace guide. `$APP` is the Metro One package under `$METRO`.

| Variable          | Workspace-relative root                                       | Purpose                          |
| ----------------- | ------------------------------------------------------------- | -------------------------------- |
| `$METRO`          | `checkouts/stickfoo-metro`                                    | Metro implementation repository  |
| `$APP`            | `checkouts/stickfoo-metro/apps/one` (under `$METRO/apps/one`) | Metro One implementation package |
| `$STUDIO_SANDBOX` | `checkouts/studio/apps/sandbox`                               | Tone.js comparison application   |

## Context

Metro One has a Tone.js-based playback service layer with deterministic tests for audio readiness, service state, scheduling, sample selection, and metronome lifecycle.

The Studio sandbox at `$STUDIO_SANDBOX` is a comparison reference, not the authority for Metro One behavior. Its `$STUDIO_SANDBOX/src/audio/services/Transport/Transport.ts` and `$STUDIO_SANDBOX/src/audio/services/Metronome/Metronome.ts` show a timeline-aware transport and metronome.

## Decision

Metro One separates Tone.js context startup, transport operations, sample playback, and metronome coordination into services. The metronome service coordinates the Tone, Signature, Sampler, and Transport services. Tempo and Signature services expose reactive state rather than owning the transport.

Starting the metronome first awaits `ToneService.start()`, which resumes the Tone context. If startup has not been cancelled, the metronome subscribes to the Transport scheduler at signature-beat intervals and starts the transport; the scheduler fires due steps in its tick window at their exact audio times. The current scheduling behaviour is recorded in the [musical service layer ADR](musical-service-layer.md) and the [musical service layer design](../design/musical-service-layer.md), which supersede the scheduling account formerly given here.

Stopping playback invalidates pending startup, clears the registered transport event, stops the transport, and resets the current beat to one. On beat one the measure-start sample replaces the ordinary sample, with no readiness gate (see the [musical service layer ADR](musical-service-layer.md)). It forwards the scheduled time to Tone when triggering a sample.

The Tempo service stores a bounded, rounded BPM value; Transport syncs that value to `Tone.Transport.bpm` live with an effect, so tempo changes apply during playback. The Signature denominator drives beat spacing and the `${div}n` note duration (see the [musical service layer ADR](musical-service-layer.md) and [musical service layer design](../design/musical-service-layer.md)).

## Consequences

- Each service has a focused boundary that can be tested with controlled Tone.js doubles.
- The service tests establish scheduling and state behavior; they do not verify audible output from a real audio device.
- Timeline-aware scheduling, seeking, looping, and measure-based note generation are now Metro One behaviour under the superseding [musical service layer ADR](musical-service-layer.md); this ADR's service-boundary rationale remains in force.

See also the [playback service inventory](../design/components.md) and
[application and playback overview](../design/overview.md).
