import { describe, expect, it } from 'vitest';

import { AMPERE, DEGREE_CELSIUS, HERTZ, RATIO, VOLT } from '../quantity/units.js';
import { expectClose } from '../test-support/close.js';
import { createSignalBuffer, type SignalBuffer } from './buffer.js';
import { dutyCycle, frequency, maximum, mean, minimum, peakToPeak, rms } from './measure.js';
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

/** `dt` seconds apart, so timestamps are predictable. */
function bufferOf(values: readonly number[], dt = 1, channels = [VOLTAGE]): SignalBuffer {
  const buffer = createSignalBuffer(channels, Math.max(values.length, 1));
  values.forEach((value, index) => buffer.push(index * dt, [value, value]));
  return buffer;
}

const valueOf = (q: { readonly value: number } | undefined): number =>
  (q as { value: number }).value;

/** n samples of one period of a sine, which is where the textbook identities live. */
const sineSamples = (amplitude: number, n: number, offset = 0): number[] =>
  Array.from({ length: n }, (_, i) => offset + amplitude * Math.sin((2 * Math.PI * i) / n));

describe('measurements', () => {
  describe('level and span', () => {
    const buffer = () => bufferOf([-3, -1, 0, 2, 7, 4]);

    it.each([
      { name: 'minimum', measure: minimum, expected: -3 },
      { name: 'maximum', measure: maximum, expected: 7 },
      { name: 'peakToPeak', measure: peakToPeak, expected: 10 },
      { name: 'mean', measure: mean, expected: 1.5 },
    ])('$name is $expected', ({ measure, expected }) => {
      expectClose(valueOf(measure(buffer(), 0)), expected, 1e-12);
    });

    it('reports in the channel unit', () => {
      const two = bufferOf([1, 2, 3], 1, [VOLTAGE, CURRENT]);
      expect(minimum(two, 0)?.unit).toBe(VOLT);
      expect(minimum(two, 1)?.unit).toBe(AMPERE);
      expect(rms(two, 1)?.unit).toBe(AMPERE);
    });

    it('treats peak-to-peak as a span, not a level', () => {
      // ADR 0005: °C is an interval scale. A 10-degree swing is 10 K wide wherever it sits,
      // and adding the 273.15 offset to a difference would make it 283.15.
      const celsius: ChannelSpec = { ...VOLTAGE, unit: DEGREE_CELSIUS };
      const buffer = createSignalBuffer([celsius], 4);
      // Base units are kelvin: 20 °C and 30 °C.
      [293.15, 303.15].forEach((value, index) => buffer.push(index, [value]));
      expectClose(valueOf(peakToPeak(buffer, 0)), 10, 1e-9);
      // The levels themselves do carry the offset.
      expectClose(valueOf(minimum(buffer, 0)), 20, 1e-9);
      expectClose(valueOf(maximum(buffer, 0)), 30, 1e-9);
    });
  });

  describe('rms', () => {
    it.each([
      { values: [5, 5, 5, 5], expected: 5, why: 'DC reads as its own value' },
      { values: [-5, -5, -5], expected: 5, why: 'RMS is never negative' },
      { values: [3, -4], expected: Math.sqrt(12.5), why: 'root of the mean square' },
      { values: [1, -1, 1, -1], expected: 1, why: 'a square wave reads its amplitude' },
    ])('$why', ({ values, expected }) => {
      expectClose(valueOf(rms(bufferOf(values), 0)), expected, 1e-12);
    });

    it('reads a sine as its amplitude over root two', () => {
      expectClose(valueOf(rms(bufferOf(sineSamples(10, 1000)), 0)), 10 / Math.SQRT2, 1e-6);
    });

    it('includes the DC component, as a true-RMS meter does', () => {
      // A 1 V sine on 3 V of DC: sqrt(3^2 + (1/sqrt2)^2) = sqrt(9.5).
      expectClose(valueOf(rms(bufferOf(sineSamples(1, 1000, 3)), 0)), Math.sqrt(9.5), 1e-6);
    });
  });

  describe('frequency', () => {
    it.each([
      { periods: 2, dt: 0.001, n: 100 },
      { periods: 5, dt: 0.0001, n: 40 },
      { periods: 10, dt: 0.01, n: 64 },
    ])('measures $periods periods sampled $n per period', ({ periods, dt, n }) => {
      const values: number[] = [];
      for (let p = 0; p < periods; p += 1) values.push(...sineSamples(1, n));
      values.push(values[0] as number);
      const expected = 1 / (n * dt);
      expectClose(valueOf(frequency(bufferOf(values, dt), 0)), expected, 1e-6);
    });

    it('is in hertz', () => {
      // Two periods plus the closing sample. Two periods alone contain only one rising
      // crossing, and one crossing is not a period.
      const values = [...sineSamples(1, 64), ...sineSamples(1, 64), 0];
      expect(frequency(bufferOf(values, 0.001), 0)?.unit).toBe(HERTZ);
    });

    it('measures an offset square wave, because it crosses its own midpoint', () => {
      // Never goes negative: a zero-crossing detector would find nothing.
      const values = [3, 3, 5, 5, 3, 3, 5, 5, 3, 3, 5, 5, 3];
      expectClose(valueOf(frequency(bufferOf(values, 0.25), 0)), 1, 1e-9);
    });

    it.each([
      { values: [1, 1, 1, 1], why: 'a flat line has no midpoint to cross' },
      { values: [0, 1, 2, 3], why: 'a ramp crosses once, which is not a period' },
      { values: [], why: 'nothing at all' },
    ])('returns undefined for $why', ({ values }) => {
      expect(frequency(bufferOf(values), 0)).toBeUndefined();
    });

    it('refuses to divide by zero when every sample shares a timestamp', () => {
      // The buffer documents that time must increase, but nothing enforces it. Two
      // crossings at the same instant would otherwise read as a frequency of Infinity.
      expect(frequency(bufferOf([-1, 1, -1, 1], 0), 0)).toBeUndefined();
    });

    it('interpolates between samples rather than quantising to dt', () => {
      // 64 samples per period quantises to 1.5%; the interpolated answer is far better.
      const values = [...sineSamples(1, 64), ...sineSamples(1, 64), 0];
      const measured = valueOf(frequency(bufferOf(values, 1 / 64), 0));
      expectClose(measured, 1, 1e-9);
    });
  });

  describe('dutyCycle', () => {
    it.each([
      { values: [0, 0, 1, 1], expected: 0.5, why: 'a square wave' },
      { values: [0, 0, 0, 1], expected: 0.25, why: 'a quarter' },
      { values: [0, 1, 1, 1], expected: 0.75, why: 'three quarters' },
    ])('$why is $expected', ({ values, expected }) => {
      expectClose(valueOf(dutyCycle(bufferOf(values), 0)), expected, 1e-12);
    });

    it.each([
      { values: [1, 1, 1], expected: 1, why: 'stuck high' },
      { values: [0, 0, 0], expected: 0, why: 'stuck low' },
    ])('reads a constant signal as $expected ($why)', ({ values, expected }) => {
      expectClose(valueOf(dutyCycle(bufferOf(values), 0)), expected, 1e-12);
    });

    it('is a dimensionless ratio, not a percentage', () => {
      expect(dutyCycle(bufferOf([0, 1]), 0)?.unit).toBe(RATIO);
    });

    it('works on a signal that never reaches zero', () => {
      // 3.3 V logic swinging between 1 V and 3 V still has a duty cycle.
      expectClose(valueOf(dutyCycle(bufferOf([1, 1, 1, 3]), 0)), 0.25, 1e-12);
    });
  });

  describe('windows', () => {
    const buffer = () => bufferOf([0, 10, 20, 30, 40, 50]);

    it('measures only the requested range', () => {
      expectClose(valueOf(mean(buffer(), 0, 0, 3)), 10, 1e-12);
      expectClose(valueOf(mean(buffer(), 0, 3, 6)), 40, 1e-12);
    });

    it('clamps a range that runs past the ends', () => {
      expectClose(valueOf(mean(buffer(), 0, -100, 900)), 25, 1e-12);
    });

    it.each([
      { name: 'minimum', measure: minimum },
      { name: 'maximum', measure: maximum },
      { name: 'peakToPeak', measure: peakToPeak },
      { name: 'mean', measure: mean },
      { name: 'rms', measure: rms },
      { name: 'frequency', measure: frequency },
      { name: 'dutyCycle', measure: dutyCycle },
    ])('$name returns undefined for an empty window', ({ measure }) => {
      expect(measure(buffer(), 0, 2, 2)).toBeUndefined();
    });

    it.each([
      { name: 'minimum', measure: minimum },
      { name: 'maximum', measure: maximum },
      { name: 'peakToPeak', measure: peakToPeak },
      { name: 'mean', measure: mean },
      { name: 'rms', measure: rms },
      { name: 'frequency', measure: frequency },
      { name: 'dutyCycle', measure: dutyCycle },
    ])('$name returns undefined for a channel that does not exist', ({ measure }) => {
      expect(measure(buffer(), 7)).toBeUndefined();
    });

    it.each([
      { name: 'minimum', measure: minimum },
      { name: 'rms', measure: rms },
      { name: 'dutyCycle', measure: dutyCycle },
    ])('$name returns undefined on an empty buffer', ({ measure }) => {
      expect(measure(bufferOf([]), 0)).toBeUndefined();
    });
  });
});
