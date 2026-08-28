import { expect } from 'vitest';

/**
 * Relative comparison. `toBeCloseTo` is absolute, so it is useless across the range this
 * project actually spans — the same assertion has to hold for 1e-12 F and 1e12 Ω.
 */
export function expectClose(actual: number, expected: number, relativeTolerance = 1e-9): void {
  if (expected === 0) {
    expect(Math.abs(actual)).toBeLessThanOrEqual(relativeTolerance);
    return;
  }
  const relativeError = Math.abs((actual - expected) / expected);
  expect(
    relativeError,
    `expected ${actual} to be within ${relativeTolerance} of ${expected} (relative error ${relativeError})`,
  ).toBeLessThanOrEqual(relativeTolerance);
}
