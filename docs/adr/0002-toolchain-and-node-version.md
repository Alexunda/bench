# ADR 0002 — Toolchain: pnpm via Homebrew, CI on Node LTS

**Status:** accepted
**Date:** 2026-08-28

## Context

The brief specifies pnpm workspaces. The development machine had neither `pnpm` nor
`corepack` — Node no longer bundles corepack, so `corepack enable pnpm` was not available.
Local Node is v26.5.0 (Homebrew), which is the _current_ release, not LTS. The active LTS
line is Node 24 (Krypton).

The machine also runs Miniforge with a DTU-pinned conda `base` environment that must not be
disturbed. Node installed via Homebrew is entirely independent of conda, so Node work cannot
damage it.

## Decision

1. Install pnpm with `brew install pnpm`, matching the rest of the machine's toolchain, and
   pin the version in `package.json` via `packageManager`.
2. Pin CI to the active LTS through `.nvmrc` (currently `24`) rather than to the local
   current release, and set `engines.node` to `>=22`.

## Consequences

- CI runs a different Node major than local development (24 vs 26). For a TypeScript build
  with no native addons this is low risk, and it is the version a clean clone or a deploy
  target would use. `engines` covers both.
- Bumping the LTS is a one-line change to `.nvmrc`; CI reads it via `node-version-file`.
- pnpm upgrades are explicit, because `packageManager` pins the version.
