import {
  findTrigger,
  maximum,
  minimum,
  type SignalBuffer,
  toBaseValue,
  type TraceEnvelope,
} from '@bench/core';

import {
  autoRange,
  HORIZONTAL_DIVISIONS,
  placeRecord,
  type RecordPlacement,
  type TimeAxis,
  trailingWindow,
  type ValueAxis,
  VERTICAL_DIVISIONS,
  type Viewport,
} from './geometry.js';
import type { ScopeSettings } from './scope-settings.js';

/**
 * Acquisition: deciding what the face shows, as a pure function of the record and the controls.
 *
 * This is the part of an oscilloscope that has opinions — where the trigger is, which slice of
 * time is on screen, what scale each channel gets — and none of it needs a canvas. Kept here,
 * it is testable in jsdom; the component that paints a `Frame` is left with nothing to get
 * wrong but the drawing calls.
 *
 * The scope and the logic analyser each acquire from the same record with the same settings,
 * which puts their windows on the same instants — a mixed-signal view, not two unrelated ones.
 */

/** Where the trigger sits across the window. The middle shows what led up to it and what followed. */
export const PRE_TRIGGER = 0.5;

/**
 * - `free`: no trigger source; the newest slice of the record, rolling.
 * - `triggered`: aligned on the most recent qualifying crossing.
 * - `auto`: a trigger is set but did not fire, so the display rolls rather than freezing.
 * - `waiting`: normal mode with no new trigger — the last capture is held.
 * - `empty`: nothing recorded yet.
 */
export type AcquisitionStatus = 'free' | 'triggered' | 'auto' | 'waiting' | 'empty';

export interface FrameTrace {
  readonly envelope: TraceEnvelope;
  /** `undefined` for a logic channel, which has no vertical scale. */
  readonly axis: ValueAxis | undefined;
}

export interface Frame {
  readonly status: AcquisitionStatus;
  readonly window: TimeAxis;
  readonly triggerTime: number | undefined;
  /** The newest sample in the record when the frame was taken. */
  readonly latest: number | undefined;
  readonly placement: RecordPlacement;
  readonly traces: ReadonlyMap<number, FrameTrace>;
  /** The face width the frame was acquired for, so a held frame survives a resize. */
  readonly width: number;
}

/**
 * Autorange with hysteresis. Recomputing the scale from every frame's extremes makes it hop
 * between neighbouring steps whenever a signal hovers near a boundary, and a scale that
 * changes every sixteen milliseconds is unreadable. A fresh autorange always fills at least
 * about 35% of the face, so keeping the previous scale while the signal fits and fills 30%
 * never discards a range the moment it has been chosen.
 */
export function holdAxis(
  previous: ValueAxis | undefined,
  minimum: number,
  maximum: number,
  fixedPerDivision: number | undefined,
): ValueAxis {
  if (!Number.isFinite(minimum) || !Number.isFinite(maximum)) {
    return previous ?? { perDivision: fixedPerDivision ?? 1, centre: 0 };
  }
  const fits = (axis: ValueAxis) => {
    const half = (axis.perDivision * VERTICAL_DIVISIONS) / 2;
    return minimum >= axis.centre - half && maximum <= axis.centre + half;
  };

  if (fixedPerDivision !== undefined) {
    if (previous && previous.perDivision === fixedPerDivision && fits(previous)) return previous;
    const centre = Math.round((minimum + maximum) / 2 / fixedPerDivision) * fixedPerDivision;
    return { perDivision: fixedPerDivision, centre };
  }

  if (previous && fits(previous)) {
    const face = previous.perDivision * VERTICAL_DIVISIONS;
    if (maximum - minimum >= 0.3 * face || maximum === minimum) return previous;
  }
  return autoRange(minimum, maximum);
}

function extremes(envelope: TraceEnvelope): readonly [number, number] {
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const value of envelope.extents) {
    if (Number.isNaN(value)) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return [low, high];
}

export function acquire(input: {
  readonly buffer: SignalBuffer;
  readonly settings: ScopeSettings;
  readonly viewport: Viewport;
  /** Channel indices to capture. */
  readonly channels: readonly number[];
  readonly previous: Frame | undefined;
}): Frame {
  const { buffer, settings, viewport, channels, previous } = input;
  const span = settings.timePerDivision * HORIZONTAL_DIVISIONS;
  const latest = buffer.latestTime();
  const oldest = buffer.timeAt(0);

  const empty = (status: AcquisitionStatus): Frame => ({
    status,
    window: trailingWindow(latest ?? 0, span),
    triggerTime: undefined,
    latest,
    placement: { startX: 0, width: 0, columns: 1 },
    traces: new Map(),
    width: viewport.width,
  });

  if (latest === undefined || oldest === undefined) return empty('empty');

  const { trigger } = settings;
  let window: TimeAxis | undefined;
  let triggerTime: number | undefined;
  let status: AcquisitionStatus = 'free';

  if (trigger.channel !== undefined && trigger.channel < buffer.channels.length) {
    const post = (1 - PRE_TRIGGER) * span;
    const searchEnd = latest - post;
    // Only what is new since the last frame is searched, and at least the newest sweep. Scanning
    // the whole record every frame would cost the full buffer for nothing; scanning only the
    // newest sweep, as this first did, misses any edge that arrived while more than a sweep
    // passed between two frames — a single-step burst of 400 ns against a 200 ns sweep went
    // blind to half of every period, and a counter's carry, landing at the same phase every
    // time, was never caught at all (found in 7b).
    const previousEnd =
      previous?.latest === undefined || previous.latest > latest
        ? Number.POSITIVE_INFINITY
        : previous.latest - post;
    const searchStart = Math.max(oldest, Math.min(searchEnd - span, previousEnd));
    if (searchEnd > oldest) {
      const found = findTrigger(
        buffer,
        { channel: trigger.channel, level: trigger.level, slope: trigger.slope, holdoff: 0 },
        buffer.indexAtOrAfter(searchStart),
        Math.min(buffer.length, buffer.indexAtOrAfter(searchEnd) + 1),
      );
      if (found !== undefined) {
        triggerTime = buffer.timeAt(found);
      }
    }
    if (triggerTime !== undefined) {
      window = { start: triggerTime - PRE_TRIGGER * span, span };
      status = 'triggered';
    } else if (trigger.mode === 'normal') {
      return previous && previous.status !== 'empty'
        ? { ...previous, status: 'waiting' }
        : empty('waiting');
    } else {
      status = 'auto';
    }
  }

  window ??= trailingWindow(latest, span);

  const from = buffer.indexAtOrAfter(window.start);
  const to = Math.min(buffer.length, buffer.indexAtOrAfter(window.start + span) + 1);
  const firstTime = buffer.timeAt(from);
  const lastTime = buffer.timeAt(to - 1);
  if (to <= from || firstTime === undefined || lastTime === undefined) {
    return { ...empty(status), window, triggerTime };
  }

  const placement = placeRecord(firstTime, window, viewport, lastTime);
  const traces = new Map<number, FrameTrace>();

  for (const channel of channels) {
    const spec = buffer.channels[channel];
    if (spec === undefined) continue;
    const envelope = buffer.envelope(channel, from, to, placement.columns);
    if (spec.kind === 'logic') {
      traces.set(channel, { envelope, axis: undefined });
      continue;
    }
    const [low, high] = extremes(envelope);
    traces.set(channel, {
      envelope,
      axis: holdAxis(previous?.traces.get(channel)?.axis, low, high, settings.scales[channel]),
    });
  }

  return {
    status,
    window,
    triggerTime,
    latest,
    placement,
    traces,
    width: viewport.width,
  };
}

/**
 * The level halfway between a channel's extremes across the window — a scope's "set to 50%",
 * and the right place for a trigger nine times out of ten. A logic channel's middle is 0.5.
 */
export function triggerMidpoint(
  buffer: SignalBuffer,
  channel: number,
  window: TimeAxis,
): number | undefined {
  const spec = buffer.channels[channel];
  if (spec === undefined) return undefined;
  if (spec.kind === 'logic') return 0.5;
  const from = buffer.indexAtOrAfter(window.start);
  const to = Math.min(buffer.length, buffer.indexAtOrAfter(window.start + window.span) + 1);
  const low = minimum(buffer, channel, from, to);
  const high = maximum(buffer, channel, from, to);
  if (low === undefined || high === undefined) return undefined;
  return (toBaseValue(low) + toBaseValue(high)) / 2;
}
