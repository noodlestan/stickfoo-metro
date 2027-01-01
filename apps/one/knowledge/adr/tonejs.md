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

Metro One has a Tone.js-based playback service layer with deterministic tests for audio readiness, service state, scheduling, sample selection, and metronome lifecycle. The application also contains an `AudioProof` control, but that control is separate from `metronomeService`.

The Studio sandbox at `$STUDIO_SANDBOX` is a comparison reference, not the authority for Metro One behavior. Its `$STUDIO_SANDBOX/src/audio/services/Transport/Transport.ts` and `$STUDIO_SANDBOX/src/audio/services/Metronome/Metronome.ts` show a timeline-aware transport and metronome.

## Decision

Metro One separates Tone.js context startup, transport operations, sample playback, and metronome coordination into services. The metronome service coordinates the Tone, Signature, Sampler, and Transport services. Tempo and Signature services expose reactive state rather than owning the transport.

Starting the metronome first awaits `ToneService.start()`, which resumes the Tone context. If startup has not been cancelled, the metronome registers a repeating quarter-note callback with the Transport service, marks playback active, and starts the transport. Each scheduled callback passes Tone's scheduled time to the Sampler service and advances the current beat from one through the configured signature numerator before returning to beat one.

Stopping playback invalidates pending startup, clears the registered transport event, stops the transport, and resets the current beat to one. The Sampler service uses the measure-start sample on beat one when that sample is ready; otherwise it uses the ordinary sample. It forwards the scheduled time to Tone when triggering a sample.

The current Tempo service stores a bounded, rounded BPM value, but it does not write that value to `Tone.Transport.bpm`. The Signature denominator is stored and exposed, but the current Transport schedule remains a quarter-note repeat. The tested metronome beat cycle uses the signature numerator.

## Consequences

- Each service has a focused boundary that can be tested with controlled Tone.js doubles.
- The service tests establish scheduling and state behavior; they do not verify audible output from a real audio device.
- `AudioProof` starts Tone and a short oscillator as a separate audio proof; it does not invoke `metronomeService`.
- Timeline-aware scheduling, seeking, looping, and measure-based note generation in the Studio reference are not Metro One behavior and are not implied by this decision.

See also the [playback service inventory](../design/components.md) and
[application and playback overview](../design/overview.md).
