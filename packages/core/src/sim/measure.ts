import { type Quantity, fromBaseValue, quantity } from '../quantity/quantity.js';
import { HERTZ, RATIO, type Unit } from '../quantity/units.js';
import type { SignalBuffer } from './buffer.js';

/**
 * What the multimeter reads and what the scope prints under its cursors.
 *
 * All of it is pure arithmetic over a window of the buffer, so all of it is here rather
 * than in a component: a measurement is physics, and a canvas is not the place to keep
 * physics. Every function takes a half-open window of logical indices `[from, to)` and
 * returns a `Quantity`, or `undefined` when the window holds nothing to measure.
 *
 * **Levels and differences are not converted the same way.** A level is a point on the
 * scale and picks up the unit's offset; a difference is a span and does not. For volts the
 * two are identical because the offset is zero, but ADR 0005 already established that
 * getting this wrong is how °C quietly produces nonsense, and peak-to-peak is a difference.
 */

const asLevel = (base: number, unit: Unit): Quantity => fromBaseValue(base, unit);
const asDifference = (base: number, unit: Unit): Quantity =>
  quantity(base / unit.toBaseFactor, unit);

interface Range {
  readonly from: number;
  readonly to: number;
  readonly unit: Unit;
}

/**
 * A sample `resolve` has already proven exists.
 *
 * `resolve` validates the channel and clamps the range to the buffer, so inside
 * `[range.from, range.to)` every index is in bounds and `rawAt` never widens to
 * `undefined`. Saying that once here beats a guard in every loop for a case that cannot
 * happen — and a branch no test can reach is a branch that should not be written.
 */
const read = (buffer: SignalBuffer, channel: number, index: number): number =>
  buffer.rawAt(channel, index) as number;

const readTime = (buffer: SignalBuffer, index: number): number => buffer.timeAt(index) as number;

function resolve(
  buffer: SignalBuffer,
  channel: number,
  from: number,
  to: number,
): Range | undefined {
  const spec = buffer.channels[channel];
  if (spec === undefined) return undefined;
  const start = Math.max(0, Math.min(from, buffer.length));
  const end = Math.max(start, Math.min(to, buffer.length));
  if (end - start === 0) return undefined;
  return { from: start, to: end, unit: spec.unit };
}

/** Smallest and largest sample in the window, in SI base units. */
function extremes(
  buffer: SignalBuffer,
  channel: number,
  range: Range,
): { readonly min: number; readonly max: number } {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let i = range.from; i < range.to; i += 1) {
    const value = read(buffer, channel, i);
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return { min, max };
}

export function minimum(
  buffer: SignalBuffer,
  channel: number,
  from = 0,
  to = buffer.length,
): Quantity | undefined {
  const range = resolve(buffer, channel, from, to);
  if (range === undefined) return undefined;
  return asLevel(extremes(buffer, channel, range).min, range.unit);
}

export function maximum(
  buffer: SignalBuffer,
  channel: number,
  from = 0,
  to = buffer.length,
): Quantity | undefined {
  const range = resolve(buffer, channel, from, to);
  if (range === undefined) return undefined;
  return asLevel(extremes(buffer, channel, range).max, range.unit);
}

/** A span, not a level — so no offset is applied. */
export function peakToPeak(
  buffer: SignalBuffer,
  channel: number,
  from = 0,
  to = buffer.length,
): Quantity | undefined {
  const range = resolve(buffer, channel, from, to);
  if (range === undefined) return undefined;
  const { min, max } = extremes(buffer, channel, range);
  return asDifference(max - min, range.unit);
}

/** The DC component: what a multimeter on its DC range reads. */
export function mean(
  buffer: SignalBuffer,
  channel: number,
  from = 0,
  to = buffer.length,
): Quantity | undefined {
  const range = resolve(buffer, channel, from, to);
  if (range === undefined) return undefined;

  let sum = 0;
  for (let i = range.from; i < range.to; i += 1) sum += read(buffer, channel, i);
  return asLevel(sum / (range.to - range.from), range.unit);
}

/**
 * True RMS, including any DC component — the same thing a true-RMS meter reads, and not
 * the same as the AC-coupled reading a cheap meter gives.
 */
export function rms(
  buffer: SignalBuffer,
  channel: number,
  from = 0,
  to = buffer.length,
): Quantity | undefined {
  const range = resolve(buffer, channel, from, to);
  if (range === undefined) return undefined;

  let sumSquares = 0;
  for (let i = range.from; i < range.to; i += 1) {
    const value = read(buffer, channel, i);
    sumSquares += value * value;
  }
  return asLevel(Math.sqrt(sumSquares / (range.to - range.from)), range.unit);
}

/**
 * Fraction of the amplitude the signal must fall back through before another rising
 * crossing counts.
 *
 * Without it, a counter on a noisy signal reads nonsense. Near a zero crossing a 50 Hz
 * 10 V sine sampled at 10 us moves about 31 mV per sample, so 200 mV of noise sends the
 * trace back and forth across the midpoint several times per real crossing — measured, a
 * 50 Hz signal read as 335 Hz. Every frequency counter and every scope has this, and 10%
 * of amplitude rejects far more noise than any signal worth measuring carries.
 */
const HYSTERESIS_FRACTION = 0.1;

/**
 * Frequency from crossings of the signal's own midpoint, with hysteresis.
 *
 * The midpoint rather than zero, so an offset square wave or a rail that never goes
 * negative still measures. Needs at least two crossings in the same direction, which is one
 * full period, and returns `undefined` rather than guessing from less.
 */
export function frequency(
  buffer: SignalBuffer,
  channel: number,
  from = 0,
  to = buffer.length,
): Quantity | undefined {
  const range = resolve(buffer, channel, from, to);
  if (range === undefined) return undefined;

  const { min, max } = extremes(buffer, channel, range);
  // A signal that never varies has no midpoint to cross, so it has no measurable period.
  if (min === max) return undefined;
  const midpoint = (min + max) / 2;

  const hysteresis = (HYSTERESIS_FRACTION * (max - min)) / 2;
  const rearmBelow = midpoint - hysteresis;

  let firstCrossing: number | undefined;
  let lastCrossing: number | undefined;
  let crossings = 0;
  // A crossing only counts once the signal has genuinely been low. Starting armed or not
  // according to the first sample keeps a window that opens mid-rise from double-counting.
  let armed = read(buffer, channel, range.from) < rearmBelow;

  for (let i = range.from + 1; i < range.to; i += 1) {
    const previous = read(buffer, channel, i - 1);
    const current = read(buffer, channel, i);
    if (current < rearmBelow) armed = true;
    if (!armed || !(previous < midpoint && current >= midpoint)) continue;
    armed = false;

    // Linear interpolation between the two samples that straddle the midpoint. Without it
    // the answer is quantised to dt, and at 64 samples per period that is a 1.5% error on
    // a frequency readout, which is visible.
    const previousTime = readTime(buffer, i - 1);
    const currentTime = readTime(buffer, i);
    const fraction = (midpoint - previous) / (current - previous);
    const crossingTime = previousTime + fraction * (currentTime - previousTime);

    firstCrossing ??= crossingTime;
    lastCrossing = crossingTime;
    crossings += 1;
  }

  if (firstCrossing === undefined || lastCrossing === undefined || crossings < 2) return undefined;
  const elapsed = lastCrossing - firstCrossing;
  if (elapsed <= 0) return undefined;
  return quantity((crossings - 1) / elapsed, HERTZ);
}

/**
 * Fraction of the window spent above the midpoint.
 *
 * Defined on samples rather than on measured edges, which is exact for a signal sampled at
 * a fixed dt and is what the PWM demo needs. A dimensionless ratio, not a percentage — the
 * formatter decides how to show it.
 */
export function dutyCycle(
  buffer: SignalBuffer,
  channel: number,
  from = 0,
  to = buffer.length,
): Quantity | undefined {
  const range = resolve(buffer, channel, from, to);
  if (range === undefined) return undefined;

  const { min, max } = extremes(buffer, channel, range);
  // A signal pinned at one level is either fully high or fully low, never half of each.
  if (min === max) return quantity(min > 0 ? 1 : 0, RATIO);
  const midpoint = (min + max) / 2;

  let high = 0;
  for (let i = range.from; i < range.to; i += 1) {
    if (read(buffer, channel, i) >= midpoint) high += 1;
  }
  return quantity(high / (range.to - range.from), RATIO);
}
