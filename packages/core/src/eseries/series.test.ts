import { describe, expect, it } from 'vitest';

import { E_SERIES_NAMES, type ESeriesName, seriesDecade, seriesValuesAround } from './series.js';

const EXPECTED_COUNT: Record<ESeriesName, number> = {
  E6: 6,
  E12: 12,
  E24: 24,
  E48: 48,
  E96: 96,
  E192: 192,
};

describe('series tables', () => {
  it.each(E_SERIES_NAMES)('%s has the right number of values per decade', (series) => {
    expect(seriesDecade(series)).toHaveLength(EXPECTED_COUNT[series]);
  });

  it.each(E_SERIES_NAMES)('%s is sorted ascending and lies within [1, 10)', (series) => {
    const values = [...seriesDecade(series)];

    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(values[0]).toBeGreaterThanOrEqual(1);
    expect(values.at(-1)).toBeLessThan(10);
  });

  // Published IEC 60063 values. E6/E12/E24 deviate from 10^(n/N), which is why they are
  // tabulated — these assertions are what catch a "clever" regeneration of them later.
  it('E6 matches the standard', () => {
    expect(seriesDecade('E6')).toEqual([1, 1.5, 2.2, 3.3, 4.7, 6.8]);
  });

  it('E12 matches the standard', () => {
    expect(seriesDecade('E12')).toEqual([1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]);
  });

  it('E24 matches the standard, including the values the formula would get wrong', () => {
    expect(seriesDecade('E24')).toEqual([
      1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2,
      6.8, 7.5, 8.2, 9.1,
    ]);
    // 10^(11/24) = 2.92, but the standard says 3.0.
    expect(seriesDecade('E24')).toContain(3);
  });

  it('E96 spot-checks against the published table', () => {
    const e96 = seriesDecade('E96');
    for (const value of [1, 1.02, 1.05, 1.07, 1.1, 2.05, 4.75, 5.11, 9.76]) {
      expect(e96).toContain(value);
    }
  });

  it('E48 spot-checks against the published table', () => {
    const e48 = seriesDecade('E48');
    for (const value of [1, 1.05, 1.1, 1.15, 1.21, 4.64, 9.53]) {
      expect(e48).toContain(value);
    }
  });

  it('each series is a superset of the one below it', () => {
    const pairs: readonly (readonly [ESeriesName, ESeriesName])[] = [
      ['E6', 'E12'],
      ['E12', 'E24'],
      ['E48', 'E96'],
      ['E96', 'E192'],
    ];

    for (const [coarse, fine] of pairs) {
      const fineValues = new Set(seriesDecade(fine));
      for (const value of seriesDecade(coarse)) {
        expect(fineValues, `${fine} should contain ${value} from ${coarse}`).toContain(value);
      }
    }
  });

  it('does NOT claim E24 is a subset of E48 — the two families are unrelated', () => {
    // E24 has 4.3; the E48 progression has 4.32. Treating them as one family produces
    // values that cannot be bought, so this asymmetry is deliberate.
    expect(seriesDecade('E48')).not.toContain(4.3);
  });
});

describe('seriesValuesAround', () => {
  it('spans the requested decades as real magnitudes', () => {
    const values = seriesValuesAround('E12', 1000, 1, 1);

    expect(values).toContain(100);
    expect(values).toContain(1000);
    expect(values).toContain(4700);
    expect(values).toContain(10000);
    expect(values.every((v) => v > 0)).toBe(true);
  });

  it('is sorted ascending with no duplicates', () => {
    const values = [...seriesValuesAround('E24', 1000, 2, 2)];

    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(new Set(values).size).toBe(values.length);
  });
});
