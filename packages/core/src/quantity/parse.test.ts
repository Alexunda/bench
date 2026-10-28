import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import { type ParseErrorCode, parseQuantity } from './parse.js';
import {
  AMPERE,
  DEGREE,
  DEGREE_CELSIUS,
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

interface ValidCase {
  readonly input: string;
  readonly defaultUnit?: Unit;
  readonly value: number;
  readonly unit: Unit;
  readonly why: string;
}

const VALID: readonly ValidCase[] = [
  // --- plain numbers ------------------------------------------------------------------
  { input: '5', defaultUnit: VOLT, value: 5, unit: VOLT, why: 'bare number takes the field unit' },
  { input: '100', defaultUnit: OHM, value: 100, unit: OHM, why: 'bare number, ohms' },
  { input: '0.001', defaultUnit: AMPERE, value: 0.001, unit: AMPERE, why: 'decimal point' },
  { input: '.5', defaultUnit: VOLT, value: 0.5, unit: VOLT, why: 'leading decimal point' },
  { input: '5.', defaultUnit: VOLT, value: 5, unit: VOLT, why: 'trailing decimal point' },
  { input: '0.5', value: 0.5, unit: RATIO, why: 'unit-less input with no default is a ratio' },

  // --- zero and sign ------------------------------------------------------------------
  { input: '0', defaultUnit: VOLT, value: 0, unit: VOLT, why: 'zero' },
  { input: '0.0', defaultUnit: VOLT, value: 0, unit: VOLT, why: 'zero with decimals' },
  { input: '-0', defaultUnit: VOLT, value: 0, unit: VOLT, why: 'negative zero normalises to 0' },
  { input: '-5V', value: -5, unit: VOLT, why: 'negative value' },
  { input: '+5V', value: 5, unit: VOLT, why: 'explicit plus' },
  { input: '−5V', value: -5, unit: VOLT, why: 'U+2212 minus sign, from copy-paste' },
  { input: '-4k7', defaultUnit: OHM, value: -4700, unit: OHM, why: 'negative R-notation' },

  // --- exponent notation --------------------------------------------------------------
  { input: '1e-3', defaultUnit: AMPERE, value: 0.001, unit: AMPERE, why: 'exponent notation' },
  { input: '1E-3', defaultUnit: AMPERE, value: 0.001, unit: AMPERE, why: 'capital E exponent' },
  { input: '1e3', defaultUnit: HERTZ, value: 1000, unit: HERTZ, why: 'positive exponent' },
  { input: '1e+3', defaultUnit: HERTZ, value: 1000, unit: HERTZ, why: 'explicit exponent sign' },
  {
    input: '1,5e3',
    defaultUnit: HERTZ,
    value: 1500,
    unit: HERTZ,
    why: 'comma decimal with exponent',
  },

  // --- Danish comma decimals ----------------------------------------------------------
  {
    input: '3,3k',
    defaultUnit: OHM,
    value: 3300,
    unit: OHM,
    why: 'comma decimal, Danish keyboard',
  },
  { input: '0,001', defaultUnit: AMPERE, value: 0.001, unit: AMPERE, why: 'comma decimal, bare' },
  { input: '2,2 uF', value: 2.2e-6, unit: FARAD, why: 'comma decimal with prefix and unit' },

  // --- infix (RKM) notation -----------------------------------------------------------
  { input: '4k7', defaultUnit: OHM, value: 4700, unit: OHM, why: 'the canonical case' },
  {
    input: '4K7',
    defaultUnit: OHM,
    value: 4700,
    unit: OHM,
    why: 'uppercase K is kilo in infix form only',
  },
  { input: '2u2', defaultUnit: FARAD, value: 2.2e-6, unit: FARAD, why: 'ASCII u for micro' },
  { input: '2µ2', defaultUnit: FARAD, value: 2.2e-6, unit: FARAD, why: 'U+00B5 micro sign' },
  { input: '2μ2', defaultUnit: FARAD, value: 2.2e-6, unit: FARAD, why: 'U+03BC Greek mu' },
  { input: '1M5', defaultUnit: OHM, value: 1.5e6, unit: OHM, why: 'M is mega' },
  {
    input: '1m5',
    defaultUnit: SECOND,
    value: 1.5e-3,
    unit: SECOND,
    why: 'm is milli — case is a 10^9 difference',
  },
  { input: '4n7', defaultUnit: FARAD, value: 4.7e-9, unit: FARAD, why: 'nano infix' },
  { input: '1R2', value: 1.2, unit: OHM, why: 'R is the decimal point and implies ohms' },
  { input: '4R7', value: 4.7, unit: OHM, why: 'R-notation' },
  { input: '47R', value: 47, unit: OHM, why: 'trailing R means whole ohms' },
  { input: 'R47', value: 0.47, unit: OHM, why: 'leading R means sub-ohm, common on datasheets' },
  { input: '0R22', value: 0.22, unit: OHM, why: 'shunt resistor notation' },

  // --- trailing prefix, no unit -------------------------------------------------------
  { input: '3.3k', defaultUnit: OHM, value: 3300, unit: OHM, why: 'trailing prefix' },
  { input: '220n', defaultUnit: FARAD, value: 220e-9, unit: FARAD, why: 'trailing prefix, nano' },
  { input: '1k', defaultUnit: OHM, value: 1000, unit: OHM, why: 'bare prefix' },
  { input: '10M', defaultUnit: OHM, value: 10e6, unit: OHM, why: 'bare mega' },

  // --- explicit units -----------------------------------------------------------------
  { input: '5V', value: 5, unit: VOLT, why: 'unit with no space' },
  { input: '5 V', value: 5, unit: VOLT, why: 'unit with space' },
  { input: '5 V', value: 5, unit: VOLT, why: 'non-breaking space, from copy-paste' },
  {
    input: '  1k  ',
    defaultUnit: OHM,
    value: 1000,
    unit: OHM,
    why: 'thin space and padding trimmed',
  },
  { input: '10 mA', value: 0.01, unit: AMPERE, why: 'prefix plus unit, spaced' },
  { input: '10mA', value: 0.01, unit: AMPERE, why: 'prefix plus unit, unspaced' },
  { input: '1kΩ', value: 1000, unit: OHM, why: 'ohm sign U+03A9' },
  { input: '1kΩ', value: 1000, unit: OHM, why: 'ohm sign U+2126, the legacy codepoint' },
  { input: '1 kohm', value: 1000, unit: OHM, why: 'spelled-out ohm' },
  { input: '1kR', value: 1000, unit: OHM, why: 'R as an ohm suffix' },
  { input: '1MHz', value: 1e6, unit: HERTZ, why: 'MHz must not parse H as henry' },
  { input: '1mHz', value: 1e-3, unit: HERTZ, why: 'millihertz — case again' },
  { input: '1mH', value: 1e-3, unit: HENRY, why: 'millihenry' },
  { input: '1uH', value: 1e-6, unit: HENRY, why: 'microhenry' },
  { input: '1nF', value: 1e-9, unit: FARAD, why: 'nanofarad' },
  { input: '1pF', value: 1e-12, unit: FARAD, why: 'picofarad' },
  { input: '1GHz', value: 1e9, unit: HERTZ, why: 'gigahertz' },
  { input: '1kW', value: 1000, unit: WATT, why: 'kilowatt' },
  { input: '1 W', value: 1, unit: WATT, why: 'watt' },
  { input: '50 %', value: 0.5, unit: RATIO, why: 'percent is a dimensionless ratio' },
  { input: '50%', value: 0.5, unit: RATIO, why: 'percent, unspaced' },

  // --- temperature --------------------------------------------------------------------
  { input: '25 °C', value: 25, unit: DEGREE_CELSIUS, why: 'degrees Celsius' },
  { input: '25°C', value: 25, unit: DEGREE_CELSIUS, why: 'Celsius, unspaced' },
  { input: '25 degC', value: 25, unit: DEGREE_CELSIUS, why: 'ASCII Celsius' },
  { input: '298.15 K', value: 298.15, unit: KELVIN, why: 'kelvin' },

  // --- angle --------------------------------------------------------------------------
  { input: '-45°', value: -45, unit: DEGREE, why: 'a phase angle' },
  { input: '90 °', value: 90, unit: DEGREE, why: 'a phase angle, spaced' },
  { input: '30 deg', value: 30, unit: DEGREE, why: 'ASCII degrees' },

  // --- extremes -----------------------------------------------------------------------
  { input: '1e24', defaultUnit: OHM, value: 1e24, unit: OHM, why: 'very large magnitude' },
  { input: '1e-24', defaultUnit: FARAD, value: 1e-24, unit: FARAD, why: 'very small magnitude' },
  { input: '1YΩ', value: 1e24, unit: OHM, why: 'largest prefix the formatter emits' },
  { input: '1yF', value: 1e-24, unit: FARAD, why: 'smallest prefix the formatter emits' },
  {
    input: '123456789',
    defaultUnit: OHM,
    value: 123456789,
    unit: OHM,
    why: 'no precision loss on integers',
  },
];

interface InvalidCase {
  readonly input: string;
  readonly code: ParseErrorCode;
  readonly why: string;
}

const INVALID: readonly InvalidCase[] = [
  { input: '', code: 'empty', why: 'empty string' },
  { input: '   ', code: 'empty', why: 'whitespace only' },
  { input: 'abc', code: 'unparseable', why: 'letters only' },
  { input: 'k', code: 'unparseable', why: 'prefix with no digits' },
  { input: 'V', code: 'unparseable', why: 'unit with no digits' },
  { input: '1.2.3', code: 'multiple-decimal-separators', why: 'two decimal points' },
  { input: '1,2,3', code: 'multiple-decimal-separators', why: 'two commas' },
  {
    input: '1.2,3',
    code: 'multiple-decimal-separators',
    why: 'mixed separators — 1.000,5 is ambiguous, so rejected',
  },
  { input: '1k2k', code: 'unparseable', why: 'two prefixes' },
  { input: '1R2R', code: 'unparseable', why: 'two R separators' },
  { input: '4k7k', code: 'unparseable', why: 'infix plus trailing prefix' },
  { input: '1 XYZ', code: 'unknown-unit', why: 'unknown unit' },
  { input: '1 Zorkmid', code: 'unknown-unit', why: 'unknown spelled-out unit' },
  { input: '5 V A', code: 'unparseable', why: 'two units' },
  { input: '--5', code: 'unparseable', why: 'double sign' },
  { input: '5-', code: 'unparseable', why: 'trailing sign' },
  { input: 'NaN', code: 'unparseable', why: 'the literal string NaN' },
  { input: 'Infinity', code: 'unparseable', why: 'the literal string Infinity' },
  { input: '1e', code: 'unparseable', why: 'exponent marker with no exponent' },
  { input: '1e+', code: 'unparseable', why: 'exponent sign with no digits' },
  { input: '1e999', code: 'not-finite', why: 'overflows to Infinity' },
  {
    input: '1/2',
    code: 'unparseable',
    why: 'no expression support — this is a parser, not a calculator',
  },
];

describe('parseQuantity — accepted input', () => {
  it.each(VALID)('$input → $value $unit.symbol ($why)', ({ input, defaultUnit, value, unit }) => {
    const result = parseQuantity(input, defaultUnit ? { defaultUnit } : {});

    expect(result.ok, `expected ${input} to parse`).toBe(true);
    if (!result.ok) return;

    expectClose(result.quantity.value, value);
    expect(result.quantity.unit.symbol).toBe(unit.symbol);
  });

  it('normalises negative zero so a readout never shows "-0"', () => {
    const result = parseQuantity('-0', { defaultUnit: VOLT });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.is(result.quantity.value, -0)).toBe(false);
  });
});

describe('parseQuantity — rejected input', () => {
  it.each(INVALID)('$input → $code ($why)', ({ input, code }) => {
    const result = parseQuantity(input);

    expect(result.ok, `expected ${JSON.stringify(input)} to be rejected`).toBe(false);
    if (result.ok) return;

    expect(result.error.code).toBe(code);
    expect(result.error.input).toBe(input);
    expect(result.error.messageKey).toMatch(/^parse\./);
  });
});

describe('parseQuantity — expectedUnit guard', () => {
  it('rejects a value whose dimension does not match the field', () => {
    const result = parseQuantity('5 A', { expectedUnit: VOLT });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('unit-mismatch');
  });

  it('accepts a matching dimension in a different unit of that dimension', () => {
    const result = parseQuantity('300 K', { expectedUnit: DEGREE_CELSIUS });
    expect(result.ok).toBe(true);
  });
});

describe('parseQuantity — remaining edges', () => {
  it('rejects a bare percent sign', () => {
    const result = parseQuantity('%');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('unparseable');
  });

  it('keeps the percent unit dimensionless even when the field expects ohms', () => {
    const result = parseQuantity('50%', { defaultUnit: OHM });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expectClose(result.quantity.value, 0.5);
    expect(result.quantity.unit.symbol).toBe('');
  });

  it('rejects an infix form whose whole part is missing', () => {
    expect(parseQuantity('k7', { defaultUnit: OHM }).ok).toBe(false);
  });
});
