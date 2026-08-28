import { type ESeriesName, seriesValuesAround } from './series.js';

/**
 * Nearest-standard-value lookup.
 *
 * Trap 8 in the brief: a calculator that returns 173.91 Ω and stops there has done half the
 * job. Nobody can buy 173.91 Ω. This layer is what turns a computed number into a purchase.
 */

export interface StandardValueMatch {
  /** The standard value. */
  readonly value: number;
  /** Signed error of the standard value relative to the target, in percent. */
  readonly errorPercent: number;
}

export interface NearestStandardValues {
  readonly target: number;
  readonly series: ESeriesName;
  /** Largest standard value <= target. */
  readonly below: StandardValueMatch;
  /** Smallest standard value >= target. */
  readonly above: StandardValueMatch;
  /** Whichever of `below`/`above` has the smaller absolute error. */
  readonly closest: StandardValueMatch;
  /** True when the target is itself a standard value, within floating-point tolerance. */
  readonly exact: boolean;
}

const EXACTNESS_TOLERANCE = 1e-9;

/** Signed error of `actual` against `target`, in percent. */
export function errorPercent(actual: number, target: number): number {
  return ((actual - target) / target) * 100;
}

function match(value: number, target: number): StandardValueMatch {
  return { value, errorPercent: errorPercent(value, target) };
}

/** Throws on a non-finite, zero or negative target — no component has such a value. */
export function nearestStandardValues(target: number, series: ESeriesName): NearestStandardValues {
  if (!Number.isFinite(target) || target <= 0) {
    throw new RangeError(
      `No standard value exists for ${target}: a component value must be finite and positive.`,
    );
  }

  const candidates = seriesValuesAround(series, target, 1, 1);

  const exactValue = candidates.find(
    (value) => Math.abs(value - target) / target <= EXACTNESS_TOLERANCE,
  );
  if (exactValue !== undefined) {
    const hit = match(exactValue, target);
    return { target, series, below: hit, above: hit, closest: hit, exact: true };
  }

  // ±1 decade always brackets a target inside the centre decade: the smallest candidate is
  // a full decade below it and the largest nearly a decade above, so this index is total.
  const aboveIndex = candidates.findIndex((value) => value > target);

  const below = match(candidates[aboveIndex - 1]!, target);
  const above = match(candidates[aboveIndex]!, target);
  const closest = Math.abs(below.errorPercent) <= Math.abs(above.errorPercent) ? below : above;

  return { target, series, below, above, closest, exact: false };
}
