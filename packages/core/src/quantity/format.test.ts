import { describe, expect, it } from 'vitest';

import { formatQuantity, formatQuantityText } from './format.js';
import { parseQuantity } from './parse.js';
import { quantity } from './quantity.js';
import {
  AMPERE,
  COUNT,
  DEGREE_CELSIUS,
  FARAD,
  HERTZ,
  OHM,
  RATIO,
  type Unit,
  VOLT,
} from './units.js';

interface FormatCase {
  readonly value: number;
  readonly unit: Unit;
  readonly sigFigs?: number;
  readonly text: string;
  readonly why: string;
}

const CASES: readonly FormatCase[] = [
  // --- the ordinary middle -------------------------------------------------------------
  { value: 4700, unit: OHM, text: '4.70 kΩ', why: 'the canonical readout' },
  {
    value: 4700,
    unit: OHM,
    sigFigs: 4,
    text: '4.700 kΩ',
    why: 'significant figures are configurable',
  },
  { value: 4700, unit: OHM, sigFigs: 2, text: '4.7 kΩ', why: 'two significant figures' },
  { value: 1, unit: OHM, text: '1.00 Ω', why: 'no prefix needed' },
  { value: 5, unit: VOLT, text: '5.00 V', why: 'volts' },
  { value: 0.1, unit: AMPERE, text: '100 mA', why: 'engineering notation prefers 100 m over 0.1' },
  { value: 0.0001, unit: AMPERE, text: '100 µA', why: 'micro sign is U+00B5 on output' },
  { value: 1e6, unit: HERTZ, text: '1.00 MHz', why: 'mega' },
  { value: 1e-12, unit: FARAD, text: '1.00 pF', why: 'pico' },

  // --- engineering notation means exponents are multiples of three ---------------------
  { value: 22000, unit: OHM, text: '22.0 kΩ', why: 'two integer digits, one decimal' },
  { value: 220000, unit: OHM, text: '220 kΩ', why: 'three integer digits, no decimal point' },
  { value: 999, unit: OHM, text: '999 Ω', why: 'just below the prefix boundary' },
  { value: 1000, unit: OHM, text: '1.00 kΩ', why: 'exactly on the boundary' },
  { value: 999.9, unit: OHM, text: '1.00 kΩ', why: 'rounds up ACROSS the boundary — not "1000 Ω"' },
  { value: 0.0009999, unit: AMPERE, text: '1.00 mA', why: 'the same boundary case downward' },

  // --- zero, sign, extremes ------------------------------------------------------------
  { value: 0, unit: OHM, text: '0.00 Ω', why: 'zero takes no prefix' },
  { value: -5, unit: VOLT, text: '-5.00 V', why: 'negative' },
  { value: -4700, unit: OHM, text: '-4.70 kΩ', why: 'negative with prefix' },
  { value: 1e24, unit: OHM, text: '1.00 YΩ', why: 'largest prefix' },
  { value: 1e-24, unit: FARAD, text: '1.00 yF', why: 'smallest prefix' },
  {
    value: 1e30,
    unit: OHM,
    text: '1.00e30 Ω',
    why: 'beyond the prefix table, falls back to exponent form',
  },
  { value: 1e-30, unit: FARAD, text: '1.00e-30 F', why: 'beyond the prefix table, small end' },

  // --- units that must never take a prefix ---------------------------------------------
  { value: 0.5, unit: RATIO, text: '0.500', why: 'a ratio is never "500 m"' },
  { value: 1500, unit: RATIO, text: '1500', why: 'a ratio is never "1.50 k"' },
  { value: 25, unit: DEGREE_CELSIUS, text: '25.0 °C', why: '"25.0 m°C" would be nonsense' },
  { value: 0.5, unit: DEGREE_CELSIUS, text: '0.500 °C', why: 'sub-degree stays in degrees' },

  // --- a count is whole and exact (ADR 0022) -----------------------------------------------
  { value: 4000, unit: COUNT, text: '4000', why: 'a fan-out is 4000 gates, never "4.00 k"' },
  { value: 4321, unit: COUNT, text: '4321', why: 'every digit of a count is significant' },
  { value: 4, unit: COUNT, text: '4', why: 'four stages, not "4.00"' },
  { value: 0, unit: COUNT, text: '0', why: 'zero gates is still a count' },
  {
    value: 2.5,
    unit: COUNT,
    text: '2.50',
    why: 'not whole, so not a count: shown, never rounded into one',
  },
];

describe('formatQuantity', () => {
  it.each(CASES)('$value $unit.symbol → $text ($why)', ({ value, unit, sigFigs, text }) => {
    const formatted = formatQuantity(
      quantity(value, unit),
      sigFigs ? { significantFigures: sigFigs } : {},
    );
    expect(formatted.text).toBe(text);
  });

  it('returns the readout in parts so digits can be column-aligned', () => {
    const formatted = formatQuantity(quantity(4700, OHM));

    expect(formatted).toMatchObject({
      text: '4.70 kΩ',
      mantissa: '4.70',
      prefix: 'k',
      unitSymbol: 'Ω',
      exponent: 3,
    });
  });

  it('can omit the unit', () => {
    expect(formatQuantityText(quantity(4700, OHM), { includeUnit: false })).toBe('4.70 k');
  });

  it.each([
    { value: Number.NaN, why: 'NaN' },
    { value: Number.POSITIVE_INFINITY, why: 'an open circuit produces Infinity' },
    { value: Number.NEGATIVE_INFINITY, why: 'negative Infinity' },
  ])('renders a placeholder rather than throwing for $why', ({ value }) => {
    expect(formatQuantity(quantity(value, OHM)).text).toBe('—');
  });

  it('honours a custom non-finite placeholder', () => {
    const formatted = formatQuantity(quantity(Number.NaN, OHM), { nonFinitePlaceholder: 'n/a' });
    expect(formatted.text).toBe('n/a');
  });
});

describe('parse and format round-trip', () => {
  // The parser and the formatter share the prefix table, so this must hold for every value
  // the formatter can emit. A failure here means the two have drifted apart.
  it.each([
    { value: 4700, unit: OHM },
    { value: 2.2e-6, unit: FARAD },
    { value: 0.01, unit: AMPERE },
    { value: 1e6, unit: HERTZ },
    { value: -5, unit: VOLT },
    { value: 0, unit: VOLT },
    { value: 1e-12, unit: FARAD },
    { value: 1e24, unit: OHM },
  ])('$value $unit.symbol survives format → parse', ({ value, unit }) => {
    const text = formatQuantityText(quantity(value, unit), { significantFigures: 6 });
    const reparsed = parseQuantity(text);

    expect(reparsed.ok, `could not reparse ${text}`).toBe(true);
    if (!reparsed.ok) return;

    expect(reparsed.quantity.unit.symbol).toBe(unit.symbol);
    if (value === 0) {
      expect(reparsed.quantity.value).toBe(0);
    } else {
      expect(Math.abs((reparsed.quantity.value - value) / value)).toBeLessThan(1e-5);
    }
  });
});

describe('formatQuantity — remaining edges', () => {
  it('omits the unit in the exponential fallback too', () => {
    expect(formatQuantityText(quantity(1e30, OHM), { includeUnit: false })).toBe('1.00e30');
  });

  it('reports the true exponent, not an engineering one, in the fallback', () => {
    expect(formatQuantity(quantity(1e30, OHM)).exponent).toBe(30);
  });

  it('formats a dimensionless value with no trailing space, since it has no symbol', () => {
    expect(formatQuantityText(quantity(0.5, RATIO))).toBe('0.500');
  });
});
