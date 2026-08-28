# ADR 0003 — Core purity is enforced, not documented

**Status:** accepted
**Date:** 2026-08-28

## Context

The first non-negotiable architecture rule is that `packages/core` is pure TypeScript with
zero runtime dependencies and no React, so it can later be imported by Study Hub or a CLI.
Rules of this kind decay. A rule that lives only in prose gets broken in a late session by an
agent that has not re-read the prose, and the breakage is usually invisible until the reuse
is actually attempted — which, by the brief's plan, is Phase 8, many months away.

## Decision

Enforce the rule three ways, all running in CI:

1. **ESLint** `no-restricted-imports` on `packages/core/**/*.ts` bans `react`, `react-dom`,
   `node:*` and any import from the app.
2. **`scripts/check-core-purity.mjs`** asserts that core's `dependencies`,
   `peerDependencies` and `optionalDependencies` are all empty, and greps the source for
   platform globals.
3. **A plain-Node smoke import** of the built `packages/core/dist/index.js` in CI, which is
   the literal claim the rule makes.

## Consequences

- Violating the rule fails the build immediately, in the session that caused it.
- The correct response to a failure is to remove the dependency, never to relax the check.
  This is stated in the script's own header comment so it is visible at the point of failure.
- Core must be built before the smoke test, so `pnpm build` emits `dist/` even though the
  workspace itself consumes core from `src/`.
