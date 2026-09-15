import { describe, expect, it } from 'vitest';

import { AMPERE, VOLT } from '../quantity/units.js';
import { expectClose } from '../test-support/close.js';
import { createSignalBuffer } from './buffer.js';
import type { ChannelSpec } from './types.js';

const VOLTAGE: ChannelSpec = {
  id: 'v',
  labelKey: 'sim.channel.voltage',
  unit: VOLT,
  trace: 0,
  kind: 'analog',
};
const CURRENT: ChannelSpec = {
  id: 'i',
  labelKey: 'sim.channel.current',
  unit: AMPERE,
  trace: 1,
  kind: 'analog',
};

const fill = (buffer: ReturnType<typeof createSignalBuffer>, samples: number, dt = 1) => {
  for (let i = 0; i < samples; i += 1) {
    buffer.push(i * dt, [i, i * 10]);
  }
};

describe('signal buffer', () => {
  it.each([
    { capacity: 0, why: 'zero' },
    { capacity: -4, why: 'negative' },
    { capacity: 2.5, why: 'fractional' },
  ])('refuses a $why capacity', ({ capacity }) => {
    expect(() => createSignalBuffer([VOLTAGE], capacity)).toThrow(RangeError);
  });

  it('refuses to exist without a channel', () => {
    expect(() => createSignalBuffer([], 16)).toThrow(RangeError);
  });

  it('starts empty', () => {
    const buffer = createSignalBuffer([VOLTAGE], 8);
    expect(buffer.length).toBe(0);
    expect(buffer.latest(0)).toBeUndefined();
    expect(buffer.latestTime()).toBeUndefined();
    expect(buffer.timeAt(0)).toBeUndefined();
    expect(buffer.rawAt(0, 0)).toBeUndefined();
    expect(buffer.sampleAt(0, 0)).toBeUndefined();
  });

  it('grows to capacity and then stops growing', () => {
    const buffer = createSignalBuffer([VOLTAGE, CURRENT], 4);
    fill(buffer, 3);
    expect(buffer.length).toBe(3);
    fill(buffer, 10);
    expect(buffer.length).toBe(4);
  });

  it('keeps the newest samples once it wraps', () => {
    const buffer = createSignalBuffer([VOLTAGE], 4);
    fill(buffer, 10);
    // Ten pushes into four slots: 6, 7, 8, 9 survive, oldest first.
    expect([0, 1, 2, 3].map((i) => buffer.rawAt(0, i))).toEqual([6, 7, 8, 9]);
    expect([0, 1, 2, 3].map((i) => buffer.timeAt(i))).toEqual([6, 7, 8, 9]);
  });

  it('keeps every channel independent across a wrap', () => {
    const buffer = createSignalBuffer([VOLTAGE, CURRENT], 4);
    fill(buffer, 10);
    expect([0, 1, 2, 3].map((i) => buffer.rawAt(1, i))).toEqual([60, 70, 80, 90]);
  });

  it('clear empties it and lets it refill from the start', () => {
    const buffer = createSignalBuffer([VOLTAGE], 4);
    fill(buffer, 10);
    buffer.clear();
    expect(buffer.length).toBe(0);
    buffer.push(100, [42]);
    expect(buffer.length).toBe(1);
    expect(buffer.rawAt(0, 0)).toBe(42);
    expect(buffer.timeAt(0)).toBe(100);
  });

  it('throws when a push is missing a channel, because that is a caller bug', () => {
    const buffer = createSignalBuffer([VOLTAGE, CURRENT], 4);
    expect(() => buffer.push(0, [1])).toThrow(RangeError);
  });

  it('hands out a Quantity at the boundary, in the channel unit', () => {
    const buffer = createSignalBuffer([VOLTAGE, CURRENT], 4);
    buffer.push(0, [12, 0.5]);
    expect(buffer.sampleAt(0, 0)).toEqual({ value: 12, unit: VOLT });
    expect(buffer.sampleAt(1, 0)).toEqual({ value: 0.5, unit: AMPERE });
    expect(buffer.latest(0)).toEqual({ value: 12, unit: VOLT });
    expect(buffer.latestTime()).toBe(0);
  });

  it.each([
    { index: -1, why: 'before the start' },
    { index: 4, why: 'past the end' },
    { index: 1.5, why: 'not an integer' },
  ])('returns undefined for an index $why', ({ index }) => {
    const buffer = createSignalBuffer([VOLTAGE], 4);
    fill(buffer, 4);
    expect(buffer.rawAt(0, index)).toBeUndefined();
    expect(buffer.timeAt(index)).toBeUndefined();
  });

  it('returns undefined for a channel that does not exist', () => {
    const buffer = createSignalBuffer([VOLTAGE], 4);
    fill(buffer, 2);
    expect(buffer.rawAt(3, 0)).toBeUndefined();
    expect(buffer.sampleAt(3, 0)).toBeUndefined();
    expect(buffer.latest(3)).toBeUndefined();
  });

  describe('indexAtOrAfter', () => {
    it.each([
      { time: 0, expected: 0, why: 'the very first sample' },
      { time: 3, expected: 3, why: 'an exact hit' },
      { time: 3.5, expected: 4, why: 'between two samples' },
      { time: -1, expected: 0, why: 'older than everything' },
      { time: 99, expected: 8, why: 'newer than everything, so past the end' },
    ])('finds $expected for t=$time ($why)', ({ time, expected }) => {
      const buffer = createSignalBuffer([VOLTAGE], 8);
      fill(buffer, 8);
      expect(buffer.indexAtOrAfter(time)).toBe(expected);
    });

    it('still searches correctly after the ring has wrapped', () => {
      const buffer = createSignalBuffer([VOLTAGE], 4);
      fill(buffer, 10); // times 6..9
      expect(buffer.indexAtOrAfter(6)).toBe(0);
      expect(buffer.indexAtOrAfter(8)).toBe(2);
      expect(buffer.indexAtOrAfter(0)).toBe(0);
      expect(buffer.indexAtOrAfter(100)).toBe(4);
    });

    it('returns 0 on an empty buffer', () => {
      expect(createSignalBuffer([VOLTAGE], 4).indexAtOrAfter(5)).toBe(0);
    });
  });

  describe('envelope', () => {
    it('carries the channel unit, so the number never travels alone', () => {
      const buffer = createSignalBuffer([VOLTAGE, CURRENT], 8);
      fill(buffer, 8);
      expect(buffer.envelope(0, 0, 8, 4).unit).toBe(VOLT);
      expect(buffer.envelope(1, 0, 8, 4).unit).toBe(AMPERE);
    });

    it('gives one min/max pair per column', () => {
      const buffer = createSignalBuffer([VOLTAGE], 8);
      fill(buffer, 8); // values 0..7
      const { extents, columns } = buffer.envelope(0, 0, 8, 4);
      expect(columns).toBe(4);
      // Two samples per column: [0,1] [2,3] [4,5] [6,7]
      expect(Array.from(extents)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    });

    it('keeps both extremes of a signal faster than the column pitch', () => {
      // The point of min/max decimation: taking one sample per column would render this
      // as a flat line at whichever phase happened to be sampled.
      const buffer = createSignalBuffer([VOLTAGE], 100);
      for (let i = 0; i < 100; i += 1) buffer.push(i, [i % 2 === 0 ? -1 : 1]);
      const { extents } = buffer.envelope(0, 0, 100, 10);
      for (let column = 0; column < 10; column += 1) {
        expect(extents[column * 2]).toBe(-1);
        expect(extents[column * 2 + 1]).toBe(1);
      }
    });

    it('marks columns with no sample as NaN rather than zero', () => {
      const buffer = createSignalBuffer([VOLTAGE], 8);
      fill(buffer, 2);
      const { extents } = buffer.envelope(0, 0, 2, 8);
      // Two samples spread over eight columns leaves six of them empty. Zero would draw a
      // line through the middle of the screen and look like signal.
      expect(Array.from(extents).filter((value) => Number.isNaN(value)).length).toBe(12);
    });

    it('returns all-NaN for an empty range', () => {
      const buffer = createSignalBuffer([VOLTAGE], 8);
      fill(buffer, 8);
      const { extents } = buffer.envelope(0, 4, 4, 4);
      expect(Array.from(extents).every((value) => Number.isNaN(value))).toBe(true);
    });

    it('clamps a range that runs past the ends', () => {
      const buffer = createSignalBuffer([VOLTAGE], 8);
      fill(buffer, 8);
      const wide = buffer.envelope(0, -50, 500, 2);
      expect(Array.from(wide.extents)).toEqual([0, 3, 4, 7]);
    });

    it('handles a range shorter than the column count without dropping the last sample', () => {
      const buffer = createSignalBuffer([VOLTAGE], 8);
      fill(buffer, 3); // 0, 1, 2
      const { extents } = buffer.envelope(0, 0, 3, 3);
      expect(Array.from(extents)).toEqual([0, 0, 1, 1, 2, 2]);
    });

    it('tracks a falling signal, not just a rising one', () => {
      // Ascending data only ever widens the max, so the min side of each column never
      // updates after the first sample and goes untested.
      const buffer = createSignalBuffer([VOLTAGE], 8);
      [8, 7, 6, 5, 4, 3, 2, 1].forEach((value, index) => buffer.push(index, [value, 0]));
      const { extents } = buffer.envelope(0, 0, 8, 4);
      expect(Array.from(extents)).toEqual([7, 8, 5, 6, 3, 4, 1, 2]);
    });

    it('decimates correctly after a wrap', () => {
      const buffer = createSignalBuffer([VOLTAGE], 4);
      fill(buffer, 10); // 6, 7, 8, 9
      const { extents } = buffer.envelope(0, 0, 4, 2);
      expect(Array.from(extents)).toEqual([6, 7, 8, 9]);
    });

    it.each([
      { columns: 0, why: 'zero' },
      { columns: -3, why: 'negative' },
      { columns: 1.5, why: 'fractional' },
    ])('refuses $why columns', ({ columns }) => {
      const buffer = createSignalBuffer([VOLTAGE], 8);
      fill(buffer, 8);
      expect(() => buffer.envelope(0, 0, 8, columns)).toThrow(RangeError);
    });

    it('refuses a channel that does not exist', () => {
      const buffer = createSignalBuffer([VOLTAGE], 8);
      expect(() => buffer.envelope(9, 0, 8, 4)).toThrow(RangeError);
    });
  });

  it('survives far more pushes than it can hold', () => {
    const buffer = createSignalBuffer([VOLTAGE, CURRENT], 1024);
    for (let i = 0; i < 100_000; i += 1) buffer.push(i * 1e-6, [Math.sin(i), i]);
    expect(buffer.length).toBe(1024);
    expectClose(buffer.timeAt(1023) as number, 99_999e-6, 1e-9);
    expect(buffer.rawAt(1, 1023)).toBe(99_999);
  });
});
