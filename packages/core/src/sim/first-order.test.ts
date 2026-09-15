import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import {
  LN9,
  nextSquareEdge,
  relax,
  relaxAverage,
  riseTimeToTau,
  settlingTime,
  squareLevelAt,
  tauToRiseTime,
} from './first-order.js';

describe('first-order response', () => {
  it.each([
    { dt: 0, expected: 0, why: 'no time has passed' },
    { dt: 1, expected: 1 - Math.exp(-1), why: 'one time constant: the famous 63.2%' },
    { dt: 3, expected: 1 - Math.exp(-3), why: 'three time constants: 95.0%' },
    { dt: 5, expected: 1 - Math.exp(-5), why: 'five: 99.3%, conventionally "settled"' },
  ])('charging from 0 to 1 with τ = 1 reaches $expected after $dt ($why)', ({ dt, expected }) => {
    expectClose(relax(0, 1, 1, dt), expected, 1e-12);
  });

  it('decays toward a lower target exactly as it charges toward a higher one', () => {
    expectClose(relax(1, 0, 1, 1), Math.exp(-1), 1e-12);
  });

  it('is exact for any step size, so two half steps equal one whole step', () => {
    const whole = relax(0.2, 3.3, 7e-9, 5e-9);
    const halves = relax(relax(0.2, 3.3, 7e-9, 2.5e-9), 3.3, 7e-9, 2.5e-9);
    expectClose(halves, whole, 1e-12);
  });

  it('treats a zero time constant as an ideal edge that jumps straight to the target', () => {
    expect(relax(0, 5, 0, 1e-12)).toBe(5);
  });

  it('does not move an ideal edge when no time passes', () => {
    expect(relax(0, 5, 0, 0)).toBe(0);
  });

  it('survives a step a million times longer than τ without underflow trouble', () => {
    expect(relax(0, 3.3, 1e-9, 1)).toBe(3.3);
  });
});

describe('rise time', () => {
  it('uses ln 9, because 10% to 90% of an exponential edge is τ·ln 9', () => {
    const tau = 1;
    const t10 = tau * Math.log(10 / 9);
    const t90 = tau * Math.log(10);
    expectClose(t90 - t10, LN9, 1e-12);
  });

  it.each([{ rise: 1e-9 }, { rise: 3.3e-3 }, { rise: 20 }])(
    'converts a $rise s rise time to τ and back',
    ({ rise }) => {
      expectClose(tauToRiseTime(riseTimeToTau(rise)), rise, 1e-12);
    },
  );

  it('matches the rule of thumb that rise time is about 2.2 τ', () => {
    expectClose(tauToRiseTime(1), 2.197, 1e-3);
  });
});

describe('relaxAverage', () => {
  it('averages a step with no dynamics to the target', () => {
    expect(relaxAverage(0, 2, 0, 1)).toBe(2);
  });

  it('returns the starting value over an empty interval', () => {
    expect(relaxAverage(0.7, 2, 1, 0)).toBe(0.7);
  });

  it('agrees with numerically integrating the exact curve', () => {
    const [value, target, tau, dt] = [0.5, 4, 0.3, 0.9];
    const slices = 200_000;
    let sum = 0;
    for (let i = 0; i < slices; i += 1) {
      sum += relax(value, target, tau, ((i + 0.5) / slices) * dt);
    }
    expectClose(relaxAverage(value, target, tau, dt), sum / slices, 1e-9);
  });

  it('stays accurate when the step is tiny compared with τ', () => {
    // The average of a 1 ps slice is, to fifteen digits, where the slice started. Written as
    // `1 - Math.exp(-x)` instead of `expm1`, this lands at 1.99991 — wrong in the fifth digit.
    expectClose(relaxAverage(2, 3, 1, 1e-12), 2, 1e-12);
  });
});

describe('settlingTime', () => {
  it.each([
    { band: 0.02, expected: Math.log(50), why: '2% settling, ≈ 3.9τ' },
    { band: 0.05, expected: Math.log(20), why: '5% settling, ≈ 3τ' },
    { band: Math.exp(-1), expected: 1, why: 'within 1/e of the end is exactly one τ' },
  ])('$why', ({ band, expected }) => {
    expectClose(settlingTime(1, band), expected, 1e-12);
  });
});

describe('square program', () => {
  const program = { period: 1, high: 0.25 };

  it.each([
    { time: 0, high: true, why: 'the cycle starts high' },
    { time: 0.1, high: true, why: 'inside the high phase' },
    { time: 0.25, high: false, why: 'the falling edge itself belongs to the low phase' },
    { time: 0.9, high: false, why: 'late in the low phase' },
    { time: 1, high: true, why: 'the next cycle starts high again' },
    { time: 1000.1, high: true, why: 'a thousand cycles in, still aligned' },
  ])('at t = $time the program is high: $high ($why)', ({ time, high }) => {
    expect(squareLevelAt(time, program)).toBe(high);
  });

  it.each([
    { high: 0, level: false, why: 'a zero duty cycle never goes high' },
    { high: 1, level: true, why: 'a full duty cycle never goes low' },
  ])('a program with high = $high is always $level ($why)', ({ high, level }) => {
    for (const time of [0, 0.3, 0.99, 5]) {
      expect(squareLevelAt(time, { period: 1, high })).toBe(level);
    }
  });

  it.each([
    { after: 0, next: 0.25, why: 'from the rising edge, the next is the falling edge' },
    { after: 0.1, next: 0.25, why: 'from inside the high phase' },
    { after: 0.25, next: 1, why: 'strictly after the falling edge is the next rising edge' },
    { after: 0.5, next: 1, why: 'from inside the low phase' },
    { after: 1, next: 1.25, why: 'the pattern repeats' },
  ])('the edge after $after is $next ($why)', ({ after, next }) => {
    expectClose(nextSquareEdge(after, program), next, 1e-12);
  });

  it('never returns the edge it was handed, even where floating point is unkind', () => {
    // 0.1 is not representable, so k·0.1 drifts either side of the true boundary.
    const awkward = { period: 0.1, high: 0.03 };
    let t = 0;
    for (let i = 0; i < 10_000; i += 1) {
      const next = nextSquareEdge(t, awkward);
      expect(next).toBeGreaterThan(t);
      t = next;
    }
    // 10 000 edges is 5 000 cycles of 0.1 s.
    expectClose(t, 500, 1e-9);
  });

  it('gives back NaN for a NaN time rather than hanging, which is why its loop is bounded', () => {
    expect(nextSquareEdge(Number.NaN, program)).toBeNaN();
  });

  it('reports no edge at all for a program that never changes level', () => {
    expect(nextSquareEdge(0, { period: 1, high: 0 })).toBe(Number.POSITIVE_INFINITY);
    expect(nextSquareEdge(0, { period: 1, high: 1 })).toBe(Number.POSITIVE_INFINITY);
  });
});
