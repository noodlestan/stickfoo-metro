# Guide: Stickfoo Metro

> Host and manage the Stickfoo Metro application packages and source code.

Monorepo containing the Stickfoo Metro application packages and source code. Planning artefacts are maintained in `stickfoo-project/metro/apps/one/`.

## Recommended Reading

Agents SHOULD scan these files for relevant clarifications when faced with ambiguity or omissions that may result from missing definitions.

- `_guide.md` — this file: system overview, layout, setup, verification.
- `_records/project.art` — the project record.
- `_records/repository.art` — the repository record.

## Repository Layout

```
_guide.md      — this file
_records/      — project, repository, and license records
apps/          — application packages
libs/          — extracted library packages
```

## Records Management

Records are co-located with the resources they describe in `_records/` directories:

- **Project:** `_records/project.art`
- **Repository:** `_records/repository.art`
- **License:** `_records/license.art`

## Conventions

This repository follows strict conventions.

Read the installed convention indexes listed below and follow them when planning and executing work.

The following conventions apply to all packages in this repository:

- `./node_modules/@noodlestan/conventions-project-repository/art/index.md` — Project Repository conventions.
- `./node_modules/@noodlestan/conventions-repository/art/index.md` — Repository conventions.
- `./node_modules/@noodlestan/conventions-npm-manifest/art/index.md` — NPM Manifest conventions.
- `./node_modules/@noodlestan/conventions-package/art/index.md` — Package conventions.
- `./node_modules/@noodlestan/conventions-knowledge/art/index.md` — Knowledge conventions.
- `./node_modules/@noodlestan/conventions-typescript/art/index.md` — TypeScript conventions.
- `./node_modules/@noodlestan/conventions-typescript-testing/art/index.md` — TypeScript Testing conventions.
- `./node_modules/@noodlestan/conventions-solidjs/art/index.md` — SolidJS conventions.
- `./node_modules/@noodlestan/conventions-jsx/art/index.md` — JSX conventions.
- `./node_modules/@noodlestan/conventions-scss/art/index.md` — SCSS conventions.

## Workflows

Projects in this repository use the following workflows:

| Workflow / Path                                                            | Purpose                                                                                           |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Planning Work** `$DOMAINS/work/workflows/planning-work/workflow.art`     | Create and manage work item lifecycles, collecting operational instructions according to context. |
| **Delegating Work** `$DOMAINS/work/workflows/delegating-work/workflow.art` | Organize work delegation to sub-agents with validation, execution, and verification.              |
| **Executing Work** `$DOMAINS/work/workflows/executing-work/workflow.art`   | Organize work execution in order to produce completed, verified outcomes and feedback.            |
| **Deploying** `$DOMAINS/deployments/workflows/deploying/workflow.art`      | Organizes deployment of artefacts in operations.                                                  |

## Planning

Planning for this repository is maintained in `stickfoo-project/metro/apps/one/`. The relationship is declared in `package.json` through `artDependencies`.

## Operating Instructions

### Operating Instructions: Setting Up

**Instructions:**

Run from the repository root (monorepo):

```bash
npm ci # to install dependencies.
```

### Operating Instructions: Verifying Completion

**Instructions:**

Runs automatically on pre-commit hook (from the repository root):

```bash
npm run ci # lint, test and build
```
