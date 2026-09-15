import { HERTZ, type Quantity, quantity, SECOND, type SignalBuffer } from '@bench/core';

import type { Frame } from './acquire.js';
import { HORIZONTAL_DIVISIONS, xToTime } from './geometry.js';

/**
 * The scope's cursor: a vertical line the user places, and what the record holds under it.
 *
 * Two cursors measure the thing a timing diagram is for — how long something took. Pin one,
 * move the other, and the difference is a pulse width or a period; its reciprocal is a
 * frequency. All of that is arithmetic, so it lives here rather than in the component.
 */

export interface CursorReading {
  /** Relative to the trigger when there is one, otherwise to the newest sample, so 0 is "now". */
  readonly time: Quantity;
  readonly delta: Quantity | undefined;
  readonly frequency: Quantity | undefined;
  /** By channel index. `undefined` where the sample has already left the record. */
  readonly values: ReadonlyMap<number, Quantity | undefined>;
}

export function readCursor(input: {
  readonly frame: Frame;
  readonly buffer: SignalBuffer;
  readonly dt: number;
  readonly x: number;
  readonly pinnedX: number | undefined;
  readonly width: number;
  readonly channels: readonly number[];
}): CursorReading | undefined {
  const { frame, buffer, dt, x, pinnedX, width, channels } = input;
  if (frame.status === 'empty' || width <= 0) return undefined;

  const face = { width, height: 0 };
  const at = xToTime(x, frame.window, face);
  const reference = frame.triggerTime ?? frame.latest ?? 0;

  let delta: Quantity | undefined;
  let frequency: Quantity | undefined;
  if (pinnedX !== undefined) {
    const span = Math.abs(at - xToTime(pinnedX, frame.window, face));
    delta = quantity(span, SECOND);
    frequency = span > 0 ? quantity(1 / span, HERTZ) : undefined;
  }

  const index = buffer.indexAtOrAfter(at);
  const sampleTime = buffer.timeAt(index);
  const present = sampleTime !== undefined && sampleTime - at <= dt;
  const values = new Map<number, Quantity | undefined>();
  for (const channel of channels) {
    values.set(channel, present ? buffer.sampleAt(channel, index) : undefined);
  }

  return { time: quantity(at - reference, SECOND), delta, frequency, values };
}

/**
 * Keyboard control, because the whole app has to work without a mouse. Arrows move a pixel,
 * shift-arrows a division, Home and End jump to the edges. `undefined` means "clear it".
 */
export function moveCursor(
  x: number | undefined,
  key: string,
  shift: boolean,
  width: number,
): number | undefined {
  if (key === 'Escape') return undefined;
  const current = x ?? width / 2;
  const stride = shift ? width / HORIZONTAL_DIVISIONS : 1;
  const clamp = (value: number) => Math.min(width, Math.max(0, value));
  switch (key) {
    case 'ArrowLeft':
      return clamp(current - stride);
    case 'ArrowRight':
      return clamp(current + stride);
    case 'Home':
      return 0;
    case 'End':
      return width;
    default:
      return current;
  }
}
