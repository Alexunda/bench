import type { SignalBuffer } from './buffer.js';
import type { SimModel, SimSeconds } from './types.js';

/**
 * The fixed-timestep loop, decoupled from rendering.
 *
 * Two ways in, and the difference between them is the whole design:
 *
 * - `advance(n)` runs exactly n steps of exactly `model.dt`. **This is the deterministic
 *   one.** n steps from a given seed and parameter set always produce byte-identical
 *   samples, on any machine, which is what the phase's acceptance criterion actually
 *   asserts.
 * - `advanceByWallTime` is the real-time driver's entry point. It converts elapsed wall
 *   seconds into simulated seconds, and how many steps that works out to depends on how
 *   long the last frame took. It is therefore *not* deterministic and is deliberately
 *   outside the determinism claim. It is a presentation concern wearing a physics hat.
 *
 * Nothing here reads a clock. Elapsed wall time arrives as a parameter, measured by the
 * render driver in `apps/web`, which keeps the whole kernel runnable — and testable — from
 * a plain Node script.
 */

export interface TransportState {
  readonly playing: boolean;
  /**
   * Wall seconds to simulated seconds. Spans both directions on purpose: 0.001 is slow
   * motion, which is the only way a 10 us GPIO edge is ever visible, and 1000 is fast
   * forward for a battery discharge.
   */
  readonly speed: number;
}

export const DEFAULT_TRANSPORT: TransportState = { playing: false, speed: 1 };

export interface Engine {
  readonly model: SimModel;
  readonly buffer: SignalBuffer;
  /** Simulated seconds since the last reset. */
  readonly time: SimSeconds;
  /** Steps taken since the last reset. */
  readonly steps: number;
  readonly seed: number;
  /** Return to t = 0 and reseed. Leaves the buffer holding the initial sample. */
  reset(seed?: number): void;
  /** Run exactly `steps` fixed steps. Deterministic. */
  advance(steps: number): void;
  /** Run however many whole steps `wallSeconds` buys at the current speed. */
  advanceByWallTime(wallSeconds: number, transport: TransportState, maxSteps: number): number;
}

export function createEngine(options: {
  readonly model: SimModel;
  readonly buffer: SignalBuffer;
  readonly seed?: number;
}): Engine {
  const { model, buffer } = options;

  if (!Number.isFinite(model.dt) || model.dt <= 0) {
    throw new RangeError(`model ${model.id} must declare a positive dt, got ${model.dt}`);
  }
  if (model.channels.length !== buffer.channels.length) {
    throw new RangeError(
      `model ${model.id} has ${model.channels.length} channels but the buffer has ${buffer.channels.length}`,
    );
  }

  // One scratch array for the lifetime of the engine. At a microsecond dt this is written
  // thousands of times per frame, and allocating it per step is the difference between
  // holding 60 fps and not.
  const scratch = new Float64Array(model.channels.length);

  let seed = options.seed ?? 0;
  let time = 0;
  let steps = 0;
  /** Simulated seconds bought but not yet spent on a whole step. */
  let accumulator = 0;

  const reset = (nextSeed?: number): void => {
    seed = nextSeed ?? seed;
    time = 0;
    steps = 0;
    accumulator = 0;
    model.reset(seed);
    buffer.clear();
    // The initial state is a real sample at t = 0, so an instrument has something to show
    // before anything has been stepped.
    model.sample(scratch);
    buffer.push(0, scratch);
  };

  const advance = (count: number): void => {
    for (let i = 0; i < count; i += 1) {
      model.step(model.dt);
      steps += 1;
      // Counting steps rather than accumulating `time += dt` keeps the timestamps from
      // drifting: a million additions of 1e-6 is measurably not 1.
      time = steps * model.dt;
      model.sample(scratch);
      buffer.push(time, scratch);
    }
  };

  reset(seed);

  return {
    model,
    buffer,
    get time() {
      return time;
    },
    get steps() {
      return steps;
    },
    get seed() {
      return seed;
    },
    reset,
    advance,

    advanceByWallTime(wallSeconds, transport, maxSteps) {
      if (!transport.playing) return 0;
      if (!Number.isFinite(wallSeconds) || wallSeconds <= 0) return 0;

      accumulator += wallSeconds * transport.speed;
      let due = Math.floor(accumulator / model.dt);
      if (due <= 0) return 0;

      if (due > maxSteps) {
        due = maxSteps;
        // Drop the unpayable debt rather than carrying it. Carrying it is how a single slow
        // frame turns into a death spiral: the next frame owes even more, takes even longer,
        // and the app never recovers. Simulated time falls behind wall time instead, which
        // for a bench instrument is the right trade.
        accumulator = 0;
      } else {
        accumulator -= due * model.dt;
      }

      advance(due);
      return due;
    },
  };
}
