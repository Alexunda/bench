import { niceStep } from '../sim/geometry.js';

/**
 * The arithmetic behind a static chart — a Bode plot, a charging curve, a power-transfer curve —
 * kept out of the components so it can be tested (jsdom renders SVG but measures nothing).
 *
 * Values are plain numbers in whatever unit the chart's axis is in — hertz, volts, degrees of
 * phase — and the components format tick labels through core, never themselves.
 */

/** `-0` prints as "-0" on an axis, which reads as a bug. */
function clean(value: number): number {
  return value === 0 ? 0 : value;
}

export type AxisScale = 'linear' | 'log';

export interface Axis {
  readonly scale: AxisScale;
  readonly min: number;
  readonly max: number;
}

function position(value: number, scale: AxisScale): number {
  return scale === 'log' ? Math.log10(value) : value;
}

/** How far along an axis `length` pixels long a value sits, from its low end. */
export function along(value: number, axis: Axis, length: number): number {
  const low = position(axis.min, axis.scale);
  const high = position(axis.max, axis.scale);
  return ((position(value, axis.scale) - low) / (high - low || 1)) * length;
}

/** Whole decades covering both values, so a log axis starts and ends on a gridline. */
export function decadesAround(low: number, high: number): Axis {
  const from = Math.floor(Math.log10(Math.min(low, high)));
  const to = Math.ceil(Math.log10(Math.max(low, high)));
  return { scale: 'log', min: 10 ** from, max: 10 ** Math.max(to, from + 1) };
}

/** Every power of ten on a log axis: the gridlines of a Bode plot. */
export function decadeTicks(axis: Axis): readonly number[] {
  const ticks: number[] = [];
  const from = Math.ceil(Math.log10(axis.min) - 1e-9);
  const to = Math.floor(Math.log10(axis.max) + 1e-9);
  for (let exponent = from; exponent <= to; exponent += 1) ticks.push(10 ** exponent);
  return ticks;
}

/**
 * A linear axis that fits `values` and ends on round numbers.
 *
 * A flat set — a square wave's RMS and peak are the same number — still needs a span, so one
 * that has none gets a unit either side, or half of itself.
 */
export function fitLinear(values: readonly number[], count = 5): Axis {
  const finite = values.filter(Number.isFinite);
  if (finite.length === 0) return { scale: 'linear', min: 0, max: 1 };

  let low = Math.min(...finite);
  let high = Math.max(...finite);
  if (low === high) {
    const pad = Math.abs(low) / 2 || 1;
    low -= pad;
    high += pad;
  }
  const step = niceStep((high - low) / count);
  return {
    scale: 'linear',
    min: clean(Math.floor(low / step + 1e-9) * step),
    max: clean(Math.ceil(high / step - 1e-9) * step),
  };
}

/** Round-numbered ticks across a linear axis, on the same 1-2-5 steps as a scope knob. */
export function linearTicks(axis: Axis, count = 5): readonly number[] {
  const step = niceStep((axis.max - axis.min) / count);
  const ticks: number[] = [];
  const first = Math.ceil(axis.min / step - 1e-9);
  const last = Math.floor(axis.max / step + 1e-9);
  // Multiplying out each tick, rather than adding the step repeatedly, keeps 0.1 + 0.2 away.
  for (let index = first; index <= last; index += 1) ticks.push(clean(index * step));
  return ticks;
}

export function ticksFor(axis: Axis, count = 5): readonly number[] {
  return axis.scale === 'log' ? decadeTicks(axis) : linearTicks(axis, count);
}

/**
 * SVG `points` for a series, in a box `width` by `height` with y growing upward.
 *
 * A point the relations could not reach — the gain past a filter that cannot pass it, a time
 * that never arrives — is left out rather than drawn at zero.
 */
export function seriesPoints(
  xs: readonly number[],
  ys: readonly number[],
  x: Axis,
  y: Axis,
  box: { readonly width: number; readonly height: number },
): string {
  const points: string[] = [];
  const count = Math.min(xs.length, ys.length);
  for (let index = 0; index < count; index += 1) {
    const xValue = xs[index] as number;
    const yValue = ys[index] as number;
    if (!Number.isFinite(xValue) || !Number.isFinite(yValue)) continue;
    if (x.scale === 'log' && xValue <= 0) continue;
    const px = along(xValue, x, box.width);
    const py = box.height - along(yValue, y, box.height);
    points.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }
  return points.join(' ');
}

/**
 * A Bode plot's frequency axis: `decades` either side of the corner in whole decades, widened
 * to take in the frequency being asked about if it lies further out.
 */
export function aroundCorner(corner: number, asked: number | undefined, decades = 3): Axis {
  const reach = 10 ** decades;
  const f = asked !== undefined && asked > 0 ? asked : corner;
  return decadesAround(Math.min(corner / reach, f), Math.max(corner * reach, f));
}

/**
 * How many time constants a step-response chart spans: five, the conventional "settled", or
 * enough to show the instant asked about with a little room after it — but no more than twenty,
 * past which the curve is a flat line and the interesting part a sliver at the left.
 */
export function stepSpan(tau: number, at: number | undefined): number {
  const needed = at !== undefined && at > 0 ? (at / tau) * 1.1 : 0;
  return Math.min(20, Math.max(5, needed));
}

/**
 * Label every how-many-th tick so that labels do not run into each other: every gridline stays,
 * but on a phone seven decades of frequency are 40 px apart and "100 kHz" is wider than that.
 */
export function labelEvery(ticks: number, length: number, room = 52): number {
  if (ticks < 2) return 1;
  return Math.max(1, Math.ceil(room / (length / (ticks - 1))));
}
