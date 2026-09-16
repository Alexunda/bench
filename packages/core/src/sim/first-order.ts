/**
 * First-order responses, integrated exactly, and the two-level program that drives them.
 *
 * Every dynamic element in the Phase 5 simulators is first order: a pin charging its load
 * capacitance, an RC filter, a motor winding. Each follows `v → target` exponentially with
 * one time constant, and that has a closed form. Stepping it with forward Euler would need a
 * `dt` far below `τ` to stay accurate — and a nanosecond GPIO edge next to a half-second blink
 * delay would then need a billion steps per blink.
 *
 * Integrating the closed form instead is exact at every sample, for any `dt`. That turns the
 * timestep from a question of numerical accuracy into a question of what the scope needs to
 * resolve, which is a much cheaper question to answer.
 *
 * Plain numbers in SI base units, like the rest of the kernel's hot path (ADR 0013).
 */

/**
 * ln 9. A first-order edge takes τ·ln 9 ≈ 2.197τ to go from 10% to 90%, which is how every
 * datasheet defines rise time — so this is the bridge between the number printed on the
 * datasheet and the time constant the physics runs on.
 */
export const LN9 = Math.log(9);

export function riseTimeToTau(riseTime: number): number {
  return riseTime / LN9;
}

/**
 * The average of a switched level: on for `duty` of every period, off for the rest.
 *
 * `V̄ = D·V` is one formula, wanted by the PWM average voltage, the PWM and GPIO average
 * currents and the motor's applied voltage. It lives here once rather than in each of them.
 */
export function switchedAverage(level: number, duty: number): number {
  return level * duty;
}

/*
 * The three first-order constants the PWM demo needs. They are formulas in their own right,
 * and Phase 7 turns them into relations with a calculator behind them (BRIEF, Phase 7). Until
 * then they exist once, here, rather than at each call site — which is also the one place
 * Phase 7 has to look.
 */
export function rcTimeConstant(resistance: number, capacitance: number): number {
  return resistance * capacitance;
}

export function rlTimeConstant(inductance: number, resistance: number): number {
  return inductance / resistance;
}

/** The corner of a first-order filter, where its response is 3 dB down. */
export function cornerFrequency(tau: number): number {
  return 1 / (2 * Math.PI * tau);
}

export function tauToRiseTime(tau: number): number {
  return tau * LN9;
}

/**
 * The value after `dt` of exponential approach to `target`. Exact.
 *
 * A time constant of zero or less is an ideal response — the value jumps straight to the
 * target — which is how an ideal edge is expressed without a special case at every caller.
 */
export function relax(value: number, target: number, tau: number, dt: number): number {
  if (tau <= 0) return dt > 0 ? target : value;
  return target + (value - target) * Math.exp(-dt / tau);
}

/**
 * The time-average of that same response over `dt`. Exact.
 *
 * What a slow mechanical system actually sees of a fast electrical one: a motor's speed
 * responds to the average current across a step, not to its value at either end.
 *
 * `expm1` rather than `1 - exp`. At small `dt / τ`, `1 - exp(-x)` loses nearly every digit
 * it has, and the error lands in the average at full size: a 1 ps step of a 1 s time
 * constant would put the average off by one part in ten thousand of the whole value.
 */
export function relaxAverage(value: number, target: number, tau: number, dt: number): number {
  if (dt <= 0) return value;
  if (tau <= 0) return target;
  const x = dt / tau;
  return target + ((value - target) * -Math.expm1(-x)) / x;
}

/**
 * How long a first-order response takes to come within `band` of its final value, as a
 * fraction of the step. `band = 0.02` is the conventional 2% settling time, ≈ 3.9τ.
 */
export function settlingTime(tau: number, band: number): number {
  return tau * Math.log(1 / band);
}

/**
 * A periodic two-level program: high for `high` seconds at the start of every `period`.
 *
 * A GPIO blink loop is one of these — set-high, delay, set-low, delay — and so is a PWM
 * output. The interval `[k·period, k·period + high)` is high; the rest of the cycle is low.
 */
export interface SquareProgram {
  readonly period: number;
  readonly high: number;
}

/** True when the program is high at `time`. A zero-width high phase is never high. */
export function squareLevelAt(time: number, program: SquareProgram): boolean {
  const { period, high } = program;
  if (high <= 0) return false;
  if (high >= period) return true;
  const phase = time - Math.floor(time / period) * period;
  return phase < high;
}

/**
 * Below this fraction of a period, two edge times are the same edge.
 *
 * A caller walking a step edge by edge hands back the edge it has just processed and must
 * receive the next one. But `floor(t / period) · period` recomputed from an edge time can land
 * one ulp either side of where it landed the first time, so a bare `>` hands back the same
 * edge a femtosecond later — measured, 10 000 steps of a 0.1 s program produced 2.1 edges per
 * cycle. A part per billion of a period is ten million ulps above that jitter and far below
 * any duty cycle a real program uses.
 */
const SAME_EDGE = 1e-9;

/**
 * The next edge more than a part per billion of a period after `after`, or `Infinity` when
 * the program never changes level.
 */
export function nextSquareEdge(after: number, program: SquareProgram): number {
  const { period, high } = program;
  if (!(high > 0 && high < period)) return Number.POSITIVE_INFINITY;

  const threshold = after + period * SAME_EDGE;
  let base = Math.floor(after / period) * period;
  // A cycle has two edges, so the answer is always among the next few candidates.
  for (let cycle = 0; cycle < 3; cycle += 1) {
    if (base > threshold) return base;
    if (base + high > threshold) return base + high;
    base += period;
  }
  return base;
}
