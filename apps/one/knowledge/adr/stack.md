# Metro One - Stack Decisions

**Purpose:** Record the implementation stack decisions for Metro One.

## Decision: TypeScript Base

**Status:** Adopted

**Decision:** TypeScript is the implementation language.

## Decision: SolidJS and Vite Application

**Status:** Adopted

**Decision:** Use SolidJS with Vite (`solid-js`, `vite-plugin-solid`, `vite`) as the application framework and build tool. SCSS is compiled with `sass-embedded`, with standard-ui globals injected through `additionalData` in `vite.config.ts`.

## Decision: Routing

**Status:** Adopted

**Decision:** Use `@solidjs/router` for routing; it owns the `/` and `/about` screens.

## Decision: Tone.js Audio

**Status:** Adopted

**Decision:** Use `tone` for metronome audio.

## Decision: No Comply UI

**Status:** Adopted

**Decision:** Use `@no-comply/standard-ui` with `@no-comply/solid-contexts` for the application UI.

## Decision: Testing

**Status:** Adopted

**Decision:** Use `vitest` with `@vitest/coverage-v8` at the root for testing, with `jsdom` pragma environments.

## Decision: Toolchain

**Status:** Adopted

**Decision:** Use Node `^24.0.0` and npm `^11.12.1` from `$METRO/package.json` `engines`/`devEngines`/`packageManager`, with `$APP` aligned on Node `^24.0.0`. Exact dependency versions live in `$METRO/package.json` and `$APP/package.json`, not in this ADR.

## Decision: Native Wrapper

**Status:** TBD

**Decision:** The native wrapper framework remains undecided until post-MVP platform research provides enough evidence.
