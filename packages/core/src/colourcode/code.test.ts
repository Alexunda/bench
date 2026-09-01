import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import { BAND_COLOURS, type BandColour } from './bands.js';
import { type BandCount, decodeBands, encodeResistance } from './code.js';

describe('bands to value', () => {
  it.each([
    { bands: ['yellow', 'violet', 'red', 'gold'], ohms: 4700, tol: 5, why: 'the archetypal 4k7' },
    { bands: ['brown', 'black', 'brown', 'gold'], ohms: 100, tol: 5, why: '100 Ω' },
    { bands: ['brown', 'black', 'black', 'gold'], ohms: 10, tol: 5, why: 'multiplier of one' },
    {
      bands: ['yellow', 'violet', 'gold', 'gold'],
      ohms: 4.7,
      tol: 5,
      why: 'gold multiplier divides',
    },
    {
      bands: ['yellow', 'violet', 'silver', 'gold'],
      ohms: 0.47,
      tol: 5,
      why: 'silver, a shunt value',
    },
    { bands: ['brown', 'black', 'green', 'silver'], ohms: 1e6, tol: 10, why: 'a megohm' },
    {
      bands: ['yellow', 'violet', 'black', 'brown', 'brown'],
      ohms: 4700,
      tol: 1,
      why: 'five bands: three digits and a 1% tolerance',
    },
    {
      bands: ['yellow', 'violet', 'green', 'brown', 'brown'],
      ohms: 4750,
      tol: 1,
      why: 'the precision value four bands cannot express',
    },
  ])('$bands → $ohms Ω ±$tol% ($why)', ({ bands, ohms, tol }) => {
    const decoded = decodeBands(bands as readonly BandColour[]);

    expect(decoded).toBeDefined();
    expectClose(decoded!.resistance, ohms, 1e-9);
    expect(decoded!.tolerancePercent).toBe(tol);
  });

  it('reports the spread the tolerance band allows', () => {
    const decoded = decodeBands(['yellow', 'violet', 'red', 'gold']);
    expectClose(decoded!.minimum, 4465, 1e-9);
    expectClose(decoded!.maximum, 4935, 1e-9);
  });

  it.each([
    { bands: ['gold', 'violet', 'red', 'gold'], why: 'gold is not a digit' },
    { bands: ['yellow', 'violet', 'red', 'black'], why: 'black is not a tolerance' },
    { bands: ['yellow', 'violet', 'red'], why: 'three bands is not a code' },
    {
      bands: ['yellow', 'violet', 'red', 'gold', 'gold', 'gold'],
      why: 'six bands are not supported',
    },
  ])('rejects $bands ($why)', ({ bands }) => {
    expect(decodeBands(bands as readonly BandColour[])).toBeUndefined();
  });
});

describe('value to bands', () => {
  it.each([
    { ohms: 4700, tol: 5, count: 4, bands: ['yellow', 'violet', 'red', 'gold'] },
    { ohms: 4.7, tol: 5, count: 4, bands: ['yellow', 'violet', 'gold', 'gold'] },
    { ohms: 0.47, tol: 5, count: 4, bands: ['yellow', 'violet', 'silver', 'gold'] },
    { ohms: 100, tol: 1, count: 4, bands: ['brown', 'black', 'brown', 'brown'] },
    { ohms: 4750, tol: 1, count: 5, bands: ['yellow', 'violet', 'green', 'brown', 'brown'] },
    { ohms: 220, tol: 5, count: 5, bands: ['red', 'red', 'black', 'black', 'gold'] },
  ])('$ohms Ω ±$tol% on $count bands', ({ ohms, tol, count, bands }) => {
    expect(encodeResistance(ohms, tol, count as BandCount)).toEqual(bands);
  });

  it.each([
    { ohms: 4750, tol: 1, count: 4, why: 'three significant digits need five bands' },
    { ohms: 4700, tol: 3, count: 4, why: 'no band means ±3%' },
    { ohms: 0, tol: 5, count: 4, why: 'zero is not a resistor' },
    { ohms: -100, tol: 5, count: 4, why: 'negative is not a resistor' },
    { ohms: 1e12, tol: 5, count: 4, why: 'beyond the white multiplier' },
  ])('cannot express $ohms Ω ±$tol% on $count bands ($why)', ({ ohms, tol, count }) => {
    expect(encodeResistance(ohms, tol, count as BandCount)).toBeUndefined();
  });

  it('round-trips every four-band value the code can express', () => {
    for (const first of BAND_COLOURS.filter((spec) => spec.digit !== undefined && spec.digit > 0)) {
      for (const decade of [0.1, 1, 10, 1000, 1e6]) {
        const value = Number(((first.digit! * 10 + 7) * decade).toPrecision(12));
        const bands = encodeResistance(value, 5, 4);
        expect(bands, `${value} Ω should be expressible`).toBeDefined();
        expectClose(decodeBands(bands!)!.resistance, value, 1e-9);
      }
    }
  });
});
