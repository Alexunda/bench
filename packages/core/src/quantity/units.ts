import { DIMENSIONLESS, type Dimension, dimensionKey, formatDimension } from './dimension.js';

/**
 * A unit is a named scale on a dimension.
 *
 * SI prefixes are deliberately NOT part of a unit. `4k7` parses to `{ value: 4700,
 * unit: OHM }`, never to a "kilohm" unit. The prefix is a presentation concern that the
 * formatter re-derives, which keeps this table small and keeps arithmetic from having to
 * reconcile scales.
 *
 * `toBaseOffset` exists solely for °C. It is the one unit here that is an interval scale
 * rather than a ratio scale, and that difference has real consequences — see arithmetic.ts.
 */
export interface Unit {
  /** Locale key for the unit's spelled-out name. The symbol itself is never translated. */
  readonly id: string;
  /** Display symbol, e.g. `Ω`. Empty string for dimensionless. */
  readonly symbol: string;
  readonly dimension: Dimension;
  /** Multiply a value in this unit by this to reach the SI base unit of its dimension. */
  readonly toBaseFactor: number;
  /** Added after scaling. Non-zero only for °C. */
  readonly toBaseOffset: number;
  /** False for °C and for dimensionless ratios, where `m°C` or `k` would be nonsense. */
  readonly allowsSiPrefix: boolean;
}

function defineUnit(
  id: string,
  symbol: string,
  dimension: Dimension,
  options: { toBaseFactor?: number; toBaseOffset?: number; allowsSiPrefix?: boolean } = {},
): Unit {
  return {
    id,
    symbol,
    dimension,
    toBaseFactor: options.toBaseFactor ?? 1,
    toBaseOffset: options.toBaseOffset ?? 0,
    allowsSiPrefix: options.allowsSiPrefix ?? true,
  };
}

//  dimension order: [mass, length, time, current, temperature]

export const RATIO = defineUnit('ratio', '', DIMENSIONLESS, { allowsSiPrefix: false });
export const VOLT = defineUnit('volt', 'V', [1, 2, -3, -1, 0]);
export const AMPERE = defineUnit('ampere', 'A', [0, 0, 0, 1, 0]);
export const OHM = defineUnit('ohm', 'Ω', [1, 2, -3, -2, 0]);
export const WATT = defineUnit('watt', 'W', [1, 2, -3, 0, 0]);
export const FARAD = defineUnit('farad', 'F', [-1, -2, 4, 2, 0]);
export const HENRY = defineUnit('henry', 'H', [1, 2, -2, -2, 0]);
export const HERTZ = defineUnit('hertz', 'Hz', [0, 0, -1, 0, 0]);
export const SECOND = defineUnit('second', 's', [0, 0, 1, 0, 0]);
export const COULOMB = defineUnit('coulomb', 'C', [0, 0, 1, 1, 0]);
export const KELVIN = defineUnit('kelvin', 'K', [0, 0, 0, 0, 1]);
export const JOULE = defineUnit('joule', 'J', [1, 2, -2, 0, 0]);
export const METRE = defineUnit('metre', 'm', [0, 1, 0, 0, 0]);
export const SQUARE_METRE = defineUnit('squareMetre', 'm²', [0, 2, 0, 0, 0]);
export const OHM_METRE = defineUnit('ohmMetre', 'Ω·m', [1, 3, -3, -2, 0]);
export const DEGREE_CELSIUS = defineUnit('degreeCelsius', '°C', [0, 0, 0, 0, 1], {
  toBaseOffset: 273.15,
  allowsSiPrefix: false,
});
/**
 * Practical non-SI units. All share a dimension with a canonical unit, which stays canonical,
 * so arithmetic never produces one by accident — a variable opts in by declaring it.
 *
 * A battery is sold in mAh or Wh and its runtime is read in hours, so those are the units the
 * fields have to accept even though charge is coulombs and energy is joules underneath.
 */
export const HOUR = defineUnit('hour', 'h', [0, 0, 1, 0, 0], {
  toBaseFactor: 3600,
  allowsSiPrefix: false,
});
export const AMPERE_HOUR = defineUnit('ampereHour', 'Ah', [0, 0, 1, 1, 0], { toBaseFactor: 3600 });
export const WATT_HOUR = defineUnit('wattHour', 'Wh', [1, 2, -2, 0, 0], { toBaseFactor: 3600 });
/** European datasheets and DTU labs size conductors in mm², so it is the primary unit. */
export const SQUARE_MILLIMETRE = defineUnit('squareMillimetre', 'mm²', [0, 2, 0, 0, 0], {
  toBaseFactor: 1e-6,
  allowsSiPrefix: false,
});

/**
 * Percent. Shares its dimension with `RATIO`, which stays canonical, so arithmetic never
 * produces a percent by accident — a variable opts into it by declaring it as its unit.
 */
export const PERCENT = defineUnit('percent', '%', DIMENSIONLESS, {
  toBaseFactor: 0.01,
  allowsSiPrefix: false,
});

/**
 * Degrees of angle, for a phase. An angle is a ratio of two lengths, so it is dimensionless and
 * its SI base is the radian: a degree is π/180 of one. Not canonical, for the same reason as
 * percent — arithmetic produces a plain ratio, which is radians, and a variable that means an
 * angle opts into degrees by declaring them (ADR 0021).
 */
export const DEGREE = defineUnit('degree', '°', DIMENSIONLESS, {
  toBaseFactor: Math.PI / 180,
  allowsSiPrefix: false,
});

/**
 * A count: of gate inputs one output can drive, of flip-flops in a counter. Dimensionless like
 * `RATIO`, which stays canonical, so arithmetic never produces a count by accident — a variable
 * that means "how many" opts in by declaring it (ADR 0022).
 *
 * It differs from a ratio in one thing only, which is how it is printed: whole and exact. A
 * fan-out of 4000 is `4000`, never `4.00 k`, and a counter has four stages, not `4.00`. The
 * formatter recognises it by id. The symbol is empty, the same as `RATIO`'s, so it is not in
 * `ALL_UNITS`, whose symbols must be unique for parsing: a field reaches it as its default unit,
 * the only way a bare number could ever mean one.
 */
export const COUNT = defineUnit('count', '', DIMENSIONLESS, { allowsSiPrefix: false });

/**
 * Thermal resistance, as printed on every package datasheet. Not canonical: arithmetic
 * never produces it, because K/W shares its dimension with nothing else worth naming.
 */
export const KELVIN_PER_WATT = defineUnit('kelvinPerWatt', 'K/W', [-1, -2, 3, 0, 1], {
  allowsSiPrefix: false,
});

/**
 * Units that arithmetic may produce. Order matters: the first unit registered for a
 * dimension is the canonical result of a computation with that dimension. Hertz is
 * registered before nothing else shares T^-1, and Kelvin before °C so that a temperature
 * difference comes back as K rather than as a nonsensical absolute °C.
 */
export const CANONICAL_UNITS: readonly Unit[] = [
  RATIO,
  VOLT,
  AMPERE,
  OHM,
  WATT,
  FARAD,
  HENRY,
  HERTZ,
  SECOND,
  COULOMB,
  KELVIN,
  JOULE,
  METRE,
  SQUARE_METRE,
  OHM_METRE,
];

const CANONICAL_BY_DIMENSION = new Map<string, Unit>();
for (const unit of CANONICAL_UNITS) {
  const key = dimensionKey(unit.dimension);
  if (!CANONICAL_BY_DIMENSION.has(key)) {
    CANONICAL_BY_DIMENSION.set(key, unit);
  }
}

/** Every unit the parser will accept, including ones arithmetic never produces. */
export const ALL_UNITS: readonly Unit[] = [
  ...CANONICAL_UNITS,
  DEGREE_CELSIUS,
  KELVIN_PER_WATT,
  PERCENT,
  DEGREE,
  HOUR,
  AMPERE_HOUR,
  WATT_HOUR,
  SQUARE_MILLIMETRE,
];

/**
 * The named unit for a dimension, or `undefined` if the combination has no name in this
 * system (e.g. V·s²). Callers decide whether that is an error.
 */
export function canonicalUnitFor(dimension: Dimension): Unit | undefined {
  return CANONICAL_BY_DIMENSION.get(dimensionKey(dimension));
}

export function describeDimension(dimension: Dimension): string {
  return canonicalUnitFor(dimension)?.symbol || formatDimension(dimension);
}

/** True for units whose zero is not a true zero, i.e. °C. */
export function isOffsetUnit(unit: Unit): boolean {
  return unit.toBaseOffset !== 0;
}

const BASE_UNIT_SYMBOLS = ['kg', 'm', 's', 'A', 'K'] as const;

const DERIVED_UNITS = new Map<string, Unit>();

/**
 * A synthesised unit for a dimension with no name in this system, such as A² or V².
 *
 * These arise as intermediates — `power(I, 2)` before it is multiplied by R — and must not
 * be an error, or `I²R` could not be expressed. They are never shown to a user, so the
 * symbol is composed from SI base units rather than being made pretty.
 */
export function derivedUnit(dimension: Dimension): Unit {
  const key = dimensionKey(dimension);
  const existing = DERIVED_UNITS.get(key);
  if (existing) return existing;

  const parts = dimension
    .map((exponent, index) => {
      if (exponent === 0) return null;
      const symbol = BASE_UNIT_SYMBOLS[index];
      return exponent === 1 ? symbol : `${symbol}^${exponent}`;
    })
    .filter((part): part is string => part !== null);

  const unit: Unit = {
    id: 'derived',
    symbol: parts.length === 0 ? '' : parts.join('·'),
    dimension,
    toBaseFactor: 1,
    toBaseOffset: 0,
    allowsSiPrefix: false,
  };

  DERIVED_UNITS.set(key, unit);
  return unit;
}

/** The named unit for a dimension, falling back to a synthesised one. Never fails. */
export function resolveUnit(dimension: Dimension): Unit {
  return canonicalUnitFor(dimension) ?? derivedUnit(dimension);
}
