# Guide: Metro One

## Recommended Reading

- `knowledge/index.md` — Metro One design documents and decision records.
- `../../_guide.md` — Stickfoo Metro repository layout, conventions, setup, and verification.

## Package Layout

```
knowledge/ — Metro One decisions and design.
public/    — Public assets, including the public/audio/metronome/click.wav and public/audio/metronome/wood.mp3 samples.
src/       — Application source code.
```

## Conventions

This package follows strict conventions.

::READ `../../_guide.md` for repository-wide conventions.

- `../../node_modules/@noodlestan/conventions-application/art/index.md` — Application conventions.

## Workflow

- Planning Work — planning artefacts for this package are maintained in the stickfoo-project repository at `plan/metro/apps/one/`, the repository declared by `artDependencies` in `package.json`.
- Executing Work — implement and verify in this package.

## Setup

Run `npm ci` at the repository root.

## Verification

- `npm run ci` in this package and at the repository root.
- `npm run peer:check` at the repository root.
- The lefthook pre-commit sequence is `clean` → `peer:check` → `ci`.

## Planning

Planning for this package is maintained in a separate repository. The relationship is declared in `package.json` through `artDependencies`.
