import { DEGREE, HERTZ, RATIO, SECOND, VOLT } from '@bench/core';
import { describe, expect, it } from 'vitest';

import {
  along,
  aroundCorner,
  decadesAround,
  decadeTicks,
  fitLinear,
  labelEvery,
  linearTicks,
  seriesPoints,
  stepSpan,
} from './axes.js';
import { tickFormatter } from './format.js';
import { resistorPath } from './schematic.js';

describe('plot axes', () => {
  it('places a log axis in decades, so 100 Hz sits halfway between 10 Hz and 1 kHz', () => {
    const axis = decadesAround(15, 800);
    expect(axis).toEqual({ scale: 'log', min: 10, max: 1000 });
    expect(along(100, axis, 200)).toBeCloseTo(100, 9);
    expect(decadeTicks(axis)).toEqual([10, 100, 1000]);
  });

  it('never collapses a log axis to a single decade', () => {
    expect(decadesAround(100, 100)).toEqual({ scale: 'log', min: 100, max: 1000 });
  });

  it('fits a linear axis on round numbers, with ticks on the 1-2-5 steps', () => {
    const axis = fitLinear([-57.3, -0.4]);
    expect(axis).toEqual({ scale: 'linear', min: -60, max: 0 });
    expect(linearTicks(axis, 4)).toEqual([-60, -40, -20, 0]);
  });

  it('gives a flat set a span rather than dividing by zero', () => {
    expect(fitLinear([5, 5])).toMatchObject({ min: 2, max: 8 });
    expect(fitLinear([0, 0])).toMatchObject({ min: -1, max: 1 });
    expect(fitLinear([])).toMatchObject({ min: 0, max: 1 });
  });

  it('keeps tick positions free of accumulated floating point', () => {
    // Each tick is index × step, so the error is one rounding, never six accumulated ones.
    expect(linearTicks({ scale: 'linear', min: 0, max: 0.6 }, 6)).toEqual(
      [0, 1, 2, 3, 4, 5, 6].map((index) => index * 0.1),
    );
  });

  it('leaves out points the relations could not reach rather than drawing them at zero', () => {
    const points = seriesPoints(
      [1, 2, 3],
      [0, Number.NaN, 1],
      { scale: 'linear', min: 1, max: 3 },
      { scale: 'linear', min: 0, max: 1 },
      { width: 100, height: 50 },
    );
    expect(points).toBe('0.00,50.00 100.00,0.00');
  });
});

describe('tick labels', () => {
  it('prints a decade tick with one figure and its prefix', () => {
    const format = tickFormatter(HERTZ);
    expect([10, 1000, 1e5].map(format)).toEqual(['10 Hz', '1 kHz', '100 kHz']);
  });

  it('prints the fewest figures that state the tick exactly', () => {
    const format = tickFormatter(VOLT);
    expect([0, 0.5, 1.5].map(format)).toEqual(['0', '500 mV', '1.5 V']);
  });

  it('sets degrees against the number and decibels after it', () => {
    expect(tickFormatter(DEGREE)(-45)).toBe('-45°');
    expect(tickFormatter(RATIO, 'dB')(-40)).toBe('-40 dB');
  });

  it('reads a time axis in engineering units', () => {
    const format = tickFormatter(SECOND);
    expect(format(2e-3)).toBe('2 ms');
  });
});

describe('chart ranges', () => {
  it('spans three decades either side of a corner, widened to reach the frequency asked', () => {
    expect(aroundCorner(1e3, 1e3)).toEqual({ scale: 'log', min: 1, max: 1e6 });
    expect(aroundCorner(1e3, 1e7)).toEqual({ scale: 'log', min: 1, max: 1e7 });
    expect(aroundCorner(1e3, undefined)).toEqual({ scale: 'log', min: 1, max: 1e6 });
  });

  it('shows five time constants, or enough to reach the instant, up to twenty', () => {
    expect(stepSpan(1, undefined)).toBe(5);
    expect(stepSpan(1, 2)).toBe(5);
    expect(stepSpan(1, 10)).toBeCloseTo(11, 12);
    expect(stepSpan(1, 1000)).toBe(20);
  });
});

describe('schematic resistor', () => {
  it('runs from end to end with a zigzag body in the middle', () => {
    const path = resistorPath(0, 0, 60, 0);
    expect(path.startsWith('M 0.00,0.00')).toBe(true);
    expect(path.endsWith('60.00,0.00')).toBe(true);
    // Leads either side of a 36-unit body, and six excursions off the axis between them.
    expect(path).toContain('12.00,0.00');
    expect(path).toContain('48.00,0.00');
    expect(path.split(' L ').filter((point) => !point.endsWith(',0.00'))).toHaveLength(6);
  });
});

describe('tick labels that fit', () => {
  it('labels every tick when there is room, and fewer when there is not', () => {
    expect(labelEvery(7, 900)).toBe(1);
    expect(labelEvery(7, 245)).toBe(2);
    expect(labelEvery(7, 120)).toBe(3);
    expect(labelEvery(1, 100)).toBe(1);
  });
});
