/**
 * @bench/core — the pure computational layer of Bench.
 *
 * Rules that this package must always satisfy (see CLAUDE.md):
 *   - zero runtime dependencies
 *   - no React, no DOM, no browser globals
 *   - importable from a plain Node script
 *   - every quantity crossing a module boundary is a `Quantity`, never a raw `number`
 *
 * Phase 0 ships no domain code. Units and numbers land in Phase 1.
 */

/** Package marker, used by the Phase 0 smoke test to prove the build is importable. */
export const CORE_PACKAGE = '@bench/core' as const;
