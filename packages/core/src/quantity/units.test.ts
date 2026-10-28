import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import {
  divideDimensions,
  formatDimension,
  isDimensionless,
  multiplyDimensions,
} from './dimension.js';
import { fromBaseValue, isFiniteQuantity, quantity, toBaseValue } from './quantity.js';
import {
  ALL_UNITS,
  AMPERE,
  canonicalUnitFor,
  DEGREE,
  DEGREE_CELSIUS,
  describeDimension,
  isOffsetUnit,
  KELVIN,
  OHM,
  RATIO,
  resolveUnit,
  VOLT,
  WATT,
} from './units.js';

describe('unit registry', () => {
  it('covers every unit the brief names', () => {
    const symbols = ALL_UNITS.map((u) => u.symbol);
    expect(symbols).toEqual(
      expect.arrayContaining(['V', 'A', 'Ω', 'W', 'F', 'H', 'Hz', 's', 'C', '°C']),
    );
  });

  it('has unique symbols, so parsing is never ambiguous', () => {
    const symbols = ALL_UNITS.map((u) => u.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
  });

  it('derives V/A = Ω from dimensions alone, with no pairing table', () => {
    const dimension = divideDimensions(VOLT.dimension, AMPERE.dimension);
    expect(canonicalUnitFor(dimension)?.symbol).toBe('Ω');
  });

  it('derives V·A = W from dimensions alone', () => {
    const dimension = multiplyDimensions(VOLT.dimension, AMPERE.dimension);
    expect(canonicalUnitFor(dimension)?.symbol).toBe('W');
  });

  it('returns undefined for a dimension with no name in this system', () => {
    const weird = multiplyDimensions(VOLT.dimension, WATT.dimension);
    expect(canonicalUnitFor(weird)).toBeUndefined();
  });

  it('prefers kelvin over °C for a computed temperature dimension', () => {
    expect(canonicalUnitFor(KELVIN.dimension)?.symbol).toBe('K');
  });

  it('treats a ratio as dimensionless', () => {
    expect(isDimensionless(RATIO.dimension)).toBe(true);
  });

  it('describes an unnamed dimension readably for error messages', () => {
    expect(formatDimension(VOLT.dimension)).toBe('M·L^2·T^-3·I^-1');
    expect(formatDimension(RATIO.dimension)).toBe('1');
  });

  it('marks °C as the only offset unit', () => {
    expect(isOffsetUnit(DEGREE_CELSIUS)).toBe(true);
    expect(ALL_UNITS.filter(isOffsetUnit)).toEqual([DEGREE_CELSIUS]);
  });
});

describe('angles', () => {
  /*
   * A degree is π/180 of a radian, and a radian is a plain ratio — so the arctangent a filter
   * relation computes in radians converts into degrees through the ordinary unit machinery.
   */
  it('is a dimensionless scale whose base is the radian', () => {
    expect(isDimensionless(DEGREE.dimension)).toBe(true);
    expect(toBaseValue(quantity(180, DEGREE))).toBe(Math.PI);
    expectClose(fromBaseValue(Math.PI / 4, DEGREE).value, 45, 1e-12);
  });

  it('is never what arithmetic produces, so a ratio never turns into an angle by accident', () => {
    expect(canonicalUnitFor(DEGREE.dimension)).toBe(RATIO);
    expect(isOffsetUnit(DEGREE)).toBe(false);
    expect(DEGREE.allowsSiPrefix).toBe(false);
  });
});

describe('Quantity', () => {
  it('stores the value in its own unit, not in SI base units', () => {
    expect(quantity(4700, OHM).value).toBe(4700);
  });

  it('normalises negative zero', () => {
    expect(Object.is(quantity(-0, VOLT).value, -0)).toBe(false);
  });

  it('round-trips through SI base values, offsets included', () => {
    expect(toBaseValue(quantity(25, DEGREE_CELSIUS))).toBeCloseTo(298.15, 10);
    expect(fromBaseValue(298.15, DEGREE_CELSIUS).value).toBeCloseTo(25, 10);
    expect(toBaseValue(quantity(4700, OHM))).toBe(4700);
  });
});

describe('Quantity helpers', () => {
  it('reports whether a quantity is finite, since an open circuit is not', () => {
    expect(isFiniteQuantity(quantity(4700, OHM))).toBe(true);
    expect(isFiniteQuantity(quantity(Number.POSITIVE_INFINITY, OHM))).toBe(false);
    expect(isFiniteQuantity(quantity(Number.NaN, OHM))).toBe(false);
  });

  it('resolves a named dimension to its canonical unit and an unnamed one to a derived unit', () => {
    expect(resolveUnit(VOLT.dimension)).toBe(VOLT);
    expect(resolveUnit(multiplyDimensions(AMPERE.dimension, AMPERE.dimension)).symbol).toBe('A^2');
  });

  it('describes a dimension by its unit symbol when one exists, and by exponents otherwise', () => {
    expect(describeDimension(OHM.dimension)).toBe('Ω');
    expect(describeDimension(multiplyDimensions(VOLT.dimension, WATT.dimension))).toBe(
      'M^2·L^4·T^-6·I^-1',
    );
  });
});
