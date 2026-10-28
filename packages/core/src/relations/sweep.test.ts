import { describe, expect, it } from 'vitest';

import { quantity } from '../quantity/quantity.js';
import { FARAD, HERTZ, OHM, SECOND, VOLT } from '../quantity/units.js';
import { expectClose } from '../test-support/close.js';
import { lowPassFilter } from './library/filter.js';
import { capacitorStep, cornerFrequency, rcTimeConstant } from './library/transient.js';
import { solve } from './solver.js';
import { sweep } from './sweep.js';

describe('sweep', () => {
  const corner = quantity(1e3, HERTZ);

  it('steps a decade at a time on a logarithmic scale, ends included', () => {
    const points = sweep({
      relations: [lowPassFilter],
      given: [{ id: 'fc', value: corner }],
      over: 'f',
      from: quantity(10, HERTZ),
      to: quantity(100e3, HERTZ),
      points: 5,
      scale: 'log',
    });

    expect(points).toHaveLength(5);
    points.forEach((point, index) => expectClose(point.at.value, 10 ** (index + 1), 1e-12));
  });

  it('reads at every point exactly what a single solve there returns', () => {
    const points = sweep({
      relations: [lowPassFilter],
      given: [{ id: 'fc', value: corner }],
      over: 'f',
      from: quantity(100, HERTZ),
      to: quantity(10e3, HERTZ),
      points: 7,
      scale: 'log',
    });

    for (const point of points) {
      const single = solve({
        relations: [lowPassFilter],
        given: [
          { id: 'fc', value: corner },
          { id: 'f', value: point.at },
        ],
      });
      expect(point.values.get('gain')?.value).toBe(single.values.get('gain')?.value);
      expect(point.values.get('phase')?.value).toBe(single.values.get('phase')?.value);
    }
  });

  it('steps evenly on a linear scale, and replaces a given for the swept variable', () => {
    const points = sweep({
      relations: [capacitorStep],
      given: [
        { id: 'V0', value: quantity(0, VOLT) },
        { id: 'Vinf', value: quantity(5, VOLT) },
        { id: 'tau', value: quantity(1e-3, SECOND) },
        // Ignored: the sweep sets t itself at each point.
        { id: 't', value: quantity(1, SECOND) },
      ],
      over: 't',
      from: quantity(0, SECOND),
      to: quantity(5e-3, SECOND),
      points: 6,
      scale: 'linear',
    });

    points.forEach((point, index) => {
      expectClose(point.at.value, index * 1e-3, 1e-12);
      expectClose(point.values.get('Vt')?.value ?? Number.NaN, 5 * (1 - Math.exp(-index)), 1e-12);
    });
  });

  it('carries a chain through, from R and C to the gain', () => {
    const [first] = sweep({
      relations: [rcTimeConstant, cornerFrequency, lowPassFilter],
      given: [
        { id: 'R', value: quantity(10e3, OHM) },
        { id: 'C', value: quantity(1e-6, FARAD) },
      ],
      over: 'f',
      from: quantity(1 / (2 * Math.PI * 0.01), HERTZ),
      to: quantity(1e3, HERTZ),
      points: 2,
      scale: 'log',
    });
    expectClose(first?.values.get('gain')?.value ?? Number.NaN, Math.SQRT1_2, 1e-12);
  });

  it.each([
    { points: 1, scale: 'linear' as const, from: 1, why: 'one point is not a curve' },
    { points: 2.5, scale: 'linear' as const, from: 1, why: 'a fraction of a point' },
    { points: 10, scale: 'log' as const, from: 0, why: 'a logarithm of zero' },
  ])('refuses $why', ({ points, scale, from }) => {
    expect(() =>
      sweep({
        relations: [lowPassFilter],
        given: [{ id: 'fc', value: corner }],
        over: 'f',
        from: quantity(from, HERTZ),
        to: quantity(1e3, HERTZ),
        points,
        scale,
      }),
    ).toThrow(RangeError);
  });

  it('refuses to sweep from one dimension into another', () => {
    expect(() =>
      sweep({
        relations: [lowPassFilter],
        given: [],
        over: 'f',
        from: quantity(1, HERTZ),
        to: quantity(1, SECOND),
        points: 2,
        scale: 'linear',
      }),
    ).toThrow(RangeError);
  });
});
