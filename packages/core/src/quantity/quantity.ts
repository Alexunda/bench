import type { Unit } from './units.js';

/**
 * The single number type in Bench.
 *
 * Architecture rule 4: a raw `number` never crosses a module boundary. Everything that has
 * a physical meaning is a Quantity, and the unit travels with the value so that neither the
 * solver nor the UI can lose track of what a number means.
 *
 * `value` is expressed in `unit`, not in SI base units. 4.7 kΩ is `{ value: 4700, unit: OHM }`.
 */
export interface Quantity {
  readonly value: number;
  readonly unit: Unit;
}

export function quantity(value: number, unit: Unit): Quantity {
  // -0 compares equal to 0 but formats as "-0", which looks like a bug in a readout.
  return { value: value === 0 ? 0 : value, unit };
}

/** Value converted to the SI base unit of its dimension, offsets applied. */
export function toBaseValue(q: Quantity): number {
  return q.value * q.unit.toBaseFactor + q.unit.toBaseOffset;
}

/** Inverse of `toBaseValue`. */
export function fromBaseValue(baseValue: number, unit: Unit): Quantity {
  return quantity((baseValue - unit.toBaseOffset) / unit.toBaseFactor, unit);
}

export function isFiniteQuantity(q: Quantity): boolean {
  return Number.isFinite(q.value);
}
