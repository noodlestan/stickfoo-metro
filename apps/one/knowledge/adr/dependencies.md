# Metro One - Dependencies Decisions

**Purpose:** Record the dependency and extraction decisions for Metro One.

## Decision: Tone.js for Audio

**Status:** Adopted

**Decision:** Use Tone.js for metronome audio.

## Decision: SolidJS as Reactive Framework

**Status:** Adopted

**Decision:** Use SolidJS as the application reactive framework.

## Decision: No-Comply for UI

**Status:** Adopted

**Decision:** Use no-comply for the application UI.

## Decision: Runtime Dependencies

**Status:** Adopted

**Decision:** The runtime dependencies in `$APP/package.json` `dependencies` are `solid-js`, `tone`, `@no-comply/standard-ui`, `@solidjs/router`, and `@no-comply/solid-contexts`.

## Decision: Development and Tooling Dependencies

**Status:** Adopted

**Decision:** App development dependencies are `vite-plugin-solid`, `vitest`, `jsdom`, `sass-embedded`, and `@noodlestan/conventions-application`. Hoisted root dependencies are `turbo`, `prettier`/`@noodlestan/prettier-config`, `eslint`/`@noodlestan/eslint-config`, `typescript`, `vite`, `vitest`/`@vitest/coverage-v8`, `lefthook`, `@noodle-commons/peer` providing `peer:check`, `@noodlestan/conventions-*` knowledge packages, and `@types/node`.

## Decision: Post-Cleanup Absences

**Status:** Adopted

**Decision:** `vite-plugin-solid-svg` is not a dependency (no SVG plugin is registered in `vite.config.ts`), and `@no-comply/solid-dev-tools` is not shipped (`DebugStyles` is not rendered in `UIRootProvider`).

## Decision: Peer-Mandated Root Dependencies

**Status:** Adopted

**Decision:** `@noodlestan/tsconfig` and `@noodlestan/conventions-unit-tests` stay in the root manifest as peer-mandated `Root TS` dependencies despite having no in-repo references (see D6 in [workarounds and technical debt](../design/workarounds-and-technical-debt.md)).

## Decision: No Library Extractions

**Status:** Adopted

**Decision:** Keep the implementation self-contained: explicit entry-point graph construction is delivered by `AudioServicesProvider`/`createAudioServices` (Phase #1, see D1 in [workarounds and technical debt](../design/workarounds-and-technical-debt.md)), while Tone transport injection into `createTransportService` remains deferred; completion of the shell does not trigger extraction.
