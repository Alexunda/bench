import { describe, expect, it } from 'vitest';

import { type Quantity, quantity, toBaseValue } from '../../quantity/quantity.js';
import { COUNT, HERTZ, SECOND } from '../../quantity/units.js';
import { rippleCounter } from '../../relations/library/timing.js';
import { requireSolved, solve } from '../../relations/solver.js';
import { expectClose } from '../../test-support/close.js';
import { createSignalBuffer, type SignalBuffer } from '../buffer.js';
import { createEngine } from '../engine.js';
import {
  COUNTER_BITS,
  counterTiming,
  createSequentialModel,
  parsePattern,
  SEQUENTIAL_CIRCUITS,
  type SequentialCircuit,
  sequentialInputs,
  type SequentialOptions,
  sequentialTimestep,
} from './sequential.js';

/** 2 MHz and 20 ns: a period of 500 ns on a 2 ns step, so every edge lands on a sample. */
const PERIOD = 500e-9;
const DELAY = 20e-9;

const options = (
  circuit: SequentialCircuit,
  overrides: Partial<SequentialOptions> = {},
): SequentialOptions => ({
  circuit,
  clockFrequency: quantity(1 / PERIOD, HERTZ),
  stageDelay: quantity(DELAY, SECOND),
  patterns: { S: '0100', R: '0001', D: '0110', T: '1101', J: '1100', K: '0110' },
  ...overrides,
});

function run(opts: SequentialOptions, steps: number, capacity = 1 << 17) {
  const model = createSequentialModel(opts);
  const buffer = createSignalBuffer(model.channels, capacity);
  const engine = createEngine({ model, buffer, seed: 1 });
  engine.advance(steps);
  return { model, buffer };
}

interface Edge {
  readonly time: number;
  readonly rising: boolean;
}

/** Every change on a channel, at the time of the first sample that shows it. */
function edges(buffer: SignalBuffer, channelId: string): Edge[] {
  const channel = buffer.channels.findIndex((spec) => spec.id === channelId);
  const found: Edge[] = [];
  let previous = buffer.sampleAt(channel, 0)?.value;
  for (let i = 1; i < buffer.length; i += 1) {
    const value = buffer.sampleAt(channel, i)?.value;
    if (value !== previous) found.push({ time: buffer.timeAt(i) as number, rising: value === 1 });
    previous = value;
  }
  return found;
}

const risingClock = (k: number) => (k + 0.5) * PERIOD;

describe('timestep', () => {
  it.each([
    { period: 500e-9, delay: 20e-9, dt: 2e-9, why: 'a few samples inside a stage delay' },
    { period: 1e-6, delay: 100e-9, dt: 5e-9, why: 'a 1 MHz clock at 200 per period' },
    { period: 1e-3, delay: 20e-9, dt: 500e-9, why: 'a slow clock keeps whole counts' },
  ])('$why', ({ period, delay, dt }) => {
    expectClose(sequentialTimestep(period, delay), dt, 1e-9);
  });
});

describe('patterns', () => {
  it('reads bits and ignores spacing', () => {
    expect(parsePattern('01 10')).toEqual([false, true, true, false]);
  });

  it.each(['', '   ', '012', 'abc'])('rejects %j', (text) => {
    expect(parsePattern(text)).toBeUndefined();
  });

  it('names the inputs each circuit has', () => {
    expect(SEQUENTIAL_CIRCUITS.map(sequentialInputs)).toEqual([
      ['S', 'R'],
      ['D'],
      ['T'],
      ['J', 'K'],
      [],
      [],
    ]);
  });
});

describe('validation', () => {
  it.each([
    { overrides: { stageDelay: quantity(0, SECOND) }, why: 'a zero delay' },
    { overrides: { clockFrequency: quantity(0, HERTZ) }, why: 'a stopped clock' },
    { overrides: { patterns: { D: '01x' } }, why: 'a pattern that is not bits' },
  ])('refuses $why', ({ overrides }) => {
    expect(() => createSequentialModel(options('d', overrides))).toThrow(RangeError);
  });

  it('holds an input low when it has no pattern', () => {
    const { buffer } = run(options('d', { patterns: {} }), 2000);
    expect(edges(buffer, 'D')).toEqual([]);
    expect(edges(buffer, 'q')).toEqual([]);
  });
});

describe('channels', () => {
  it.each([
    { circuit: 'sr', ids: ['S', 'R', 'q', 'qBar'] },
    { circuit: 'd', ids: ['clock', 'D', 'q', 'qBar'] },
    { circuit: 't', ids: ['clock', 'T', 'q', 'qBar'] },
    { circuit: 'jk', ids: ['clock', 'J', 'K', 'q', 'qBar'] },
    { circuit: 'ripple', ids: ['clock', 'q0', 'q1', 'q2', 'q3'] },
    { circuit: 'synchronous', ids: ['clock', 'q0', 'q1', 'q2', 'q3'] },
  ] as const)('$circuit draws $ids on the logic analyser', ({ circuit, ids }) => {
    const model = createSequentialModel(options(circuit));
    expect(model.channels.map((channel) => channel.id)).toEqual(ids);
    expect(model.channels.every((channel) => channel.kind === 'logic')).toBe(true);
  });

  it('draws the clock in ink and keeps the four trace colours for the data', () => {
    const counter = createSequentialModel(options('ripple')).channels;
    expect(counter.map((channel) => channel.trace)).toEqual(['reference', 0, 1, 2, 3]);
    // Q and Q̄ are the same colour in every circuit that has them.
    for (const circuit of ['sr', 'd', 't', 'jk'] as const) {
      const channels = createSequentialModel(options(circuit)).channels;
      const colour = (id: string) => channels.find((channel) => channel.id === id)?.trace;
      expect([colour('q'), colour('qBar')]).toEqual([2, 3]);
      expect(new Set(channels.map((channel) => channel.trace)).size).toBe(channels.length);
    }
  });
});

describe('determinism', () => {
  it.each(SEQUENTIAL_CIRCUITS)('%s gives identical samples for identical steps', (circuit) => {
    const a = run(options(circuit), 20_000).buffer;
    const b = run(options(circuit), 20_000).buffer;
    for (let channel = 0; channel < a.channels.length; channel += 1) {
      for (let i = 0; i < a.length; i += 97) {
        expect(a.sampleAt(channel, i)?.value).toBe(b.sampleAt(channel, i)?.value);
      }
    }
  });

  it('starts again from the same state after a reset', () => {
    const model = createSequentialModel(options('ripple'));
    const buffer = createSignalBuffer(model.channels, 1 << 14);
    const engine = createEngine({ model, buffer });
    engine.advance(5000);
    const before = edges(buffer, 'q2');
    engine.reset();
    engine.advance(5000);
    expect(edges(buffer, 'q2')).toEqual(before);
  });
});

describe('counters', () => {
  /*
   * The long run the testing conventions ask for: thousands of periods, every one counted. A
   * floating-point edge that lands a sample late once in a few hundred periods passes a short
   * test and fails this one.
   */
  it.each(['ripple', 'synchronous'] as const)(
    '%s counts every edge across two thousand periods',
    (circuit) => {
      const periods = 2000;
      const { buffer } = run(options(circuit), Math.round((periods * PERIOD) / 2e-9), 1 << 20);
      const q0 = edges(buffer, 'q0');
      const q3 = edges(buffer, 'q3');

      // Bit 0 changes on every edge, bit 3 rises once per sixteen.
      expect(q0.length).toBe(periods);
      expect(q3.filter((edge) => edge.rising).length).toBe(periods / 16);
      q0.forEach((edge, k) => expectClose(edge.time, risingClock(k) + DELAY, 1e-9));
    },
  );

  it('ripples: stage i switches (i + 1) stage delays after the clock', () => {
    const { buffer } = run(options('ripple'), 20_000);
    for (let bit = 0; bit < COUNTER_BITS; bit += 1) {
      const first = edges(buffer, `q${bit}`)[0] as Edge;
      // Bit i first rises on edge 2^i − 1, which is the edge that carries into it.
      expectClose(first.time, risingClock(2 ** bit - 1) + (bit + 1) * DELAY, 1e-9);
    }
  });

  it('settles at the time the ripple relation gives, and the timing readout agrees', () => {
    const { buffer } = run(options('ripple'), 20_000);
    const carry = (edges(buffer, 'q3')[0] as Edge).time - risingClock(7);

    const solved = solve({
      relations: [rippleCounter],
      given: [
        { id: 'n', value: quantity(COUNTER_BITS, COUNT) },
        { id: 'tpd', value: quantity(DELAY, SECOND) },
      ],
    });
    expectClose(carry, toBaseValue(requireSolved(solved, 'T')), 1e-9);
    expectClose(toBaseValue(counterTiming(options('ripple')).settle), carry, 1e-9);
  });

  it('spells counts it never counted while the carry ripples', () => {
    // Between the clock edge and the carry reaching bit 3, 0111 passes through 0110, 0100 and
    // 0000 — three wrong numbers, one stage delay each.
    const { buffer } = run(options('ripple'), 20_000);
    const value = (time: number) =>
      [0, 1, 2, 3].reduce((total, bit) => {
        const index = buffer.indexAtOrAfter(time);
        return total + (buffer.sampleAt(bit + 1, index)?.value ?? 0) * 2 ** bit;
      }, 0);
    const edge = risingClock(7);
    expect([10, 30, 50, 70, 90].map((ns) => value(edge + ns * 1e-9))).toEqual([7, 6, 4, 0, 8]);
  });

  it('switches every synchronous bit together, one stage delay after the clock', () => {
    const { buffer } = run(options('synchronous'), 20_000);
    const carry = risingClock(7) + DELAY;
    for (let bit = 0; bit < COUNTER_BITS; bit += 1) {
      const changes = edges(buffer, `q${bit}`).map((edge) => edge.time);
      expect(changes.some((time) => Math.abs(time - carry) < 1e-12)).toBe(true);
    }
    const timing = counterTiming(options('synchronous'));
    expectClose(toBaseValue(timing.settle), DELAY, 1e-9);
    expect(timing.fastest).toBeUndefined();
  });

  it('still counts when clocked faster than it settles, but never shows a settled count', () => {
    const fast = options('ripple', { clockFrequency: quantity(20e6, HERTZ) });
    const timing = counterTiming(fast);
    expect(toBaseValue(timing.settledFor)).toBeLessThan(0);
    expectClose(toBaseValue(timing.fastest as Quantity), 12.5e6, 1e-9);

    const { buffer } = run(fast, 40_000);
    // Bit 0 still toggles on every edge: the counter counts, nothing can read it.
    const q0 = edges(buffer, 'q0');
    const q3 = edges(buffer, 'q3');
    expect(q0.length).toBeGreaterThan(30);
    expect(q3.length).toBeGreaterThan(0);
  });
});

describe('flip-flops', () => {
  const levelsAfterEdges = (circuit: SequentialCircuit, count: number) => {
    const { buffer } = run(options(circuit), Math.round((count * PERIOD) / 2e-9));
    const q = buffer.channels.findIndex((spec) => spec.id === 'q');
    // Read each edge's result in the middle of the period after it.
    return Array.from({ length: count }, (_, k) => {
      const index = buffer.indexAtOrAfter(risingClock(k) + PERIOD / 2);
      return buffer.sampleAt(q, index)?.value;
    });
  };

  it('D follows its input, one stage delay after the edge', () => {
    // D = 0110, repeating.
    expect(levelsAfterEdges('d', 8)).toEqual([0, 1, 1, 0, 0, 1, 1, 0]);
    const { buffer } = run(options('d'), 2000);
    expectClose((edges(buffer, 'q')[0] as Edge).time, risingClock(1) + DELAY, 1e-9);
    expect(edges(buffer, 'qBar')[0]?.rising).toBe(false);
  });

  it('T toggles on a 1 and holds on a 0', () => {
    // T = 1101: toggle, toggle, hold, toggle.
    expect(levelsAfterEdges('t', 8)).toEqual([1, 0, 0, 1, 0, 1, 1, 0]);
  });

  it('JK sets, toggles, resets and holds', () => {
    // J = 1100, K = 0110: set, toggle, reset, hold.
    expect(levelsAfterEdges('jk', 8)).toEqual([1, 0, 0, 0, 1, 0, 0, 0]);
  });
});

describe('the SR latch, gate by gate', () => {
  it('sets in two gate delays: Q̄ falls first, then Q rises', () => {
    const { buffer } = run(options('sr'), 2000);
    const s = (edges(buffer, 'S')[0] as Edge).time;
    expectClose((edges(buffer, 'qBar')[0] as Edge).time, s + DELAY, 1e-9);
    expectClose((edges(buffer, 'q')[0] as Edge).time, s + 2 * DELAY, 1e-9);
  });

  it('resets in two gate delays the other way round', () => {
    const { buffer } = run(options('sr'), 3000);
    const r = (edges(buffer, 'R')[0] as Edge).time;
    const falling = edges(buffer, 'q').find((edge) => !edge.rising) as Edge;
    expectClose(falling.time, r + DELAY, 1e-9);
  });

  it('drives both outputs low when both inputs are high', () => {
    const forbidden = options('sr', { patterns: { S: '01', R: '01' } });
    const { buffer } = run(forbidden, 1000);
    const at = buffer.indexAtOrAfter(PERIOD + 3 * DELAY);
    expect(buffer.sampleAt(2, at)?.value).toBe(0);
    expect(buffer.sampleAt(3, at)?.value).toBe(0);
  });

  it('races when both are released together: the gates chase each other every delay', () => {
    const forbidden = options('sr', { patterns: { S: '010', R: '010' } });
    const { buffer } = run(forbidden, 750);
    const release = 2 * PERIOD;
    const q = edges(buffer, 'q').filter((edge) => edge.time > release);
    // Released at 2T, both NORs see 0 0 and rise, then both see 1 and fall — for as long as
    // the inputs stay low. Ideal gates never break the tie.
    expect(q.length).toBeGreaterThan(10);
    q.slice(1, 8).forEach((edge, i) => {
      expectClose(edge.time - (q[i] as Edge).time, DELAY, 1e-9);
    });
  });
});
