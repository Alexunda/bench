import { type FlipFlopKind, nextState, storageInputs } from '../../digital/flipflop.js';
import { subtract } from '../../quantity/arithmetic.js';
import { type Quantity, quantity, toBaseValue } from '../../quantity/quantity.js';
import { COUNT, RATIO, SECOND } from '../../quantity/units.js';
import { frequencyPeriod } from '../../relations/library/period.js';
import { rippleCounter } from '../../relations/library/timing.js';
import { requireSolved, solve } from '../../relations/solver.js';
import type { ChannelSpec, SimModel, TraceColour, TraceIndex } from '../types.js';

/**
 * Latches, flip-flops and counters, on the logic analyser.
 *
 * Six circuits, one model, because they are one idea at increasing size: an SR latch stores a
 * bit, a clocked flip-flop stores it on an edge, and four of them in a row count. What every one
 * of them shows is the same thing — **an output changes a propagation delay after whatever caused
 * it**, never at the same instant — and the counters are where that stops being a footnote. In a
 * ripple counter each stage is clocked by the one before, so the carry into the top bit arrives
 * four delays after the clock edge, and for those nanoseconds the outputs spell numbers the
 * counter never counted.
 *
 * **Timing.** The clock is low for the first half of each period and rises at (k + ½)·T. Inputs
 * change at kT, on the falling edge, so they are settled at the rising edge that samples them —
 * the setup time is always met, and what is on screen is the logic rather than a violation.
 * Clocked outputs switch one stage delay after the edge that caused them; the ripple counter's
 * stage i switches (i + 1) delays after it.
 *
 * **Events, not integration.** Every change is scheduled at its exact time and applied to the
 * first sample at or after it, read half a step in — the convention every simulator here uses, so
 * an edge that lands on a sample instant never depends on rounding (ADR 0015). The counters and
 * flip-flops are closed-form per edge. The SR latch is two cross-coupled NOR gates with a delay
 * each, simulated gate by gate, because its one interesting behaviour is gate-level: release
 * both inputs together from the forbidden state and the two gates chase each other, every delay,
 * for as long as nothing breaks the tie. Real gates are never perfectly matched and settle
 * somewhere; ideal ones oscillate, and that is the honest picture of why the row is forbidden.
 */

export type SequentialCircuit = 'sr' | 'd' | 't' | 'jk' | 'ripple' | 'synchronous';

export const SEQUENTIAL_CIRCUITS: readonly SequentialCircuit[] = [
  'sr',
  'd',
  't',
  'jk',
  'ripple',
  'synchronous',
];

/** Four stages: the 4-bit counters of a 74HC393 or a 74HC161, counting 0 to 15. */
export const COUNTER_BITS = 4;

export interface SequentialOptions {
  readonly circuit: SequentialCircuit;
  /** The clock. For the latch, which has none, one input slot lasts a clock period. */
  readonly clockFrequency: Quantity;
  /** Clock to Q of one flip-flop, or one NOR gate's delay in the latch. */
  readonly stageDelay: Quantity;
  /**
   * One bit per clock period for each input the circuit has, as `0` and `1` characters; spaces
   * are ignored and the pattern repeats. A missing pattern holds its input low.
   */
  readonly patterns?: Readonly<Record<string, string>>;
}

/** The inputs a circuit's patterns drive. The counters have none but the clock. */
export function sequentialInputs(circuit: SequentialCircuit): readonly string[] {
  return isCounter(circuit) ? [] : storageInputs(circuit);
}

function isCounter(circuit: SequentialCircuit): circuit is 'ripple' | 'synchronous' {
  return circuit === 'ripple' || circuit === 'synchronous';
}

/** `undefined` for anything that is not a pattern of bits, so a tool can say so. */
export function parsePattern(text: string): readonly boolean[] | undefined {
  const compact = text.replace(/\s+/g, '');
  if (compact === '' || !/^[01]+$/.test(compact)) return undefined;
  return [...compact].map((bit) => bit === '1');
}

const SAMPLES_PER_PERIOD = 200;
/** A record has to hold a few whole counts at the slowest; 65 536 samples hold 32 periods. */
const FEWEST_SAMPLES_PER_PERIOD = 2000;
const SAMPLES_PER_DELAY = 4;

function snapDown125(value: number): number {
  const decade = 10 ** Math.floor(Math.log10(value));
  const mantissa = value / decade;
  const step = mantissa >= 5 - 1e-9 ? 5 : mantissa >= 2 - 1e-9 ? 2 : 1;
  return step * decade;
}

/**
 * Fine enough to put a few samples inside one stage delay, so the ripple is visible — but never
 * so fine that a record stops holding whole counts. When the clock is slow enough that the two
 * disagree, the counting wins: a delay smaller than a sample is a delay the timebase could not
 * show anyway.
 */
export function sequentialTimestep(period: number, delay: number): number {
  const wanted = Math.min(period / SAMPLES_PER_PERIOD, delay / SAMPLES_PER_DELAY);
  return snapDown125(Math.max(period / FEWEST_SAMPLES_PER_PERIOD, wanted));
}

interface Resolved {
  readonly circuit: SequentialCircuit;
  readonly period: number;
  readonly delay: number;
  readonly patterns: readonly (readonly boolean[])[];
}

function resolve(options: SequentialOptions): Resolved {
  const period = 1 / toBaseValue(options.clockFrequency);
  const delay = toBaseValue(options.stageDelay);
  if (!(period > 0) || !Number.isFinite(period)) {
    throw new RangeError(`sequential clock frequency must be positive and finite`);
  }
  // A zero delay would let the latch's gates chase each other in zero time, forever.
  if (!(delay > 0) || !Number.isFinite(delay)) {
    throw new RangeError(`sequential stage delay must be positive, got ${delay}`);
  }
  const patterns = sequentialInputs(options.circuit).map((name) => {
    const raw = options.patterns?.[name];
    if (raw === undefined) return [false];
    const parsed = parsePattern(raw);
    if (!parsed) throw new RangeError(`pattern ${name} must be 0s and 1s, got "${raw}"`);
    return parsed;
  });
  return { circuit: options.circuit, period, delay, patterns };
}

/*
 * Channel colours. The clock is the stimulus every edge is measured from, so it is drawn in the
 * face's own ink, and the data keeps the four trace colours: a counter's four outputs, or a
 * flip-flop's inputs in the first two and Q and Q̄ always in the last two (ADR 0022).
 */
const CLOCK_TRACE: TraceColour = 'reference';

function channelsFor(circuit: SequentialCircuit): ChannelSpec[] {
  const logic = (id: string, labelKey: string, trace: TraceColour): ChannelSpec => ({
    id,
    labelKey,
    unit: RATIO,
    trace,
    kind: 'logic',
  });
  const clock = logic('clock', 'sim.channel.clock', CLOCK_TRACE);

  if (isCounter(circuit)) {
    return [
      clock,
      ...Array.from({ length: COUNTER_BITS }, (_, bit) =>
        logic(`q${bit}`, `sim.channel.q${bit}`, bit as TraceIndex),
      ),
    ];
  }

  const input = (name: string, trace: TraceIndex) => logic(name, `sim.channel.input${name}`, trace);
  const q = (trace: TraceIndex) => logic('q', 'sim.channel.q', trace);
  const qBar = (trace: TraceIndex) => logic('qBar', 'sim.channel.qBar', trace);

  switch (circuit) {
    case 'sr':
      return [input('S', 0), input('R', 1), q(2), qBar(3)];
    case 'jk':
      return [clock, input('J', 0), input('K', 1), q(2), qBar(3)];
    case 'd':
    case 't':
      return [clock, input(circuit.toUpperCase(), 0), q(2), qBar(3)];
  }
}

interface Pending {
  readonly time: number;
  readonly channel: number;
  readonly level: boolean;
}

export function createSequentialModel(options: SequentialOptions): SimModel {
  const r = resolve(options);
  const dt = sequentialTimestep(r.period, r.delay);
  const channels = channelsFor(r.circuit);
  const index = (id: string): number => channels.findIndex((channel) => channel.id === id);

  const clockChannel = index('clock');
  const inputChannels = sequentialInputs(r.circuit).map(index);
  const qChannel = index('q');
  const qBarChannel = index('qBar');
  const counterChannels = Array.from({ length: COUNTER_BITS }, (_, bit) => index(`q${bit}`));

  const levels: boolean[] = channels.map(() => false);
  /** Changes already caused but not yet arrived, in time order. A handful at most. */
  let pending: Pending[] = [];
  let steps = 0;
  /** The next clock edge, and the next input slot, by index. */
  let edge = 0;
  let slot = 0;
  /** What the part has latched: the count, or Q. Ahead of the outputs by a delay. */
  let state = 0;
  /** The latch's gate outputs as last scheduled, so a gate is not told the same thing twice. */
  let projectedQ = false;
  let projectedQBar = true;

  const schedule = (time: number, channel: number, level: boolean) => {
    if (channel < 0) return;
    const at = pending.findIndex((one) => one.time > time);
    const entry = { time, channel, level };
    if (at < 0) pending.push(entry);
    else pending.splice(at, 0, entry);
  };

  const inputAt = (input: number, k: number): boolean => {
    const pattern = r.patterns[input] as readonly boolean[];
    return pattern[k % pattern.length] as boolean;
  };

  /** Both NOR gates, re-evaluated from what they see now. */
  const evaluateLatch = (time: number) => {
    const s = levels[inputChannels[0] as number] as boolean;
    const rIn = levels[inputChannels[1] as number] as boolean;
    const q = !(rIn || (levels[qBarChannel] as boolean));
    const qBar = !(s || (levels[qChannel] as boolean));
    if (q !== projectedQ) {
      projectedQ = q;
      schedule(time + r.delay, qChannel, q);
    }
    if (qBar !== projectedQBar) {
      projectedQBar = qBar;
      schedule(time + r.delay, qBarChannel, qBar);
    }
  };

  const clockEdge = (k: number, time: number) => {
    if (isCounter(r.circuit)) {
      const before = state;
      state = (state + 1) % 2 ** COUNTER_BITS;
      for (let bit = 0; bit < COUNTER_BITS; bit += 1) {
        const level = ((state >> bit) & 1) === 1;
        if (level === (((before >> bit) & 1) === 1)) continue;
        // A ripple stage is clocked by the stage below it; a synchronous one by the clock.
        const delay = r.circuit === 'ripple' ? (bit + 1) * r.delay : r.delay;
        schedule(time + delay, counterChannels[bit] as number, level);
      }
      return;
    }
    const inputs = inputChannels.map((_, input) => inputAt(input, k));
    const q = state === 1;
    const next = nextState(r.circuit as FlipFlopKind, q, inputs);
    if (next === q) return;
    state = next ? 1 : 0;
    schedule(time + r.delay, qChannel, next);
    schedule(time + r.delay, qBarChannel, !next);
  };

  const inputSlot = (k: number, time: number) => {
    inputChannels.forEach((channel, input) => {
      levels[channel] = inputAt(input, k);
    });
    if (r.circuit === 'sr') evaluateLatch(time);
  };

  const arrive = (change: Pending) => {
    levels[change.channel] = change.level;
    if (r.circuit === 'sr') evaluateLatch(change.time);
  };

  /** Everything up to `horizon`, in time order: changes in flight, then inputs, then the clock. */
  const advanceTo = (horizon: number) => {
    for (;;) {
      const nextChange = pending[0]?.time ?? Number.POSITIVE_INFINITY;
      const nextSlot = r.patterns.length > 0 ? slot * r.period : Number.POSITIVE_INFINITY;
      const nextEdge = r.circuit === 'sr' ? Number.POSITIVE_INFINITY : (edge + 0.5) * r.period;
      const soonest = Math.min(nextChange, nextSlot, nextEdge);
      if (soonest > horizon) return;

      if (nextChange === soonest) {
        arrive(pending.shift() as Pending);
      } else if (nextSlot === soonest) {
        inputSlot(slot, nextSlot);
        slot += 1;
      } else {
        clockEdge(edge, nextEdge);
        edge += 1;
      }
    }
  };

  const clockHigh = (time: number): boolean => {
    const phase = time - Math.floor(time / r.period) * r.period;
    return phase >= r.period / 2;
  };

  const reset = () => {
    steps = 0;
    edge = 0;
    slot = 0;
    state = 0;
    pending = [];
    levels.fill(false);
    // Power-on: the latch holds a consistent 0, and every flip-flop and counter reads zero.
    if (qBarChannel >= 0) levels[qBarChannel] = true;
    projectedQ = false;
    projectedQBar = true;
    advanceTo(0.5 * dt);
  };

  reset();

  return {
    id: `sequential.${r.circuit}`,
    channels,
    dt,
    reset,
    step() {
      steps += 1;
      // Read half a step in, so a change that lands exactly on a sample never depends on rounding.
      advanceTo((steps + 0.5) * dt);
    },
    sample(out) {
      levels.forEach((level, channel) => {
        out[channel] = level ? 1 : 0;
      });
      if (clockChannel >= 0) out[clockChannel] = clockHigh((steps + 0.5) * dt) ? 1 : 0;
    },
  };
}

export interface CounterTiming {
  /** How long after a clock edge the outputs agree with the count. */
  readonly settle: Quantity;
  /** The fastest clock at which they ever do — for the ripple counter, from `rippleCounter`. */
  readonly fastest: Quantity | undefined;
  /** How much of each period the outputs show the count. Negative when they never do. */
  readonly settledFor: Quantity;
  readonly stages: Quantity;
}

/**
 * The static answer the logic analyser shows dynamically: when a counter's outputs can be read.
 *
 * The ripple counter's comes from the same relation the timing calculator solves, so the
 * staggered edges on screen and the number beside them cannot disagree. A synchronous counter's
 * outputs all switch one stage delay after the edge, whatever its width; its fastest clock also
 * needs the carry logic and the setup time, which this model does not have, so it gives none.
 */
export function counterTiming(options: SequentialOptions): CounterTiming {
  const r = resolve(options);
  const stages = quantity(COUNTER_BITS, COUNT);
  const period = quantity(r.period, SECOND);

  if (r.circuit === 'synchronous') {
    return {
      settle: options.stageDelay,
      fastest: undefined,
      settledFor: subtract(period, options.stageDelay),
      stages,
    };
  }

  const outcome = solve({
    relations: [rippleCounter, frequencyPeriod],
    given: [
      { id: 'n', value: stages },
      { id: 'tpd', value: options.stageDelay },
    ],
  });
  const settle = requireSolved(outcome, 'T');
  return {
    settle,
    fastest: requireSolved(outcome, 'f'),
    settledFor: subtract(period, settle),
    stages,
  };
}
