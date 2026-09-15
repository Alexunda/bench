import { dimensionsEqual } from '../../quantity/dimension.js';
import { DimensionError } from '../../quantity/errors.js';
import { type Quantity, toBaseValue } from '../../quantity/quantity.js';
import { describeDimension, HERTZ, RATIO } from '../../quantity/units.js';
import { createRng } from '../rng.js';
import type { ChannelSpec, SimModel, SimSeconds } from '../types.js';

/**
 * A sine generator. One channel, no circuit, nothing to solve.
 *
 * This exists to prove the kernel and the scope before any of the three real simulators is
 * written, which is what the brief asks for and is worth the file: everything the scope
 * does is checkable against a signal whose RMS, mean, peak-to-peak and frequency are all
 * known exactly from a textbook.
 *
 * The optional noise term is not decoration either. It is what makes "identical output for
 * identical seeds" a claim with something at stake — without a stochastic term, every model
 * is trivially reproducible and the seeded PRNG is never exercised.
 */

export interface SineOptions {
  readonly amplitude: Quantity;
  readonly frequency: Quantity;
  /** DC offset. Must share the amplitude's dimension. */
  readonly offset?: Quantity;
  /** Radians. Genuinely dimensionless, so genuinely a number. */
  readonly phase?: number;
  /** Standard deviation of a Gaussian noise term. Must share the amplitude's dimension. */
  readonly noise?: Quantity;
  /**
   * Adds a second channel: a logic output, high while the signal is above this threshold.
   *
   * A comparator on a sine is a real bench circuit — a zero-crossing detector — and it is
   * what gives the logic analyser something honest to display before the GPIO and PWM
   * demos exist. It also shows the thing worth showing: the analog trace and the logic
   * trace are the same signal, and the threshold is the only difference between them.
   */
  readonly comparator?: Quantity;
  /** Overrides the default of 64 samples per period. */
  readonly dt?: Quantity;
  readonly id?: string;
  readonly labelKey?: string;
}

/**
 * Samples per period when the caller does not choose a timestep.
 *
 * 64 resolves a sine well enough that the peak is within 0.12% of the true one, which is
 * finer than any readout displays, and coarse enough that a 1 kHz signal costs 64k steps a
 * second rather than millions.
 */
export const DEFAULT_SAMPLES_PER_PERIOD = 64;

export function createSineGenerator(options: SineOptions): SimModel {
  const { amplitude, frequency, phase = 0 } = options;

  const requireSameDimension = (other: Quantity | undefined, name: string): number => {
    if (other === undefined) return 0;
    if (!dimensionsEqual(other.unit.dimension, amplitude.unit.dimension)) {
      throw new DimensionError(
        `Cannot use ${describeDimension(other.unit.dimension)} as a sine ${name} when the amplitude is ${describeDimension(amplitude.unit.dimension)}: different dimensions.`,
      );
    }
    return toBaseValue(other);
  };

  if (!dimensionsEqual(frequency.unit.dimension, HERTZ.dimension)) {
    throw new DimensionError(
      `Cannot use ${describeDimension(frequency.unit.dimension)} as a sine frequency: expected a frequency.`,
    );
  }

  const amplitudeBase = toBaseValue(amplitude);
  const frequencyBase = toBaseValue(frequency);
  const offsetBase = requireSameDimension(options.offset, 'offset');
  const noiseBase = requireSameDimension(options.noise, 'noise');
  const thresholdBase =
    options.comparator === undefined
      ? undefined
      : requireSameDimension(options.comparator, 'comparator');

  if (!Number.isFinite(frequencyBase) || frequencyBase <= 0) {
    throw new RangeError(`sine frequency must be positive, got ${frequencyBase} Hz`);
  }

  const dt: SimSeconds =
    options.dt === undefined
      ? 1 / (frequencyBase * DEFAULT_SAMPLES_PER_PERIOD)
      : toBaseValue(options.dt);

  if (!Number.isFinite(dt) || dt <= 0) {
    throw new RangeError(`sine dt must be positive, got ${dt} s`);
  }

  const channel: ChannelSpec = {
    id: options.id ?? 'sine',
    labelKey: options.labelKey ?? 'sim.channel.sine',
    unit: amplitude.unit,
    trace: 0,
    kind: 'analog',
  };

  const logic: ChannelSpec = {
    id: 'comparator',
    labelKey: 'sim.channel.comparator',
    // A logic level is a state, not a voltage: the threshold has already been applied.
    unit: RATIO,
    trace: 1,
    kind: 'logic',
  };

  const channels = thresholdBase === undefined ? [channel] : [channel, logic];

  const rng = createRng(0);
  let steps = 0;
  let current = 0;

  // Step count times dt, never a running sum: adding 1e-6 to itself a million times is
  // measurably not 1, and the error lands straight in the phase.
  const valueAt = (stepCount: number): number => {
    const t = stepCount * dt;
    const ideal = offsetBase + amplitudeBase * Math.sin(2 * Math.PI * frequencyBase * t + phase);
    return noiseBase === 0 ? ideal : ideal + noiseBase * rng.normal();
  };

  return {
    id: 'sine',
    channels,
    dt,

    reset(seed) {
      rng.reset(seed);
      steps = 0;
      current = valueAt(0);
    },

    step() {
      steps += 1;
      current = valueAt(steps);
    },

    sample(out) {
      out[0] = current;
      if (thresholdBase !== undefined) out[1] = current >= thresholdBase ? 1 : 0;
    },
  };
}
