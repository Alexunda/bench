import { errorPercent } from '../quantity/arithmetic.js';
import { nearestStandardValues } from './lookup.js';
import { type ESeriesName, seriesValuesAround } from './series.js';

/**
 * Two-resistor combinations, for when a single standard value is not close enough.
 *
 * The brief asks for this to appear automatically once the single-value error exceeds a
 * threshold, which is the difference between a calculator that tells you the answer and one
 * that tells you what to put in the circuit.
 */

export type CombinationMode = 'series' | 'parallel';

export interface ResistorCombination {
  readonly mode: CombinationMode;
  readonly first: number;
  readonly second: number;
  /** Resulting resistance: `first + second`, or the parallel combination. */
  readonly value: number;
  readonly errorPercent: number;
}

export interface CombinationSearchOptions {
  /** Which topologies to consider. Default both. */
  readonly modes?: readonly CombinationMode[];
  /** Decades either side of the target to draw candidates from. Default 2. */
  readonly decades?: number;
}

/** Parallel combination of two resistances. */
export function parallelResistance(first: number, second: number): number {
  if (first === 0 || second === 0) return 0;
  return (first * second) / (first + second);
}

const DEFAULT_MODES: readonly CombinationMode[] = ['series', 'parallel'];

/**
 * Best two-resistor combination for a target, or `undefined` when the series has no
 * candidates in range. Ties are broken toward the smaller spread between the two values,
 * because widely mismatched pairs are more sensitive to tolerance.
 */
export function findBestCombination(
  target: number,
  series: ESeriesName,
  options: CombinationSearchOptions = {},
): ResistorCombination | undefined {
  if (!Number.isFinite(target) || target <= 0) {
    throw new RangeError(
      `No combination exists for ${target}: a component value must be finite and positive.`,
    );
  }

  const modes = options.modes ?? DEFAULT_MODES;
  const decades = options.decades ?? 2;
  const candidates = seriesValuesAround(series, target, decades, decades);

  let best: ResistorCombination | undefined;
  let bestError = Number.POSITIVE_INFINITY;
  let bestSpread = Number.POSITIVE_INFINITY;

  for (let i = 0; i < candidates.length; i += 1) {
    const first = candidates[i]!;

    for (let j = i; j < candidates.length; j += 1) {
      const second = candidates[j]!;
      const spread = second / first;

      for (const mode of modes) {
        const value = mode === 'series' ? first + second : parallelResistance(first, second);
        const error = Math.abs(errorPercent(value, target));

        // A strict improvement in error always wins; an equal one is settled by balance.
        const improves = error < bestError - 1e-12;
        const ties = Math.abs(error - bestError) <= 1e-12 && spread < bestSpread;
        if (!improves && !ties) continue;

        bestError = error;
        bestSpread = spread;
        best = { mode, first, second, value, errorPercent: errorPercent(value, target) };
      }
    }
  }

  return best;
}

/**
 * The whole recommendation for a computed component value: the nearest single standard
 * value, and a two-resistor combination when the single value misses by more than
 * `maxSingleErrorPercent` (default 1%).
 */
export interface StandardValueSuggestion {
  readonly single: { readonly value: number; readonly errorPercent: number };
  readonly combination?: ResistorCombination;
}

export function suggestStandardValue(
  target: number,
  series: ESeriesName,
  maxSingleErrorPercent = 1,
): StandardValueSuggestion {
  const { closest } = nearestStandardValues(target, series);
  const single = { value: closest.value, errorPercent: closest.errorPercent };

  if (Math.abs(single.errorPercent) <= maxSingleErrorPercent) return { single };

  const combination = findBestCombination(target, series);

  // Only worth showing if it actually beats the single value.
  if (!combination || Math.abs(combination.errorPercent) >= Math.abs(single.errorPercent)) {
    return { single };
  }

  return { single, combination };
}
