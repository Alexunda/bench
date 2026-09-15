import { describe, expect, it } from 'vitest';

import { quantity } from '../quantity/quantity.js';
import { HERTZ, SECOND, VOLT } from '../quantity/units.js';
import { expectClose } from '../test-support/close.js';
import { createSignalBuffer } from './buffer.js';
import { createEngine, DEFAULT_TRANSPORT, type TransportState } from './engine.js';
import { createSineGenerator } from './models/sine.js';
import type { ChannelSpec, SimModel } from './types.js';

const CHANNEL: ChannelSpec = {
  id: 'ramp',
  labelKey: 'sim.channel.ramp',
  unit: VOLT,
  trace: 0,
  kind: 'analog',
};

/** Counts steps. Trivial physics on purpose: this test is about the loop, not the model. */
function createRamp(dt = 0.001): SimModel {
  let value = 0;
  return {
    id: 'ramp',
    channels: [CHANNEL],
    dt,
    reset() {
      value = 0;
    },
    step() {
      value += 1;
    },
    sample(out) {
      out[0] = value;
    },
  };
}

const playing = (speed = 1): TransportState => ({ playing: true, speed });

function build(model: SimModel = createRamp(), capacity = 4096) {
  const buffer = createSignalBuffer(model.channels, capacity);
  return { buffer, engine: createEngine({ model, buffer, seed: 1 }) };
}

describe('engine', () => {
  it('starts at t = 0 with the initial sample already in the buffer', () => {
    const { engine, buffer } = build();
    expect(engine.time).toBe(0);
    expect(engine.steps).toBe(0);
    // An instrument has something to show before anything is stepped.
    expect(buffer.length).toBe(1);
    expect(buffer.rawAt(0, 0)).toBe(0);
    expect(buffer.timeAt(0)).toBe(0);
  });

  it.each([
    { steps: 1, why: 'one step' },
    { steps: 10, why: 'ten' },
    { steps: 1000, why: 'a thousand' },
  ])('advance($steps) takes exactly that many steps ($why)', ({ steps }) => {
    const { engine, buffer } = build();
    engine.advance(steps);
    expect(engine.steps).toBe(steps);
    expect(buffer.length).toBe(steps + 1);
    expect(buffer.rawAt(0, steps)).toBe(steps);
  });

  it('stores sample k at exactly t = k * dt, with no accumulated drift', () => {
    const { engine, buffer } = build(createRamp(1e-6));
    engine.advance(1_000_000);
    // A running `time += dt` would be off by ~1e-10 here. Multiplying is exact.
    expect(engine.time).toBe(1);
    expectClose(buffer.latestTime() as number, 1, 1e-15);
  });

  it('reset returns to t = 0 and reseeds', () => {
    const { engine, buffer } = build();
    engine.advance(50);
    engine.reset(9);
    expect(engine.time).toBe(0);
    expect(engine.steps).toBe(0);
    expect(engine.seed).toBe(9);
    expect(buffer.length).toBe(1);
  });

  it('reset without a seed keeps the current one', () => {
    const { engine } = build();
    engine.reset();
    expect(engine.seed).toBe(1);
  });

  it.each([
    { dt: 0, why: 'zero' },
    { dt: -1e-6, why: 'negative' },
    { dt: Number.NaN, why: 'not a number' },
  ])('refuses a model with a $why dt', ({ dt }) => {
    const model = { ...createRamp(), dt };
    const buffer = createSignalBuffer(model.channels, 16);
    expect(() => createEngine({ model, buffer })).toThrow(RangeError);
  });

  it('refuses a buffer whose channels do not match the model', () => {
    const model = createRamp();
    const buffer = createSignalBuffer([CHANNEL, { ...CHANNEL, id: 'extra', trace: 1 }], 16);
    expect(() => createEngine({ model, buffer })).toThrow(RangeError);
  });

  describe('determinism', () => {
    const sine = () =>
      createSineGenerator({
        amplitude: quantity(1, VOLT),
        frequency: quantity(50, HERTZ),
        noise: quantity(0.05, VOLT),
        dt: quantity(1e-4, SECOND),
      });

    it('gives byte-identical samples for the same seed and step count', () => {
      const run = (seed: number) => {
        const model = sine();
        const buffer = createSignalBuffer(model.channels, 2048);
        createEngine({ model, buffer, seed }).advance(2000);
        return Array.from({ length: buffer.length }, (_, i) => buffer.rawAt(0, i));
      };
      expect(run(1234)).toEqual(run(1234));
    });

    it('gives different samples for a different seed, so the seed is really in play', () => {
      const run = (seed: number) => {
        const model = sine();
        const buffer = createSignalBuffer(model.channels, 2048);
        createEngine({ model, buffer, seed }).advance(2000);
        return Array.from({ length: buffer.length }, (_, i) => buffer.rawAt(0, i));
      };
      expect(run(1)).not.toEqual(run(2));
    });

    it('replays identically after a reset to the same seed', () => {
      const model = sine();
      const buffer = createSignalBuffer(model.channels, 2048);
      const engine = createEngine({ model, buffer, seed: 77 });
      engine.advance(500);
      const first = Array.from({ length: buffer.length }, (_, i) => buffer.rawAt(0, i));
      engine.reset(77);
      engine.advance(500);
      expect(Array.from({ length: buffer.length }, (_, i) => buffer.rawAt(0, i))).toEqual(first);
    });

    it('does not care how the steps were divided up', () => {
      const collect = (chunks: readonly number[]) => {
        const model = sine();
        const buffer = createSignalBuffer(model.channels, 2048);
        const engine = createEngine({ model, buffer, seed: 5 });
        for (const chunk of chunks) engine.advance(chunk);
        return Array.from({ length: buffer.length }, (_, i) => buffer.rawAt(0, i));
      };
      // 1000 steps is 1000 steps whether the driver delivered them in one frame or fifty.
      expect(collect([1000])).toEqual(collect([1, 9, 490, 500]));
    });
  });

  describe('advanceByWallTime', () => {
    it('does nothing while paused', () => {
      const { engine } = build();
      expect(engine.advanceByWallTime(1, DEFAULT_TRANSPORT, 10_000)).toBe(0);
      expect(engine.steps).toBe(0);
    });

    it.each([
      { wall: 0, why: 'zero' },
      { wall: -0.016, why: 'negative, as a clock going backwards would give' },
      { wall: Number.NaN, why: 'not a number' },
      { wall: Number.POSITIVE_INFINITY, why: 'infinite' },
    ])('ignores a $why elapsed time', ({ wall }) => {
      const { engine } = build();
      expect(engine.advanceByWallTime(wall, playing(), 10_000)).toBe(0);
      expect(engine.steps).toBe(0);
    });

    it('converts wall seconds to steps at 1x', () => {
      const { engine } = build(createRamp(0.001));
      // One 16 ms frame at dt = 1 ms is 16 steps.
      expect(engine.advanceByWallTime(0.016, playing(), 10_000)).toBe(16);
      expectClose(engine.time, 0.016, 1e-12);
    });

    it('carries the leftover fraction into the next call rather than losing it', () => {
      const { engine } = build(createRamp(0.001));
      // 0.0015 s buys one whole step and half of another.
      expect(engine.advanceByWallTime(0.0015, playing(), 10_000)).toBe(1);
      expect(engine.advanceByWallTime(0.0015, playing(), 10_000)).toBe(2);
      expect(engine.steps).toBe(3);
    });

    it.each([
      { speed: 0.001, expected: 0, why: 'slow motion buys less than one step' },
      { speed: 1, expected: 16, why: 'real time' },
      { speed: 10, expected: 160, why: 'fast forward' },
    ])('at speed $speed a 16 ms frame is $expected steps ($why)', ({ speed, expected }) => {
      const { engine } = build(createRamp(0.001));
      expect(engine.advanceByWallTime(0.016, playing(speed), 10_000)).toBe(expected);
    });

    it('slow motion still accumulates, so a microsecond edge does eventually advance', () => {
      const { engine } = build(createRamp(1e-6));
      // At 0.001x, a 16 ms frame buys 16 us of simulated time: 16 steps of 1 us.
      expect(engine.advanceByWallTime(0.016, playing(0.001), 10_000)).toBe(16);
    });

    it('clamps to maxSteps rather than trying to catch up', () => {
      const { engine } = build(createRamp(1e-6));
      // A whole second at 1 us per step would be a million steps in one frame.
      expect(engine.advanceByWallTime(1, playing(), 5000)).toBe(5000);
      expect(engine.steps).toBe(5000);
    });

    it('drops the unpayable debt, so one slow frame does not spiral', () => {
      const { engine } = build(createRamp(1e-6));
      engine.advanceByWallTime(1, playing(), 5000);
      // The dropped second is gone. This frame is worth 1000 steps and gets exactly that;
      // had the shortfall been carried, the accumulator would still owe most of a second
      // and this call would clamp at 5000 all over again — and so would the next one.
      expect(engine.advanceByWallTime(0.001, playing(), 5000)).toBe(1000);
    });
  });

  it('exposes the model and buffer it was built with', () => {
    const model = createRamp();
    const buffer = createSignalBuffer(model.channels, 16);
    const engine = createEngine({ model, buffer });
    expect(engine.model).toBe(model);
    expect(engine.buffer).toBe(buffer);
    expect(engine.seed).toBe(0);
  });
});
