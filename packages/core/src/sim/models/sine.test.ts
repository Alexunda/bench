import { describe, expect, it } from 'vitest';

import { DimensionError } from '../../quantity/errors.js';
import { quantity } from '../../quantity/quantity.js';
import { AMPERE, HERTZ, OHM, RATIO, SECOND, VOLT } from '../../quantity/units.js';
import { expectClose } from '../../test-support/close.js';
import { createSignalBuffer } from '../buffer.js';
import { createEngine } from '../engine.js';
import { dutyCycle, frequency, mean, peakToPeak, rms } from '../measure.js';
import { createSineGenerator } from './sine.js';

const sine = (options: Parameters<typeof createSineGenerator>[0]) => {
  const model = createSineGenerator(options);
  const buffer = createSignalBuffer(model.channels, 1 << 16);
  const engine = createEngine({ model, buffer, seed: 42 });
  return { model, buffer, engine };
};

/** One full period, so every textbook identity holds exactly. */
const runPeriods = (
  options: Parameters<typeof createSineGenerator>[0],
  periods: number,
  hz: number,
) => {
  const built = sine(options);
  const steps = Math.round(periods / (hz * built.model.dt));
  built.engine.advance(steps);
  return built;
};

describe('sine generator', () => {
  it('defaults to 64 samples per period', () => {
    const model = createSineGenerator({
      amplitude: quantity(1, VOLT),
      frequency: quantity(1000, HERTZ),
    });
    expectClose(model.dt, 1 / (1000 * 64), 1e-12);
  });

  it('takes the channel unit from the amplitude, so a current source is legal', () => {
    const model = createSineGenerator({
      amplitude: quantity(2, AMPERE),
      frequency: quantity(50, HERTZ),
    });
    expect(model.channels[0]?.unit).toBe(AMPERE);
    expect(model.channels).toHaveLength(1);
  });

  it.each([
    { steps: 0, expected: 0, why: 't = 0, sin(0)' },
    { steps: 16, expected: 1, why: 'a quarter period, the positive peak' },
    { steps: 32, expected: 0, why: 'half a period, back through zero' },
    { steps: 48, expected: -1, why: 'three quarters, the negative peak' },
    { steps: 64, expected: 0, why: 'a full period, back to the start' },
  ])('after $steps steps the output is $expected V ($why)', ({ steps, expected }) => {
    const { engine, buffer } = sine({
      amplitude: quantity(1, VOLT),
      frequency: quantity(1, HERTZ),
    });
    engine.advance(steps);
    const value = buffer.rawAt(0, steps);
    if (expected === 0) expect(Math.abs(value as number)).toBeLessThan(1e-12);
    else expectClose(value as number, expected, 1e-12);
  });

  it('applies phase, so a cosine is a sine started a quarter turn along', () => {
    const { buffer } = runPeriods(
      { amplitude: quantity(1, VOLT), frequency: quantity(1, HERTZ), phase: Math.PI / 2 },
      1,
      1,
    );
    expectClose(buffer.rawAt(0, 0) as number, 1, 1e-12);
  });

  it('applies a DC offset without touching the amplitude', () => {
    const { buffer } = runPeriods(
      {
        amplitude: quantity(1, VOLT),
        frequency: quantity(1, HERTZ),
        offset: quantity(5, VOLT),
      },
      4,
      1,
    );
    expectClose((mean(buffer, 0) as { value: number }).value, 5, 1e-9);
    expectClose((peakToPeak(buffer, 0) as { value: number }).value, 2, 1e-3);
  });

  it('reads its amplitude and frequency in whatever units they are given in', () => {
    // 1 kHz written as a quantity in hertz, amplitude in volts, dt in seconds.
    const { model } = sine({
      amplitude: quantity(3.3, VOLT),
      frequency: quantity(1000, HERTZ),
      dt: quantity(1e-6, SECOND),
    });
    expect(model.dt).toBe(1e-6);
  });

  describe('against the textbook identities', () => {
    const options = {
      amplitude: quantity(10, VOLT),
      frequency: quantity(50, HERTZ),
    };

    it('has an RMS of A over root two', () => {
      const { buffer } = runPeriods(options, 20, 50);
      expectClose((rms(buffer, 0) as { value: number }).value, 10 / Math.SQRT2, 1e-3);
    });

    it('has a mean of zero over whole periods', () => {
      const { buffer } = runPeriods(options, 20, 50);
      expect(Math.abs((mean(buffer, 0) as { value: number }).value)).toBeLessThan(1e-9);
    });

    it('has a peak-to-peak of twice the amplitude', () => {
      const { buffer } = runPeriods(options, 20, 50);
      expectClose((peakToPeak(buffer, 0) as { value: number }).value, 20, 1e-3);
    });

    it('measures back at the frequency it was asked for', () => {
      const { buffer } = runPeriods(options, 20, 50);
      expectClose((frequency(buffer, 0) as { value: number }).value, 50, 1e-6);
    });

    it('spends half its time above the midpoint', () => {
      const { buffer } = runPeriods(options, 20, 50);
      expectClose((dutyCycle(buffer, 0) as { value: number }).value, 0.5, 0.02);
    });
  });

  describe('noise', () => {
    const noisy = {
      amplitude: quantity(1, VOLT),
      frequency: quantity(50, HERTZ),
      noise: quantity(0.1, VOLT),
      dt: quantity(1e-4, SECOND),
    };

    it('leaves the signal recognisable underneath', () => {
      const { buffer } = runPeriods(noisy, 50, 50);
      // 0.1 V of noise on a 1 V sine: RMS stays near 1/root 2, a little high because noise
      // power adds. sqrt(0.5 + 0.01) = 0.7141.
      expectClose((rms(buffer, 0) as { value: number }).value, Math.sqrt(0.5 + 0.01), 0.02);
    });

    it('is reproducible from the seed', () => {
      const collect = (seed: number) => {
        const model = createSineGenerator(noisy);
        const buffer = createSignalBuffer(model.channels, 4096);
        createEngine({ model, buffer, seed }).advance(1000);
        return Array.from({ length: buffer.length }, (_, i) => buffer.rawAt(0, i));
      };
      expect(collect(3)).toEqual(collect(3));
      expect(collect(3)).not.toEqual(collect(4));
    });

    it('still measures its true frequency through noise that dithers the crossing', () => {
      // The case a plain crossing counter gets wrong. A 50 Hz 10 V sine at dt = 10 us moves
      // about 31 mV per sample near the crossing, so 200 mV of noise sends it back and
      // forth across the midpoint and a naive count reads 335 Hz. Hysteresis rejects it.
      const { buffer } = runPeriods(
        {
          amplitude: quantity(10, VOLT),
          frequency: quantity(50, HERTZ),
          noise: quantity(0.2, VOLT),
          dt: quantity(1e-5, SECOND),
        },
        10,
        50,
      );
      expectClose((frequency(buffer, 0) as { value: number }).value, 50, 0.01);
    });

    it('is actually applied, so a noisy run differs from a clean one', () => {
      const clean = runPeriods({ ...noisy, noise: quantity(0, VOLT) }, 2, 50);
      const dirty = runPeriods(noisy, 2, 50);
      expect(clean.buffer.rawAt(0, 5)).not.toBe(dirty.buffer.rawAt(0, 5));
    });
  });

  describe('comparator channel', () => {
    const withComparator = {
      amplitude: quantity(1, VOLT),
      frequency: quantity(1, HERTZ),
      comparator: quantity(0, VOLT),
    };

    it('is absent unless asked for, so the common case stays one channel', () => {
      const model = createSineGenerator({
        amplitude: quantity(1, VOLT),
        frequency: quantity(1, HERTZ),
      });
      expect(model.channels).toHaveLength(1);
    });

    it('adds a logic channel alongside the analog one', () => {
      const model = createSineGenerator(withComparator);
      expect(model.channels).toHaveLength(2);
      expect(model.channels[1]?.kind).toBe('logic');
      expect(model.channels[1]?.unit).toBe(RATIO);
      expect(model.channels[0]?.kind).toBe('analog');
    });

    it.each([
      { steps: 16, expected: 1, why: 'the positive peak is above the threshold' },
      { steps: 48, expected: 0, why: 'the negative peak is below it' },
    ])('reads $expected after $steps steps ($why)', ({ steps, expected }) => {
      const { engine, buffer } = sine(withComparator);
      engine.advance(steps);
      expect(buffer.rawAt(1, steps)).toBe(expected);
    });

    it('spends half a symmetric cycle high, which is what a zero-crossing detector does', () => {
      const { buffer } = runPeriods(withComparator, 10, 1);
      expectClose((dutyCycle(buffer, 1) as { value: number }).value, 0.5, 0.02);
    });

    it('shifts the duty cycle when the threshold moves off zero', () => {
      // Above half the amplitude a sine spends only a third of its cycle: the crossings sit
      // at 30 and 150 degrees, so 120 of 360 degrees.
      const { buffer } = runPeriods({ ...withComparator, comparator: quantity(0.5, VOLT) }, 10, 1);
      expectClose((dutyCycle(buffer, 1) as { value: number }).value, 1 / 3, 0.02);
    });

    it('refuses a threshold in a different dimension from the amplitude', () => {
      expect(() =>
        createSineGenerator({ ...withComparator, comparator: quantity(1, AMPERE) }),
      ).toThrow(DimensionError);
    });
  });

  describe('rejects what it cannot mean', () => {
    it.each([
      { frequency: quantity(0, HERTZ), why: 'zero' },
      { frequency: quantity(-50, HERTZ), why: 'negative' },
    ])('refuses a $why frequency', ({ frequency: hz }) => {
      expect(() => createSineGenerator({ amplitude: quantity(1, VOLT), frequency: hz })).toThrow(
        RangeError,
      );
    });

    it('refuses a frequency that is not a frequency', () => {
      expect(() =>
        createSineGenerator({ amplitude: quantity(1, VOLT), frequency: quantity(50, OHM) }),
      ).toThrow(DimensionError);
    });

    it.each([{ field: 'offset' as const }, { field: 'noise' as const }])(
      'refuses a $field in a different dimension from the amplitude',
      ({ field }) => {
        expect(() =>
          createSineGenerator({
            amplitude: quantity(1, VOLT),
            frequency: quantity(50, HERTZ),
            [field]: quantity(1, AMPERE),
          }),
        ).toThrow(DimensionError);
      },
    );

    it.each([
      { dt: quantity(0, SECOND), why: 'zero' },
      { dt: quantity(-1e-6, SECOND), why: 'negative' },
    ])('refuses a $why dt', ({ dt }) => {
      expect(() =>
        createSineGenerator({
          amplitude: quantity(1, VOLT),
          frequency: quantity(50, HERTZ),
          dt,
        }),
      ).toThrow(RangeError);
    });
  });
});
