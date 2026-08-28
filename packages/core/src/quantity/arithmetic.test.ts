import { describe, expect, it } from 'vitest';

import { DIMENSIONLESS } from './dimension.js';
import { expectClose } from '../test-support/close.js';
import {
  add,
  convert,
  divide,
  multiply,
  power,
  quantitiesClose,
  scale,
  subtract,
} from './arithmetic.js';
import { DimensionError, OffsetUnitError } from './errors.js';
import { quantity } from './quantity.js';
import {
  AMPERE,
  COULOMB,
  DEGREE_CELSIUS,
  derivedUnit,
  FARAD,
  HENRY,
  HERTZ,
  KELVIN,
  OHM,
  RATIO,
  SECOND,
  type Unit,
  VOLT,
  WATT,
} from './units.js';

interface BinaryCase {
  readonly a: readonly [number, Unit];
  readonly b: readonly [number, Unit];
  readonly value: number;
  readonly unit: Unit;
  readonly why: string;
}

const DIVIDE: readonly BinaryCase[] = [
  {
    a: [5, VOLT],
    b: [2, AMPERE],
    value: 2.5,
    unit: OHM,
    why: 'R = V / I — the rule that motivates the whole scheme',
  },
  { a: [10, WATT], b: [2, AMPERE], value: 5, unit: VOLT, why: 'V = P / I' },
  { a: [10, WATT], b: [5, VOLT], value: 2, unit: AMPERE, why: 'I = P / V' },
  { a: [1, RATIO], b: [2, SECOND], value: 0.5, unit: HERTZ, why: 'f = 1 / T' },
  { a: [1, RATIO], b: [4, HERTZ], value: 0.25, unit: SECOND, why: 'T = 1 / f' },
  { a: [1e-3, HENRY], b: [100, OHM], value: 1e-5, unit: SECOND, why: 'L / R is a time constant' },
  { a: [10, VOLT], b: [5, VOLT], value: 2, unit: RATIO, why: 'like over like is dimensionless' },
  { a: [1, COULOMB], b: [2, SECOND], value: 0.5, unit: AMPERE, why: 'I = Q / t' },
];

const MULTIPLY: readonly BinaryCase[] = [
  { a: [5, VOLT], b: [2, AMPERE], value: 10, unit: WATT, why: 'P = V·I' },
  { a: [2, AMPERE], b: [3, OHM], value: 6, unit: VOLT, why: 'V = I·R' },
  { a: [1e-6, FARAD], b: [1000, OHM], value: 1e-3, unit: SECOND, why: 'RC is a time constant' },
  { a: [2, AMPERE], b: [3, SECOND], value: 6, unit: COULOMB, why: 'Q = I·t' },
  {
    a: [0.5, RATIO],
    b: [10, VOLT],
    value: 5,
    unit: VOLT,
    why: 'a dimensionless factor preserves the unit',
  },
];

describe('divide', () => {
  it.each(DIVIDE)(
    '$a.0 $a.1.symbol / $b.0 $b.1.symbol = $value $unit.symbol ($why)',
    ({ a, b, value, unit }) => {
      const result = divide(quantity(a[0], a[1]), quantity(b[0], b[1]));
      expectClose(result.value, value);
      expect(result.unit.symbol).toBe(unit.symbol);
    },
  );

  it('returns Infinity for division by zero rather than throwing, because that is an open circuit', () => {
    const result = divide(quantity(5, VOLT), quantity(0, AMPERE));
    expect(result.value).toBe(Number.POSITIVE_INFINITY);
    expect(result.unit.symbol).toBe('Ω');
  });
});

describe('multiply', () => {
  it.each(MULTIPLY)(
    '$a.0 $a.1.symbol × $b.0 $b.1.symbol = $value $unit.symbol ($why)',
    ({ a, b, value, unit }) => {
      const result = multiply(quantity(a[0], a[1]), quantity(b[0], b[1]));
      expectClose(result.value, value);
      expect(result.unit.symbol).toBe(unit.symbol);
    },
  );
});

describe('power', () => {
  it('squares a current and keeps the dimension, so I²R reaches watts', () => {
    const currentSquared = power(quantity(2, AMPERE), 2);
    const dissipation = multiply(currentSquared, quantity(3, OHM));

    expectClose(dissipation.value, 12);
    expect(dissipation.unit.symbol).toBe('W');
  });

  it('squares a voltage, so V²/R reaches watts', () => {
    const dissipation = divide(power(quantity(6, VOLT), 2), quantity(3, OHM));

    expectClose(dissipation.value, 12);
    expect(dissipation.unit.symbol).toBe('W');
  });
});

describe('add and subtract', () => {
  it('adds like dimensions', () => {
    expectClose(add(quantity(5, VOLT), quantity(3, VOLT)).value, 8);
  });

  it('subtracts like dimensions', () => {
    expectClose(subtract(quantity(5, VOLT), quantity(3, VOLT)).value, 2);
  });

  it.each([
    { a: VOLT, b: AMPERE, why: 'volts and amperes' },
    { a: VOLT, b: WATT, why: 'volts and watts' },
    { a: OHM, b: FARAD, why: 'ohms and farads' },
    { a: SECOND, b: HERTZ, why: 'seconds and hertz — reciprocals, still not addable' },
  ])('refuses to add $why', ({ a, b }) => {
    expect(() => add(quantity(1, a), quantity(1, b))).toThrow(DimensionError);
  });

  it('converts before adding when units differ within a dimension', () => {
    const total = add(quantity(300, KELVIN), quantity(0, KELVIN));
    expectClose(total.value, 300);
  });
});

describe('°C is an interval scale, not a ratio scale', () => {
  it('refuses to add two Celsius temperatures, because 20 °C + 5 °C is not 25 °C of anything', () => {
    expect(() => add(quantity(20, DEGREE_CELSIUS), quantity(5, DEGREE_CELSIUS))).toThrow(
      OffsetUnitError,
    );
  });

  it('returns a difference of two Celsius temperatures in kelvin', () => {
    const rise = subtract(quantity(85, DEGREE_CELSIUS), quantity(25, DEGREE_CELSIUS));

    expectClose(rise.value, 60);
    expect(rise.unit.symbol).toBe('K');
  });

  it('adds a kelvin rise to a Celsius ambient and stays in Celsius', () => {
    const junction = add(quantity(25, DEGREE_CELSIUS), quantity(60, KELVIN));

    expectClose(junction.value, 85);
    expect(junction.unit.symbol).toBe('°C');
  });

  it('refuses to scale a Celsius temperature, because doubling 20 °C is meaningless', () => {
    expect(() => scale(quantity(20, DEGREE_CELSIUS), 2)).toThrow(OffsetUnitError);
  });
});

describe('convert', () => {
  it('applies the Celsius offset', () => {
    expectClose(convert(quantity(25, DEGREE_CELSIUS), KELVIN).value, 298.15);
    expectClose(convert(quantity(298.15, KELVIN), DEGREE_CELSIUS).value, 25);
  });

  it('refuses to convert across dimensions', () => {
    expect(() => convert(quantity(5, VOLT), AMPERE)).toThrow(DimensionError);
  });
});

describe('scale and quantitiesClose', () => {
  it('scales by a plain factor and keeps the unit', () => {
    const doubled = scale(quantity(5, VOLT), 2);
    expectClose(doubled.value, 10);
    expect(doubled.unit.symbol).toBe('V');
  });

  it('compares within a relative tolerance', () => {
    expect(quantitiesClose(quantity(1000, OHM), quantity(1000.0000001, OHM))).toBe(true);
    expect(quantitiesClose(quantity(1000, OHM), quantity(1001, OHM))).toBe(false);
  });

  it('is false across dimensions regardless of value', () => {
    expect(quantitiesClose(quantity(5, VOLT), quantity(5, AMPERE))).toBe(false);
  });
});

describe('offset units on the right-hand side', () => {
  it('adds an absolute Celsius to a kelvin delta and stays in Celsius, whichever side it is on', () => {
    const junction = add(quantity(60, KELVIN), quantity(25, DEGREE_CELSIUS));

    expectClose(junction.value, 85);
    expect(junction.unit.symbol).toBe('°C');
  });

  it('subtracts a kelvin delta from a Celsius temperature and stays in Celsius', () => {
    const ambient = subtract(quantity(85, DEGREE_CELSIUS), quantity(60, KELVIN));

    expectClose(ambient.value, 25);
    expect(ambient.unit.symbol).toBe('°C');
  });

  it('refuses to subtract an absolute temperature from a delta, because that is not a delta', () => {
    expect(() => subtract(quantity(300, KELVIN), quantity(25, DEGREE_CELSIUS))).toThrow(
      OffsetUnitError,
    );
  });

  it.each([
    {
      operation: 'multiply',
      run: () => multiply(quantity(20, DEGREE_CELSIUS), quantity(2, RATIO)),
    },
    { operation: 'divide', run: () => divide(quantity(20, DEGREE_CELSIUS), quantity(2, RATIO)) },
    { operation: 'power', run: () => power(quantity(20, DEGREE_CELSIUS), 2) },
  ])('refuses to $operation an interval-scale quantity', ({ run }) => {
    expect(run).toThrow(OffsetUnitError);
  });

  it('refuses a fractional exponent, which would produce a dimension with no unit', () => {
    expect(() => power(quantity(4, OHM), 0.5)).toThrow(DimensionError);
  });

  it('is not close when either side is non-finite', () => {
    expect(quantitiesClose(quantity(Number.POSITIVE_INFINITY, OHM), quantity(1, OHM))).toBe(false);
    expect(quantitiesClose(quantity(Number.NaN, OHM), quantity(Number.NaN, OHM))).toBe(false);
  });

  it('is close when both sides are identically infinite', () => {
    const openCircuit = quantity(Number.POSITIVE_INFINITY, OHM);
    expect(quantitiesClose(openCircuit, openCircuit)).toBe(true);
  });

  it('produces a derived unit for an intermediate with no name, and reuses it', () => {
    const currentSquared = power(quantity(2, AMPERE), 2);
    const alsoCurrentSquared = power(quantity(3, AMPERE), 2);

    expect(currentSquared.unit.symbol).toBe('A^2');
    expect(currentSquared.unit).toBe(alsoCurrentSquared.unit);
  });

  it('names a dimensionless derived unit with an empty symbol', () => {
    expect(derivedUnit(DIMENSIONLESS).symbol).toBe('');
  });
});
