import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import { awgToSquareMillimetres, formatGauge, nearestGauge } from './awg.js';

describe('AWG', () => {
  // Published areas, to three significant figures.
  it.each([
    { gauge: 0, mm2: 53.5, why: 'AWG 0' },
    { gauge: 10, mm2: 5.26, why: 'a common mains conductor' },
    { gauge: 12, mm2: 3.31, why: 'AWG 12' },
    { gauge: 14, mm2: 2.08, why: 'AWG 14' },
    { gauge: 18, mm2: 0.823, why: 'hook-up wire' },
    { gauge: 24, mm2: 0.205, why: 'ribbon cable' },
    { gauge: 30, mm2: 0.0509, why: 'wire wrap — tables that round the diameter first say 0.0507' },
  ])('AWG $gauge is $mm2 mm² ($why)', ({ gauge, mm2 }) => {
    expectClose(awgToSquareMillimetres(gauge), mm2, 3e-3);
  });

  it('writes the fat gauges the way a datasheet does', () => {
    expect(formatGauge(0)).toBe('0');
    expect(formatGauge(-1)).toBe('00');
    expect(formatGauge(-3)).toBe('0000');
    expect(formatGauge(12)).toBe('12');
  });

  it.each([
    { mm2: 1.5, gauge: 15, why: 'the European 1.5 mm² sits between two gauges' },
    { mm2: 2.5, gauge: 13, why: 'the European 2.5 mm²' },
    { mm2: 3.31, gauge: 12, why: 'an exact match' },
  ])('$mm2 mm² is closest to AWG $gauge ($why)', ({ mm2, gauge }) => {
    expect(nearestGauge(mm2).gauge).toBe(gauge);
  });

  it('reports how far the nearest gauge is from the requested area', () => {
    const match = nearestGauge(3.31);
    expect(Math.abs(match.errorPercent)).toBeLessThan(0.5);
  });

  it.each([
    { gauge: 41, why: 'thinner than the table goes' },
    { gauge: -4, why: 'fatter than 0000' },
    { gauge: 12.5, why: 'gauges are integers' },
  ])('refuses AWG $gauge ($why)', ({ gauge }) => {
    expect(() => awgToSquareMillimetres(gauge)).toThrow(RangeError);
  });

  it('refuses a non-positive area', () => {
    expect(() => nearestGauge(0)).toThrow(RangeError);
  });
});
