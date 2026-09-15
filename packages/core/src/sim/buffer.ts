import { type Quantity, fromBaseValue } from '../quantity/quantity.js';
import type { Unit } from '../quantity/units.js';
import type { ChannelSpec, SimSeconds } from './types.js';

/**
 * The ring buffer every instrument reads from. The scope, the multimeter and the logic
 * analyser are three views of one of these, not three copies of the data.
 *
 * **Storage.** Samples are SI base-unit numbers in a `Float64Array`, with the unit held once
 * per channel on its `ChannelSpec`. Architecture rule 4 says a raw number never crosses a
 * module boundary, and it does not: every reading handed out from here is a `Quantity`, and
 * the one bulk path that is not (`envelope`, which feeds the canvas) carries the unit with
 * it. Storing a `Quantity` per sample would mean an object per channel per step, which at a
 * microsecond `dt` is millions of allocations a second. See ADR 0013.
 *
 * **Layout** is channel-major — all of channel 0, then all of channel 1 — because every
 * read here scans one channel across time, and the alternative strides across the cache.
 *
 * Time must be pushed in increasing order. `indexAtOrAfter` binary-searches on that
 * assumption, and the engine is the only writer.
 */

/**
 * A decimated trace, ready to draw.
 *
 * Min and max per column rather than one sample per column, because naive decimation of a
 * signal faster than the column pitch aliases: a 1 kHz sine drawn at 800 columns over a
 * 1-second window would render as an arbitrary slow wobble instead of a filled band. Real
 * digital scopes draw the envelope for exactly this reason.
 */
export interface TraceEnvelope {
  readonly unit: Unit;
  readonly columns: number;
  /** Interleaved `[min0, max0, min1, max1, ...]` in SI base units. NaN where no sample fell. */
  readonly extents: Float64Array;
}

export interface SignalBuffer {
  readonly channels: readonly ChannelSpec[];
  readonly capacity: number;
  /** How many samples are held right now, at most `capacity`. */
  readonly length: number;
  /** Append one sample per channel, in SI base units, at simulated time `time`. */
  push(time: SimSeconds, values: ArrayLike<number>): void;
  clear(): void;
  /** Simulated time of a logical sample, oldest first. */
  timeAt(index: number): SimSeconds | undefined;
  /** SI base-unit value, for internal and bulk use. Prefer `sampleAt` at a boundary. */
  rawAt(channel: number, index: number): number | undefined;
  sampleAt(channel: number, index: number): Quantity | undefined;
  latest(channel: number): Quantity | undefined;
  latestTime(): SimSeconds | undefined;
  /** Logical index of the first sample at or after `time`; `length` if every sample is older. */
  indexAtOrAfter(time: SimSeconds): number;
  /** Decimate `[fromIndex, toIndex)` of one channel down to `columns` min/max pairs. */
  envelope(channel: number, fromIndex: number, toIndex: number, columns: number): TraceEnvelope;
}

export function createSignalBuffer(
  channels: readonly ChannelSpec[],
  capacity: number,
): SignalBuffer {
  if (!Number.isInteger(capacity) || capacity <= 0) {
    throw new RangeError(`SignalBuffer capacity must be a positive integer, got ${capacity}`);
  }
  if (channels.length === 0) {
    throw new RangeError('SignalBuffer needs at least one channel');
  }

  const channelCount = channels.length;
  const times = new Float64Array(capacity);
  const data = new Float64Array(capacity * channelCount);

  let count = 0;
  /** Physical slot the next push writes to. */
  let write = 0;

  /** Logical index (0 = oldest) to physical slot. Always in range by construction. */
  const physical = (index: number): number => {
    const start = (write - count + capacity) % capacity;
    return (start + index) % capacity;
  };

  const inRange = (index: number): boolean =>
    Number.isInteger(index) && index >= 0 && index < count;

  const channelOf = (channel: number): ChannelSpec | undefined => channels[channel];

  // The slot is computed modulo `capacity` from a bounds-checked logical index, so these
  // reads are always in range. Where a plain `number` is required below, the assertion says
  // so; here the signature already admits `undefined` and no assertion is needed.
  const rawAt = (channel: number, index: number): number | undefined => {
    if (!inRange(index) || channelOf(channel) === undefined) return undefined;
    return data[channel * capacity + physical(index)];
  };

  const timeAt = (index: number): SimSeconds | undefined => {
    if (!inRange(index)) return undefined;
    return times[physical(index)];
  };

  const indexAtOrAfter = (time: SimSeconds): number => {
    let low = 0;
    let high = count;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if ((times[physical(mid)] as number) < time) low = mid + 1;
      else high = mid;
    }
    return low;
  };

  const envelope = (
    channel: number,
    fromIndex: number,
    toIndex: number,
    columns: number,
  ): TraceEnvelope => {
    const spec = channelOf(channel);
    if (spec === undefined) {
      throw new RangeError(`no channel ${channel}; the buffer has ${channelCount}`);
    }
    if (!Number.isInteger(columns) || columns <= 0) {
      throw new RangeError(`columns must be a positive integer, got ${columns}`);
    }

    const extents = new Float64Array(columns * 2).fill(Number.NaN);
    const from = Math.max(0, Math.min(fromIndex, count));
    const to = Math.max(from, Math.min(toIndex, count));
    const span = to - from;
    if (span === 0) return { unit: spec.unit, columns, extents };

    const base = channel * capacity;
    for (let i = from; i < to; i += 1) {
      // Which column this sample lands in. Clamped because the last sample would otherwise
      // land one past the end when i === to - 1 and span divides exactly.
      const column = Math.min(columns - 1, Math.floor(((i - from) * columns) / span));
      const value = data[base + physical(i)] as number;
      const slot = column * 2;
      const currentMin = extents[slot] as number;
      if (Number.isNaN(currentMin)) {
        extents[slot] = value;
        extents[slot + 1] = value;
      } else {
        if (value < currentMin) extents[slot] = value;
        if (value > (extents[slot + 1] as number)) extents[slot + 1] = value;
      }
    }
    return { unit: spec.unit, columns, extents };
  };

  return {
    channels,
    capacity,
    get length() {
      return count;
    },

    push(time, values) {
      if (values.length < channelCount) {
        throw new RangeError(
          `push needs one value per channel: expected ${channelCount}, got ${values.length}`,
        );
      }
      times[write] = time;
      for (let channel = 0; channel < channelCount; channel += 1) {
        data[channel * capacity + write] = values[channel] as number;
      }
      write = (write + 1) % capacity;
      if (count < capacity) count += 1;
    },

    clear() {
      count = 0;
      write = 0;
    },

    timeAt,
    rawAt,

    sampleAt(channel, index) {
      const spec = channelOf(channel);
      const raw = rawAt(channel, index);
      if (spec === undefined || raw === undefined) return undefined;
      return fromBaseValue(raw, spec.unit);
    },

    latest(channel) {
      const spec = channelOf(channel);
      const raw = rawAt(channel, count - 1);
      if (spec === undefined || raw === undefined) return undefined;
      return fromBaseValue(raw, spec.unit);
    },

    latestTime() {
      return timeAt(count - 1);
    },

    indexAtOrAfter,
    envelope,
  };
}
