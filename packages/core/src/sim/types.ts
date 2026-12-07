import type { Unit } from '../quantity/units.js';

/**
 * The shapes the simulation kernel is built from.
 *
 * Declaration-only, like `relations/types.ts`, and excluded from coverage for the same
 * reason: there is nothing here to execute.
 */

/**
 * Simulated seconds. Never wall-clock seconds.
 *
 * The distinction is the single most important thing in this module. A GPIO edge is
 * microseconds long and PWM ripple needs sub-microsecond resolution, so running those
 * models at 1x real time would be on the order of 10^6 steps per second — which is not
 * going to happen in a browser. Simulated time is therefore its own axis: each model
 * declares the `dt` its physics needs, and the transport's speed multiplier maps wall
 * time onto simulated time, slow motion included.
 */
export type SimSeconds = number;

/** Which of the four reserved scope-trace colours a channel draws in (ADR 0010). */
export type TraceIndex = 0 | 1 | 2 | 3;

/**
 * What a channel draws in: one of the four trace colours, or `reference` — the face's own ink,
 * for the stimulus every other row is measured against. A counter's clock is that, and with it in
 * ink a 4-bit counter's four outputs keep the four colours to themselves (ADR 0022: the one shared
 * type 7b widened, deliberately).
 */
export type TraceColour = TraceIndex | 'reference';

/**
 * One signal a model produces.
 *
 * The unit lives here rather than on every sample. That is the whole of the storage
 * decision: samples are SI base-unit numbers in a typed array, and this spec is what
 * turns one back into a `Quantity` when something actually reads it. See ADR 0013.
 */
export interface ChannelSpec {
  readonly id: string;
  /** Locale key for the channel's label. Channels are named in the dictionaries. */
  readonly labelKey: string;
  /** The unit a sample on this channel is expressed in once it is read out. */
  readonly unit: Unit;
  readonly trace: TraceColour;
  /** A logic channel draws as a timing diagram; an analog one draws as a waveform. */
  readonly kind: 'analog' | 'logic';
  /**
   * The quantity's symbol, for a readout: `V_A`, `I_{LED}`. When absent an instrument falls back
   * to the letter the unit implies. Never a whole formula — measurements add their own
   * subscripts, and LaTeX has no double subscript.
   */
  readonly latexSymbol?: string;
}

/**
 * A simulator: fixed topology, variable parameters.
 *
 * `step` takes `dt` as a parameter and never reads a clock. That is not a style
 * preference — it is what makes the kernel testable from a plain Node script and what
 * makes "identical output for identical inputs and seeds" a property a test can assert.
 *
 * `step` and `sample` are deliberately separate. If stepping also returned the new
 * outputs, a model would have to choose between reporting the value before the step and
 * the value after it, and one of those two puts the sample one `dt` away from the
 * timestamp it is stored under. Advancing and observing are different things, so they
 * are different methods, and sample k is unambiguously the state at t = k * dt.
 *
 * `sample` writes into a caller-supplied array rather than returning one. At a microsecond
 * `dt` the engine takes thousands of steps per frame, and an array per step is an
 * allocation per step. The engine owns one scratch array for the lifetime of the run.
 */
export interface SimModel {
  readonly id: string;
  readonly channels: readonly ChannelSpec[];
  /** The fixed timestep this model's physics needs, in simulated seconds. */
  readonly dt: SimSeconds;
  /** Return to the initial state. The same seed must always give the same run. */
  reset(seed: number): void;
  /** Advance internal state by exactly `dt`. Must not read a clock and must not allocate. */
  step(dt: SimSeconds): void;
  /** Write the current output of each channel, in SI base units, into `out`. */
  sample(out: Float64Array): void;
}
