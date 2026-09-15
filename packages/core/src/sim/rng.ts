/**
 * A seeded pseudo-random generator, because determinism is an acceptance criterion.
 *
 * The phase is done when the simulators "produce identical output for identical inputs and
 * seeds". A bare `Math.random()` anywhere in a model would make that untestable — not
 * merely hard to test, but false. Anything stochastic draws from here.
 *
 * mulberry32: one 32-bit word of state, passes the usual smallcrush-level checks, and is
 * about as much generator as a noise floor on a virtual scope needs. It is not
 * cryptographic and must never be used as though it were.
 */

export interface Rng {
  /** Uniform in [0, 1). */
  next(): number;
  /** Uniform in [min, max). */
  between(min: number, max: number): number;
  /** Standard normal, mean 0 and variance 1, by Box-Muller. */
  normal(): number;
  /** Restart the sequence. The same seed always replays the same numbers. */
  reset(seed: number): void;
}

const TWO_POW_32 = 4294967296;

export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / TWO_POW_32;
  };

  return {
    next,
    between: (min, max) => min + next() * (max - min),
    // 1 - next() rather than next(), because next() can return exactly 0 and log(0) is -Inf.
    normal: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()),
    reset: (nextSeed) => {
      state = nextSeed >>> 0;
    },
  };
}
