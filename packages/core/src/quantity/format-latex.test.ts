import { describe, expect, it } from 'vitest';

import { quantityToLatex, unitToLatex } from './format-latex.js';
import { quantity } from './quantity.js';
import {
  AMPERE,
  DEGREE,
  DEGREE_CELSIUS,
  FARAD,
  KELVIN_PER_WATT,
  OHM,
  PERCENT,
  RATIO,
  type Unit,
  VOLT,
} from './units.js';

describe('unitToLatex', () => {
  it.each([
    { unit: OHM, latex: '\\Omega', why: 'ohm is a macro, not upright text' },
    { unit: VOLT, latex: '\\mathrm{V}', why: 'plain symbols are upright' },
    { unit: DEGREE_CELSIUS, latex: '{}^{\\circ}\\mathrm{C}', why: 'the degree sign needs a macro' },
    { unit: KELVIN_PER_WATT, latex: '\\mathrm{K/W}', why: 'compound symbol stays intact' },
    { unit: RATIO, latex: '', why: 'dimensionless has nothing to render' },
    { unit: PERCENT, latex: '\\%', why: 'percent must be escaped — it comments out the line' },
    { unit: DEGREE, latex: '{}^{\\circ}', why: 'a degree of angle is a superscript circle' },
  ])('$unit.symbol → $latex ($why)', ({ unit, latex }: { unit: Unit; latex: string }) => {
    expect(unitToLatex(unit)).toBe(latex);
  });
});

describe('quantityToLatex', () => {
  it.each([
    {
      value: 4700,
      unit: OHM,
      latex: '4.70\\,\\mathrm{k}\\Omega',
      why: 'prefix stays separate from a macro unit',
    },
    {
      value: 0.01,
      unit: AMPERE,
      latex: '10.0\\,\\mathrm{mA}',
      why: 'prefix merges into one upright group',
    },
    { value: 2.2e-6, unit: FARAD, latex: '2.20\\,\\mu\\mathrm{F}', why: 'micro is a macro' },
    { value: 5, unit: VOLT, latex: '5.00\\,\\mathrm{V}', why: 'no prefix' },
    { value: 25, unit: DEGREE_CELSIUS, latex: '25.0\\,{}^{\\circ}\\mathrm{C}', why: 'temperature' },
    { value: 0.5, unit: RATIO, latex: '0.500', why: 'a ratio has no unit to append' },
    {
      value: 1e30,
      unit: OHM,
      latex: '1.00 \\times 10^{30}\\,\\Omega',
      why: 'exponent fallback is written properly',
    },
  ])('$value $unit.symbol → $latex ($why)', ({ value, unit, latex }) => {
    expect(quantityToLatex(quantity(value, unit))).toBe(latex);
  });

  it('renders a non-finite value as text rather than throwing inside a formula', () => {
    expect(quantityToLatex(quantity(Number.POSITIVE_INFINITY, OHM))).toBe('\\text{—}');
  });

  it('honours significant figures', () => {
    expect(quantityToLatex(quantity(4700, OHM), { significantFigures: 4 })).toBe(
      '4.700\\,\\mathrm{k}\\Omega',
    );
  });
});

describe('angles', () => {
  it('sets a phase against its number, with no space, as a degree of angle always is', () => {
    expect(quantityToLatex(quantity(-45, DEGREE))).toBe('-45.0{}^{\\circ}');
  });
});
