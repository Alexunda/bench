# Bench

An offline-capable interactive electronics toolkit: part calculator suite, part simulator,
part formula reference. Built for first-semester Elektroteknologi at DTU Lyngby
(34600 Elektriske kredsløb 1, 02138 Digital elektronik 1).

Every tool does three things: **solves in any direction**, **shows its work** as rendered
maths, and **warns** when a result is physically or practically questionable.

Bench is a learning and bench-work tool. It is not a SPICE simulator.

## Requirements

- Node >= 22 (see `.nvmrc`; CI runs the active LTS)
- pnpm 11 (`brew install pnpm`)

## Getting started

```bash
pnpm install
pnpm dev
```

## Scripts

| Command                  | What it does                                          |
| ------------------------ | ----------------------------------------------------- |
| `pnpm dev`               | Vite dev server for `apps/web`                        |
| `pnpm build`             | Builds every workspace package                        |
| `pnpm test`              | Vitest across every package                           |
| `pnpm typecheck`         | `tsc --noEmit` across every package                   |
| `pnpm lint`              | ESLint across the repo                                |
| `pnpm format`            | Prettier write                                        |
| `pnpm check:core-purity` | Asserts `packages/core` has zero runtime dependencies |
| `pnpm verify`            | Everything CI runs, in order                          |

## Layout

```
packages/core   pure TypeScript: units, parsing, relations, solving, validation
apps/web        Vite + React UI. Contains no formulas.
docs/           BRIEF.md (full spec), DESIGN.md, adr/
```

`packages/core` has zero runtime dependencies and no React, so it can be reused from a CLI
or from Study Hub. `apps/web` is UI only. This separation is enforced by ESLint and by
`scripts/check-core-purity.mjs`.

## Documentation

- `CLAUDE.md` — working conventions and current status. Read this first.
- `docs/BRIEF.md` — the full project brief and phase plan.
- `docs/DESIGN.md` — visual identity and its justification.
- `docs/adr/` — one short record per non-obvious decision.
