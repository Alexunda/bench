import type { TraceEnvelope } from '@bench/core';

/**
 * Every number the scope needs in order to draw, and not one call to a canvas context.
 *
 * jsdom returns `null` from `canvas.getContext('2d')`, so a component that computes its
 * geometry inline is a component whose geometry cannot be tested. Splitting the arithmetic
 * out means the untestable part is reduced to the `ctx` calls themselves — which are the
 * one part that is hard to get wrong.
 *
 * Everything here is in CSS pixels with the origin at the top left. The component scales
 * the context by the device pixel ratio; nothing in this file knows that ratio exists.
 */

/** A scope face is 10 by 8, and has been since the graticule was etched on glass. */
export const HORIZONTAL_DIVISIONS = 10;
export const VERTICAL_DIVISIONS = 8;

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export interface TimeAxis {
  /** Simulated seconds at the left edge. */
  readonly start: number;
  /** Simulated seconds across the whole width. */
  readonly span: number;
}

export interface ValueAxis {
  /** SI base units per vertical division. */
  readonly perDivision: number;
  /** SI base-unit value at the vertical centre of the face. */
  readonly centre: number;
}

export interface Column {
  readonly x: number;
  /** Smaller y, because the canvas origin is at the top and voltage grows upward. */
  readonly top: number;
  readonly bottom: number;
}

export function timeToX(time: number, axis: TimeAxis, viewport: Viewport): number {
  return ((time - axis.start) / axis.span) * viewport.width;
}

export function xToTime(x: number, axis: TimeAxis, viewport: Viewport): number {
  return axis.start + (x / viewport.width) * axis.span;
}

export function valueToY(value: number, axis: ValueAxis, viewport: Viewport): number {
  const full = axis.perDivision * VERTICAL_DIVISIONS;
  // Screen y grows downward and voltage grows upward, hence the subtraction.
  return viewport.height / 2 - ((value - axis.centre) / full) * viewport.height;
}

export function yToValue(y: number, axis: ValueAxis, viewport: Viewport): number {
  const full = axis.perDivision * VERTICAL_DIVISIONS;
  return axis.centre + ((viewport.height / 2 - y) / viewport.height) * full;
}

/**
 * The next value in the 1-2-5 sequence at or above `rough`.
 *
 * This is the volts-per-division knob on every scope ever made, and the reason a graticule
 * is readable: a division is always a round number, so a reading is counting squares rather
 * than doing arithmetic. Interpolating a "best fit" scale instead would put 3.7 V in a
 * division and make the face useless.
 */
export function niceStep(rough: number): number {
  if (!Number.isFinite(rough) || rough <= 0) return 1;
  const decade = 10 ** Math.floor(Math.log10(rough));
  const normalised = rough / decade;
  const step = normalised <= 1 ? 1 : normalised <= 2 ? 2 : normalised <= 5 ? 5 : 10;
  return step * decade;
}

/**
 * A vertical axis that fits `[min, max]` on the face with a little headroom.
 *
 * The centre is snapped to a whole division so the graticule lines land on round values.
 * Without that, autoscaling produces a face whose lines read 1.37 V, 2.74 V and so on.
 */
export function autoRange(min: number, max: number): ValueAxis {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { perDivision: 1, centre: 0 };

  const span = max - min;
  // A flat signal still needs a scale. One division either side of it is honest and stops
  // a division of zero from dividing by zero downstream.
  const rough = span === 0 ? Math.max(Math.abs(max), 1) / 2 : (span * 1.15) / VERTICAL_DIVISIONS;
  const perDivision = niceStep(rough);
  const centre = Math.round((min + max) / 2 / perDivision) * perDivision;
  return { perDivision, centre };
}

/** A time axis showing the newest `span` seconds, ending at `latest`. */
export function trailingWindow(latest: number, span: number): TimeAxis {
  return { start: latest - span, span };
}

/**
 * Where a record that does not fill the window belongs on the face.
 *
 * `SignalBuffer.envelope` decimates by sample index rather than by time, which is the right
 * choice for it — it has no idea what a face is — but it means a caller handed fewer samples
 * than a full sweep would spread them across the whole width. A quarter-second of run would
 * draw as if it were the entire sweep, and the trace would appear to slow down as the buffer
 * filled.
 *
 * So the caller asks where the oldest sample it has actually falls, decimates into only the
 * columns to the right of that, and draws offset by `startX`. A filling record then arrives
 * at the right with the unrecorded past blank to its left, which is where a scope puts it.
 * Once the buffer covers the window `startX` is zero and this costs nothing.
 */
export interface RecordPlacement {
  readonly startX: number;
  readonly width: number;
  readonly columns: number;
}

export function placeRecord(
  firstTime: number,
  axis: TimeAxis,
  viewport: Viewport,
  /** The newest sample drawn. Defaults to the right-hand edge of the window. */
  lastTime: number = axis.start + axis.span,
): RecordPlacement {
  const clampX = (x: number) => Math.min(viewport.width, Math.max(0, x));
  const startX = clampX(timeToX(firstTime, axis, viewport));
  const endX = Math.max(startX, clampX(timeToX(lastTime, axis, viewport)));
  const width = endX - startX;
  return { startX, width, columns: Math.max(1, Math.round(width)) };
}

/**
 * The next value along the 1-2-5 sequence, up or down — a volts-per-division or time-per-
 * division knob turned one click. A value between two steps goes to the nearer step in the
 * direction asked, so a scale that autoranging left at 0.3 V steps to 0.5 V or 0.2 V.
 */
export function stepScale(value: number, direction: 1 | -1): number {
  if (direction > 0) return niceStep(value * (1 + 1e-4));
  let decade = 10 ** Math.ceil(Math.log10(value));
  for (let i = 0; i < 3; i += 1) {
    for (const digit of [5, 2, 1]) {
      const candidate = digit * decade;
      if (candidate < value * (1 - 1e-4)) return candidate;
    }
    decade /= 10;
  }
  return value / 10;
}

/**
 * The timebases a record can honestly show: from ten samples per division — below which a
 * trace is dots joined by guesswork — to the whole record across the face.
 */
export function timebaseLadder(dt: number, capacity: number): readonly number[] {
  const fastest = niceStep(dt * 10);
  const slowest = (dt * (capacity - 1)) / HORIZONTAL_DIVISIONS;
  const ladder: number[] = [];
  for (let value = fastest; value <= slowest * (1 + 1e-9) && ladder.length < 60;) {
    ladder.push(value);
    value = stepScale(value, 1);
  }
  return ladder.length > 0 ? ladder : [fastest];
}

/** The fastest ladder entry at least as slow as `wanted`, or the slowest there is. */
export function nearestTimebase(ladder: readonly number[], wanted: number): number {
  return (
    ladder.find((value) => value >= wanted * (1 - 1e-6)) ?? ladder[ladder.length - 1] ?? wanted
  );
}

export interface Grid {
  readonly verticals: readonly number[];
  readonly horizontals: readonly number[];
  /** The two centre lines, drawn brighter — a scope's centre cross. */
  readonly centreX: number;
  readonly centreY: number;
}

export function gridGeometry(viewport: Viewport): Grid {
  const verticals = Array.from(
    { length: HORIZONTAL_DIVISIONS + 1 },
    (_, i) => (i / HORIZONTAL_DIVISIONS) * viewport.width,
  );
  const horizontals = Array.from(
    { length: VERTICAL_DIVISIONS + 1 },
    (_, i) => (i / VERTICAL_DIVISIONS) * viewport.height,
  );
  return {
    verticals,
    horizontals,
    centreX: viewport.width / 2,
    centreY: viewport.height / 2,
  };
}

/**
 * A decimated trace turned into one drawable column per pixel.
 *
 * Columns the envelope left empty are dropped rather than drawn at zero: a gap in the
 * record is a gap on the face, not a line through the middle of the screen.
 *
 * A column whose min and max are equal still gets a hairline of height, or a flat signal
 * would draw as nothing at all on a canvas that fills rather than strokes.
 */
export function envelopeColumns(
  envelope: TraceEnvelope,
  axis: ValueAxis,
  viewport: Viewport,
  minimumThickness = 1,
): readonly Column[] {
  const columns: Column[] = [];
  const pitch = viewport.width / envelope.columns;

  for (let i = 0; i < envelope.columns; i += 1) {
    const low = envelope.extents[i * 2];
    const high = envelope.extents[i * 2 + 1];
    if (low === undefined || high === undefined || Number.isNaN(low) || Number.isNaN(high)) {
      continue;
    }

    const top = valueToY(high, axis, viewport);
    const bottom = valueToY(low, axis, viewport);
    const thin = bottom - top < minimumThickness;
    const centre = (top + bottom) / 2;

    columns.push({
      x: i * pitch,
      top: thin ? centre - minimumThickness / 2 : top,
      bottom: thin ? centre + minimumThickness / 2 : bottom,
    });
  }

  return columns;
}

/**
 * Rows for a logic channel's timing diagram.
 *
 * A logic trace is not a waveform: it is a sequence of runs at one level or the other, and
 * drawing it as a polyline through sample points would round off the edges that are the
 * entire point of a timing diagram. Returned as runs, so the component draws square.
 */
export interface LogicRun {
  readonly fromX: number;
  readonly toX: number;
  readonly high: boolean;
}

export function logicRuns(envelope: TraceEnvelope, viewport: Viewport): readonly LogicRun[] {
  const runs: LogicRun[] = [];
  const pitch = viewport.width / envelope.columns;

  for (let i = 0; i < envelope.columns; i += 1) {
    const low = envelope.extents[i * 2];
    const high = envelope.extents[i * 2 + 1];
    if (low === undefined || high === undefined || Number.isNaN(low) || Number.isNaN(high)) {
      continue;
    }

    // A column that caught both levels contains an edge. Calling it high keeps a narrow
    // pulse visible rather than letting decimation swallow it.
    const level = high >= 0.5;
    const previous = runs[runs.length - 1];
    if (previous !== undefined && previous.high === level && previous.toX >= i * pitch - 0.001) {
      runs[runs.length - 1] = { ...previous, toX: (i + 1) * pitch };
    } else {
      runs.push({ fromX: i * pitch, toX: (i + 1) * pitch, high: level });
    }
  }

  return runs;
}

export interface PlotBounds {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
}

/**
 * SVG `points` for a static plot. The edge inspector and the bus V–I chart are drawn once per
 * change rather than per frame, so SVG is the right tool — and this is their only arithmetic.
 */
export function plotPoints(
  xs: readonly number[],
  ys: readonly number[],
  bounds: PlotBounds,
  viewport: Viewport,
): string {
  const xSpan = bounds.xMax - bounds.xMin || 1;
  const ySpan = bounds.yMax - bounds.yMin || 1;
  const points: string[] = [];
  const count = Math.min(xs.length, ys.length);
  for (let i = 0; i < count; i += 1) {
    const x = (((xs[i] as number) - bounds.xMin) / xSpan) * viewport.width;
    const y = viewport.height - (((ys[i] as number) - bounds.yMin) / ySpan) * viewport.height;
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return points.join(' ');
}

/** One value mapped into a plot, for markers and gridlines alongside `plotPoints`. */
export function plotX(value: number, bounds: PlotBounds, viewport: Viewport): number {
  return ((value - bounds.xMin) / (bounds.xMax - bounds.xMin || 1)) * viewport.width;
}

export function plotY(value: number, bounds: PlotBounds, viewport: Viewport): number {
  return (
    viewport.height - ((value - bounds.yMin) / (bounds.yMax - bounds.yMin || 1)) * viewport.height
  );
}
