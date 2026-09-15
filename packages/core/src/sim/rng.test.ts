import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import { createRng } from './rng.js';

const draw = (seed: number, count: number): number[] => {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => rng.next());
};

describe('seeded rng', () => {
  it('replays exactly the same sequence for the same seed', () => {
    expect(draw(12345, 50)).toEqual(draw(12345, 50));
  });

  it.each([
    { a: 1, b: 2 },
    { a: 0, b: 1 },
    { a: 999, b: 1000 },
  ])('seed $a and seed $b diverge', ({ a, b }) => {
    expect(draw(a, 20)).not.toEqual(draw(b, 20));
  });

  it('reset rewinds to the start of the sequence', () => {
    const rng = createRng(7);
    const first = [rng.next(), rng.next(), rng.next()];
    rng.reset(7);
    expect([rng.next(), rng.next(), rng.next()]).toEqual(first);
  });

  it('reset to a different seed changes the sequence', () => {
    const rng = createRng(7);
    const first = rng.next();
    rng.reset(8);
    expect(rng.next()).not.toBe(first);
  });

  it('stays inside [0, 1)', () => {
    const rng = createRng(2024);
    for (let i = 0; i < 10_000; i += 1) {
      const value = rng.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('is roughly uniform, so a noise floor looks like noise', () => {
    const rng = createRng(99);
    const bins = new Array<number>(10).fill(0);
    const samples = 100_000;
    for (let i = 0; i < samples; i += 1) {
      const bin = Math.floor(rng.next() * 10);
      bins[bin] = (bins[bin] ?? 0) + 1;
    }
    for (const count of bins) {
      // Within 5% of the expected tenth. Deterministic, so this cannot flake.
      expectClose(count, samples / 10, 0.05);
    }
  });

  it.each([
    { min: 0, max: 1 },
    { min: -5, max: 5 },
    { min: 100, max: 101 },
  ])('between($min, $max) stays in range', ({ min, max }) => {
    const rng = createRng(3);
    for (let i = 0; i < 1000; i += 1) {
      const value = rng.between(min, max);
      expect(value).toBeGreaterThanOrEqual(min);
      expect(value).toBeLessThan(max);
    }
  });

  it('draws a normal distribution with mean 0 and variance 1', () => {
    const rng = createRng(451);
    const samples = 200_000;
    let sum = 0;
    let sumSquares = 0;
    for (let i = 0; i < samples; i += 1) {
      const value = rng.normal();
      sum += value;
      sumSquares += value * value;
    }
    const mean = sum / samples;
    const variance = sumSquares / samples - mean * mean;
    expect(Math.abs(mean)).toBeLessThan(0.01);
    expectClose(variance, 1, 0.02);
  });

  it('is deterministic across every method, not just next()', () => {
    const one = createRng(5);
    const two = createRng(5);
    for (let i = 0; i < 20; i += 1) {
      expect(two.normal()).toBe(one.normal());
      expect(two.between(-3, 3)).toBe(one.between(-3, 3));
    }
  });
});
