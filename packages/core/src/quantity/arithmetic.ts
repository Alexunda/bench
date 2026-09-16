import {
  type Dimension,
  dimensionsEqual,
  divideDimensions,
  multiplyDimensions,
} from './dimension.js';
import { DimensionError, OffsetUnitError } from './errors.js';
import { fromBaseValue, type Quantity, quantity } from './quantity.js';
import { describeDimension, isOffsetUnit, resolveUnit, type Unit } from './units.js';

/**
 * Dimension-checked arithmetic. See errors.ts for why these throw rather than return a result.
 *
 * A result whose dimension has no name — A², V² — is not an error: it comes back as a
 * derived unit, because `I²R` has to pass through A² to reach watts.
 *
 * The °C rule, which is the subtle one: °C is an interval scale, so `20 °C + 5 °C` is not
 * 25 °C of anything — it is meaningless, and it throws. A *difference* of two temperatures
 * is a genuine physical quantity, so `subtract` returns kelvin. This matters as early as
 * Phase 4, where resistor temperature rise is a delta added to an ambient.
 */

function rejectOffsetUnit(q: Quantity, operation: string): void {
  if (isOffsetUnit(q.unit)) {
    throw new OffsetUnitError(
      `Cannot ${operation} a quantity in ${q.unit.symbol}: it is an interval scale, so its zero is not a true zero. Convert to K first.`,
    );
  }
}

/** Value in the SI base unit of its dimension. Offsets are handled by the callers that allow them. */
function scaledValue(q: Quantity): number {
  return q.value * q.unit.toBaseFactor;
}

function inUnit(baseValue: number, unit: Unit): Quantity {
  return quantity(baseValue / unit.toBaseFactor, unit);
}

/** Multiplies values and dimensions. `A × Ω` yields `V`. */
export function multiply(a: Quantity, b: Quantity): Quantity {
  rejectOffsetUnit(a, 'multiply');
  rejectOffsetUnit(b, 'multiply');

  const dimension = multiplyDimensions(a.unit.dimension, b.unit.dimension);
  return inUnit(scaledValue(a) * scaledValue(b), resolveUnit(dimension));
}

/**
 * Divides values and dimensions. `V / A` yields `Ω`.
 * Division by zero yields a non-finite quantity rather than throwing: `R = V / 0 A` is a
 * legitimate open circuit, and flagging it is the validation layer's job in Phase 2.
 */
export function divide(a: Quantity, b: Quantity): Quantity {
  rejectOffsetUnit(a, 'divide');
  rejectOffsetUnit(b, 'divide');

  const dimension = divideDimensions(a.unit.dimension, b.unit.dimension);
  return inUnit(scaledValue(a) / scaledValue(b), resolveUnit(dimension));
}

function requireSameDimension(a: Quantity, b: Quantity, operation: string): void {
  if (!dimensionsEqual(a.unit.dimension, b.unit.dimension)) {
    throw new DimensionError(
      `Cannot ${operation} ${describeDimension(a.unit.dimension)} and ${describeDimension(b.unit.dimension)}: different dimensions.`,
    );
  }
}

/** Value in SI base units, offset included. Only meaningful for absolute quantities. */
function absoluteBaseValue(q: Quantity): number {
  return q.value * q.unit.toBaseFactor + q.unit.toBaseOffset;
}

/**
 * Adds two quantities of the same dimension.
 *
 * Adding two offset-unit quantities is refused. Adding a delta to an absolute temperature
 * is allowed and stays in the absolute unit, which is what `ambient + rise` needs.
 */
export function add(a: Quantity, b: Quantity): Quantity {
  requireSameDimension(a, b, 'add');

  if (isOffsetUnit(a.unit) && isOffsetUnit(b.unit)) {
    throw new OffsetUnitError(
      `Cannot add ${a.unit.symbol} to ${b.unit.symbol}: adding two absolute temperatures is meaningless. Subtract them for a difference, or add a difference in K.`,
    );
  }

  // Exactly one side may carry an offset; the result stays on that scale.
  if (isOffsetUnit(a.unit)) return quantity(a.value + scaledValue(b) / a.unit.toBaseFactor, a.unit);
  if (isOffsetUnit(b.unit)) return quantity(b.value + scaledValue(a) / b.unit.toBaseFactor, b.unit);

  return inUnit(scaledValue(a) + scaledValue(b), a.unit);
}

/** Subtracts. A difference of two °C values is returned in kelvin, because it is a delta. */
export function subtract(a: Quantity, b: Quantity): Quantity {
  requireSameDimension(a, b, 'subtract');

  if (isOffsetUnit(a.unit) && isOffsetUnit(b.unit)) {
    // The offsets cancel, and what remains is a genuine difference — in base units.
    return inUnit(absoluteBaseValue(a) - absoluteBaseValue(b), resolveUnit(a.unit.dimension));
  }

  if (isOffsetUnit(a.unit)) return quantity(a.value - scaledValue(b) / a.unit.toBaseFactor, a.unit);
  if (isOffsetUnit(b.unit)) {
    throw new OffsetUnitError(
      `Cannot subtract ${b.unit.symbol} from ${a.unit.symbol}: an absolute temperature is not a difference.`,
    );
  }

  return inUnit(scaledValue(a) - scaledValue(b), a.unit);
}

/** Multiplies by a dimensionless scalar, preserving the unit. */
export function scale(a: Quantity, factor: number): Quantity {
  rejectOffsetUnit(a, 'scale');
  return quantity(a.value * factor, a.unit);
}

/** Raises to an integer power, scaling the dimension with it. `power(I, 2)` gives A². */
export function power(a: Quantity, exponent: number): Quantity {
  rejectOffsetUnit(a, 'raise to a power');

  const dimension = a.unit.dimension.map((e) => e * exponent) as unknown as Dimension;

  // A fractional exponent is fine when it lands back on whole dimensions — sqrt(P/R) is a
  // current, because W/Ω is A². It is only meaningless when it does not, as for sqrt(Ω).
  if (!dimension.every(Number.isInteger)) {
    throw new DimensionError(
      `Cannot raise ${a.unit.symbol} to the power ${exponent}: the result would have fractional dimensions, which name no unit.`,
    );
  }

  return inUnit(scaledValue(a) ** exponent, resolveUnit(dimension));
}

/** Converts between two units of the same dimension. Throws if the dimensions differ. */
export function convert(a: Quantity, target: Unit): Quantity {
  requireSameDimension(a, { value: 0, unit: target }, 'convert');
  return fromBaseValue(absoluteBaseValue(a), target);
}

/**
 * How far `actual` is from `target`, in percent, signed.
 *
 * Plain numbers, because its callers work in raw magnitudes: a standard value against a
 * computed one, a gauge's area against a requested one, a typed value against a derived one.
 */
export function errorPercent(actual: number, target: number): number {
  return ((actual - target) / target) * 100;
}

/** Comparison within a relative tolerance. False across dimensions rather than throwing. */
export function quantitiesClose(a: Quantity, b: Quantity, relativeTolerance = 1e-9): boolean {
  if (!dimensionsEqual(a.unit.dimension, b.unit.dimension)) return false;

  const left = absoluteBaseValue(a);
  const right = absoluteBaseValue(b);

  if (left === right) return true;
  if (!Number.isFinite(left) || !Number.isFinite(right)) return false;

  const scaleOf = Math.max(Math.abs(left), Math.abs(right));
  return Math.abs(left - right) / scaleOf <= relativeTolerance;
}
