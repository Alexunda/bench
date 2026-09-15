import { describe, expect, it } from 'vitest';

import { quantity } from '../quantity/quantity.js';
import { HERTZ, SECOND, VOLT } from '../quantity/units.js';
import { expectClose } from '../test-support/close.js';
import { createSignalBuffer, type SignalBuffer } from './buffer.js';
import { createEngine } from './engine.js';
import { createSineGenerator } from './models/sine.js';
import { findTrigger, type TriggerSpec } from './trigger.js';
import type { ChannelSpec } from './types.js';

const CHANNEL: ChannelSpec = {
  id: 'v',
  labelKey: 'sim.channel.voltage',
  unit: VOLT,
  trace: 0,
  kind: 'analog',
};

/** One sample per second, so a logical index and a timestamp are the same number. */
function bufferOf(values: readonly number[]): SignalBuffer {
  const buffer = createSignalBuffer([CHANNEL], Math.max(values.length, 1));
  values.forEach((value, index) => buffer.push(index, [value]));
  return buffer;
}

const spec = (overrides: Partial<TriggerSpec> = {}): TriggerSpec => ({
  channel: 0,
  level: 0,
  slope: 'rising',
  holdoff: 0,
  ...overrides,
});

describe('trigger', () => {
  it('finds a rising crossing', () => {
    // Crosses 0 upwards between index 1 and 2.
    expect(findTrigger(bufferOf([-2, -1, 1, 2]), spec())).toBe(2);
  });

  it('finds a falling crossing', () => {
    expect(findTrigger(bufferOf([2, 1, -1, -2]), spec({ slope: 'falling' }))).toBe(2);
  });

  it('does not fire on the wrong slope', () => {
    expect(findTrigger(bufferOf([-2, -1, 1, 2]), spec({ slope: 'falling' }))).toBeUndefined();
    expect(findTrigger(bufferOf([2, 1, -1, -2]), spec({ slope: 'rising' }))).toBeUndefined();
  });

  it('returns the most recent crossing, not the first', () => {
    // Rising crossings at 2 and 6.
    expect(findTrigger(bufferOf([-1, -1, 1, 1, -1, -1, 1, 1]), spec())).toBe(6);
  });

  it.each([
    { level: 0, expected: 2 },
    { level: 3, expected: 4 },
    { level: 4.5, expected: 5 },
  ])('respects a level of $level', ({ level, expected }) => {
    expect(findTrigger(bufferOf([-1, -1, 1, 2, 3, 5]), spec({ level }))).toBe(expected);
  });

  it('counts a sample landing exactly on the level as a crossing', () => {
    expect(findTrigger(bufferOf([-1, 0, 1]), spec())).toBe(1);
  });

  it('does not fire on a signal that never reaches the level', () => {
    expect(findTrigger(bufferOf([1, 2, 3, 4]), spec({ level: 10 }))).toBeUndefined();
  });

  it('does not fire on a flat signal sitting on the level', () => {
    expect(findTrigger(bufferOf([0, 0, 0, 0]), spec())).toBeUndefined();
  });

  it('returns undefined on an empty buffer', () => {
    expect(findTrigger(bufferOf([]), spec())).toBeUndefined();
  });

  it('returns undefined for a channel that does not exist', () => {
    expect(findTrigger(bufferOf([-1, 1]), spec({ channel: 4 }))).toBeUndefined();
  });

  describe('holdoff', () => {
    // Crossings at 2, 4, 6 and 8 — one every two seconds.
    const burst = () => bufferOf([-1, -1, 1, -1, 1, -1, 1, -1, 1]);

    it('accepts every crossing when it is zero', () => {
      expect(findTrigger(burst(), spec({ holdoff: 0 }))).toBe(8);
    });

    it.each([
      { holdoff: 3, expected: 6, why: 'accepts 2, rejects 4, accepts 6, rejects 8' },
      { holdoff: 5, expected: 8, why: 'accepts 2 and 8' },
      { holdoff: 100, expected: 2, why: 'longer than the window: only the first survives' },
    ])('with holdoff $holdoff the answer is $expected ($why)', ({ holdoff, expected }) => {
      expect(findTrigger(burst(), spec({ holdoff }))).toBe(expected);
    });
  });

  describe('bounded search', () => {
    const values = [-1, -1, 1, -1, 1, -1, 1, -1, 1];

    it('honours an explicit window', () => {
      expect(findTrigger(bufferOf(values), spec(), 0, 5)).toBe(4);
      expect(findTrigger(bufferOf(values), spec(), 5, 9)).toBe(8);
    });

    it('clamps a window that runs past the ends', () => {
      expect(findTrigger(bufferOf(values), spec(), -100, 900)).toBe(8);
    });

    it('never inspects index 0, which has no predecessor to cross from', () => {
      // A buffer that opens above the level must not be read as a crossing.
      expect(findTrigger(bufferOf([1, 2, 3]), spec())).toBeUndefined();
    });

    it('returns undefined for an empty window', () => {
      expect(findTrigger(bufferOf(values), spec(), 4, 4)).toBeUndefined();
    });
  });

  it('holds a sine still: the trigger lands one period apart as the run grows', () => {
    const model = createSineGenerator({
      amplitude: quantity(1, VOLT),
      frequency: quantity(100, HERTZ),
      dt: quantity(1e-5, SECOND),
      // Off the sample grid on purpose. With no phase the crossings land exactly on a
      // sample, where sin() returns +-2e-16 and the sign of the rounding error decides
      // whether the trigger fires at all.
      phase: 0.3,
    });
    const buffer = createSignalBuffer(model.channels, 1 << 14);
    const engine = createEngine({ model, buffer, seed: 0 });

    engine.advance(1000);
    const first = findTrigger(buffer, spec());
    engine.advance(1000);
    const second = findTrigger(buffer, spec());

    expect(first).toBeDefined();
    expect(second).toBeDefined();
    const firstTime = buffer.timeAt(first as number) as number;
    const secondTime = buffer.timeAt(second as number) as number;
    // Both triggers sit at the same point in the cycle, a whole number of 10 ms periods apart.
    const periods = (secondTime - firstTime) / 0.01;
    expectClose(periods, Math.round(periods), 1e-6);
  });
});
