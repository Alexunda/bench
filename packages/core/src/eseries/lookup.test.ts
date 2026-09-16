import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import { errorPercent } from '../quantity/arithmetic.js';
import { nearestStandardValues } from './lookup.js';
import type { ESeriesName } from './series.js';

interface NearestCase {
  readonly target: number;
  readonly series: ESeriesName;
  readonly below: number;
  readonly above: number;
  readonly closest: number;
  readonly why: string;
}

const CASES: readonly NearestCase[] = [
  {
    target: 173.91,
    series: 'E24',
    below: 160,
    above: 180,
    closest: 180,
    why: "the brief's own example — nobody can buy 173.91 Ω",
  },
  {
    target: 1000,
    series: 'E24',
    below: 1000,
    above: 1000,
    closest: 1000,
    why: 'an exact standard value',
  },
  { target: 0.47, series: 'E24', below: 0.47, above: 0.47, closest: 0.47, why: 'sub-ohm, exact' },
  {
    target: 4.7e6,
    series: 'E12',
    below: 4.7e6,
    above: 4.7e6,
    closest: 4.7e6,
    why: 'megohm, exact',
  },
  {
    target: 9.9,
    series: 'E6',
    below: 6.8,
    above: 10,
    closest: 10,
    why: 'crosses a decade boundary',
  },
  {
    target: 1.05,
    series: 'E6',
    below: 1,
    above: 1.5,
    closest: 1,
    why: 'coarse series, closest is below',
  },
  { target: 320, series: 'E24', below: 300, above: 330, closest: 330, why: 'closest is above' },
  {
    target: 1e-3,
    series: 'E24',
    below: 1e-3,
    above: 1e-3,
    closest: 1e-3,
    why: 'very small magnitude',
  },
  { target: 1e9, series: 'E24', below: 1e9, above: 1e9, closest: 1e9, why: 'very large magnitude' },
];

describe('nearestStandardValues', () => {
  it.each(CASES)(
    '$target in $series → $closest ($why)',
    ({ target, series, below, above, closest }) => {
      const result = nearestStandardValues(target, series);

      expectClose(result.below.value, below, 1e-6);
      expectClose(result.above.value, above, 1e-6);
      expectClose(result.closest.value, closest, 1e-6);
    },
  );

  it('reports the signed error of the chosen value', () => {
    const result = nearestStandardValues(173.91, 'E24');

    expectClose(result.closest.errorPercent, 3.5017, 1e-3);
    expect(result.below.errorPercent).toBeLessThan(0);
    expect(result.above.errorPercent).toBeGreaterThan(0);
    expect(result.exact).toBe(false);
  });

  it('flags an exact hit with zero error', () => {
    const result = nearestStandardValues(4700, 'E24');

    expect(result.exact).toBe(true);
    expectClose(result.closest.errorPercent, 0);
  });

  it('always brackets the target', () => {
    for (const target of [1.01, 17.5, 173.91, 2200, 68000, 1.5e6]) {
      const result = nearestStandardValues(target, 'E96');
      expect(result.below.value).toBeLessThanOrEqual(target * (1 + 1e-9));
      expect(result.above.value).toBeGreaterThanOrEqual(target * (1 - 1e-9));
    }
  });

  it('gets closer as the series gets finer', () => {
    const coarse = Math.abs(nearestStandardValues(173.91, 'E6').closest.errorPercent);
    const medium = Math.abs(nearestStandardValues(173.91, 'E24').closest.errorPercent);
    const fine = Math.abs(nearestStandardValues(173.91, 'E192').closest.errorPercent);

    expect(medium).toBeLessThanOrEqual(coarse);
    expect(fine).toBeLessThanOrEqual(medium);
  });

  it.each([
    { target: 0, why: 'zero' },
    { target: -100, why: 'negative' },
    { target: Number.NaN, why: 'NaN' },
    { target: Number.POSITIVE_INFINITY, why: 'Infinity' },
  ])('throws for a $why target, since no component has one', ({ target }) => {
    expect(() => nearestStandardValues(target, 'E24')).toThrow();
  });
});

describe('errorPercent', () => {
  it.each([
    { actual: 180, target: 173.91, expected: 3.5017, why: 'above target' },
    { actual: 160, target: 173.91, expected: -7.9984, why: 'below target' },
    { actual: 100, target: 100, expected: 0, why: 'exact' },
  ])('$actual vs $target → $expected% ($why)', ({ actual, target, expected }) => {
    expectClose(errorPercent(actual, target), expected, 1e-3);
  });
});
