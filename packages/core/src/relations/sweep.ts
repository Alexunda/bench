import { dimensionsEqual } from '../quantity/dimension.js';
import { fromBaseValue, type Quantity, toBaseValue } from '../quantity/quantity.js';
import { solve } from './solver.js';
import type { GivenValue, Relation, VariableId } from './types.js';

/**
 * The same relations, solved again and again across a range of one variable.
 *
 * This is how a curve is drawn without the curve being a second copy of a formula. A Bode plot
 * is the filter's statements at two hundred frequencies; a charging curve is the step response
 * at two hundred instants; a power-transfer curve is the load relation at two hundred loads. The
 * plot reads what the solver returns, so it cannot disagree with the readout above it.
 *
 * Each point is a full `solve()`, derivations and all. That is wasteful next to evaluating a
 * formula directly and does not matter: a curve is redrawn when an input changes, not per frame,
 * and two hundred solves of a two-relation set take a few milliseconds.
 */

export type SweepScale = 'linear' | 'log';

export interface SweepOptions {
  readonly relations: readonly Relation[];
  /** Everything held fixed. A given for the swept variable itself is replaced at each point. */
  readonly given: readonly GivenValue[];
  readonly over: VariableId;
  readonly from: Quantity;
  readonly to: Quantity;
  /** At least two: the two ends. */
  readonly points: number;
  /** Logarithmic for anything that spans decades — frequency, a load resistance. */
  readonly scale: SweepScale;
}

export interface SweepPoint {
  readonly at: Quantity;
  /** Every scalar the relations reached at this point. A missing value was not reachable. */
  readonly values: ReadonlyMap<VariableId, Quantity>;
}

export function sweep(options: SweepOptions): readonly SweepPoint[] {
  const { from, to, points } = options;
  if (!Number.isInteger(points) || points < 2) {
    throw new RangeError(`A sweep needs at least two points, got ${points}.`);
  }
  if (!dimensionsEqual(from.unit.dimension, to.unit.dimension)) {
    throw new RangeError('A sweep has to start and end in the same dimension.');
  }

  const start = toBaseValue(from);
  const end = toBaseValue(to);
  if (options.scale === 'log' && !(start > 0 && end > 0)) {
    throw new RangeError('A logarithmic sweep needs both ends above zero.');
  }

  const held = options.given.filter((one) => one.id !== options.over);
  const result: SweepPoint[] = [];

  for (let index = 0; index < points; index += 1) {
    const fraction = index / (points - 1);
    const base =
      options.scale === 'log'
        ? start * (end / start) ** fraction
        : start + (end - start) * fraction;
    const at = fromBaseValue(base, from.unit);
    const outcome = solve({
      relations: options.relations,
      given: [...held, { id: options.over, value: at }],
    });
    result.push({ at, values: outcome.values });
  }

  return result;
}
