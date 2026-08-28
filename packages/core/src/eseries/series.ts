/**
 * IEC 60063 preferred number series.
 *
 * E6, E12 and E24 are tabulated rather than computed, because the published values deviate
 * from the ideal 10^(n/N) progression — E24 contains 27, 30, 33, 36 and 39 where the formula
 * would give 26.1, 29.2, 32.7, 36.6 and 41.0. Computing them would produce a table that
 * looks right and quietly does not match anything you can buy.
 *
 * E48, E96 and E192 do follow the formula, rounded to three significant figures, and are
 * generated. Their published values are spot-checked in the tests against the standard.
 */

export type ESeriesName = 'E6' | 'E12' | 'E24' | 'E48' | 'E96' | 'E192';

export const E_SERIES_NAMES: readonly ESeriesName[] = ['E6', 'E12', 'E24', 'E48', 'E96', 'E192'];

const E6 = [1, 1.5, 2.2, 3.3, 4.7, 6.8] as const;

const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2] as const;

const E24 = [
  1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8,
  7.5, 8.2, 9.1,
] as const;

/** 10^(n/count), to three significant figures — the definition of E48 and finer. */
function generateSeries(count: number): readonly number[] {
  return Array.from({ length: count }, (_, n) => Number((10 ** (n / count)).toPrecision(3)));
}

const TABLES: Record<ESeriesName, readonly number[]> = {
  E6,
  E12,
  E24,
  E48: generateSeries(48),
  E96: generateSeries(96),
  E192: generateSeries(192),
};

/** One decade of the series, normalised to the interval [1, 10). */
export function seriesDecade(series: ESeriesName): readonly number[] {
  return TABLES[series];
}

/**
 * Every value of the series across the given decade range, as real magnitudes.
 * `decadesBelow`/`decadesAbove` are relative to the decade containing `around`.
 */
export function seriesValuesAround(
  series: ESeriesName,
  around: number,
  decadesBelow: number,
  decadesAbove: number,
): readonly number[] {
  const decade = seriesDecade(series);
  const centre = Math.floor(Math.log10(Math.abs(around)));
  const values: number[] = [];

  for (let power = centre - decadesBelow; power <= centre + decadesAbove; power += 1) {
    for (const normalised of decade) {
      // 4.7 * 1000 is 4700.000000000001 in binary floating point, and a value that cannot
      // be compared for equality is useless as a component value.
      values.push(Number((normalised * 10 ** power).toPrecision(12)));
    }
  }

  return values.sort((a, b) => a - b);
}
