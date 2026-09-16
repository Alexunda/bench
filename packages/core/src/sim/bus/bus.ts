import { conductorSizing } from '../../relations/library/conductor.js';
import { ohmsLaw } from '../../relations/library/ohm.js';
import { requireSolved, solve } from '../../relations/solver.js';
import type { ValidationContext } from '../../relations/types.js';
import { makeValidationContext } from '../../relations/validation.js';
import { add, subtract } from '../../quantity/arithmetic.js';
import { type Quantity, quantity, toBaseValue } from '../../quantity/quantity.js';
import { AMPERE, METRE, OHM, RATIO, VOLT, WATT } from '../../quantity/units.js';
import { type SquareProgram, squareLevelAt } from '../first-order.js';
import { createLadderWorkspace, type LadderInput, solveLadder } from './ladder.js';

/**
 * The power bus, in the terms a person configures it in.
 *
 * A source with an open-circuit voltage and an internal resistance feeds a two-wire run, and
 * up to three loads hang off it at different distances. Both resistances are required, which
 * is the brief's point: without them the tool is arithmetic, and with them it teaches why the
 * load at the far end of a thin run sees less than the supply promises.
 *
 * **Nothing here restates a formula.** A segment's resistance comes from `conductorSizing`,
 * the same relation the conductor calculator solves, called through the same solver — so the
 * simulator and the calculator cannot disagree about what a length of copper does. What this
 * module adds is the topology: which segment feeds which tap. See ADR 0014.
 */

export type BusLoad =
  | { readonly kind: 'off' }
  | { readonly kind: 'resistance'; readonly resistance: Quantity }
  | { readonly kind: 'current'; readonly current: Quantity }
  | {
      readonly kind: 'pulsed';
      readonly current: Quantity;
      readonly period: Quantity;
      /** Fraction of each period spent drawing current, as a ratio or a percent. */
      readonly duty: Quantity;
    };

export type BusLoadKind = BusLoad['kind'];

export interface BusTap {
  /** One-way distance from the source. The conductor length is twice this. */
  readonly distance: Quantity;
  readonly load: BusLoad;
}

export interface BusConfig {
  readonly openCircuit: Quantity;
  readonly internal: Quantity;
  readonly resistivity: Quantity;
  readonly area: Quantity;
  readonly taps: readonly BusTap[];
}

/** Three taps and the total current fill the scope's four channels exactly. */
export const MAX_BUS_TAPS = 3;

/**
 * Below this voltage a constant-current load has no headroom left and draws as a resistance.
 * A modelling choice rather than a setting: it only matters once a tap has collapsed far past
 * any tolerance a person would set, and its job is to keep a brownout sweep physical there.
 */
export const CURRENT_SINK_COMPLIANCE = 1;

const TAP_LETTERS = ['A', 'B', 'C'] as const;

/** `A`, `B`, `C` — language-neutral, so a warning can name a tap in either dictionary. */
export function tapLetter(index: number): string {
  return TAP_LETTERS[index] ?? String(index + 1);
}

/** The configuration reduced to base-unit arrays in ladder order. Internal to the kernel. */
export interface PreparedBus {
  readonly tapCount: number;
  /** Ladder position of each tap, by tap index. */
  readonly position: readonly number[];
  /** Tap index at each ladder position. */
  readonly order: readonly number[];
  readonly segmentResistance: readonly Quantity[];
  readonly input: LadderInput & { readonly current: Float64Array };
  readonly steadyCurrent: Float64Array;
  readonly pulseCurrent: Float64Array;
  readonly pulses: readonly (SquareProgram | undefined)[];
}

function requirePositive(q: Quantity, name: string): number {
  const base = toBaseValue(q);
  if (!(Number.isFinite(base) && base > 0)) {
    throw new RangeError(`bus ${name} must be positive, got ${base}`);
  }
  return base;
}

function requireNonNegative(q: Quantity, name: string): number {
  const base = toBaseValue(q);
  if (!(Number.isFinite(base) && base >= 0)) {
    throw new RangeError(`bus ${name} must not be negative, got ${base}`);
  }
  return base;
}

/**
 * Dissipation, from Ohm's law rather than from `I²R` written out again here.
 *
 * Called once per configuration change — `solveBus` is not in the frame loop, `solveLadder`
 * is — so the cost of going through the solver buys the guarantee that the bus's power
 * accounting and the calculators' cannot drift apart.
 */
function dissipation(given: { readonly I: number; readonly R?: number; readonly V?: number }) {
  const outcome = solve({
    relations: [ohmsLaw],
    given: [
      { id: 'I', value: quantity(given.I, AMPERE) },
      given.R === undefined
        ? { id: 'V', value: quantity(given.V as number, VOLT) }
        : { id: 'R', value: quantity(given.R, OHM) },
    ],
  });
  return requireSolved(outcome, 'P');
}

/**
 * How far below the source a tap sits, as a percentage.
 *
 * This is the conductor calculator's drop percentage with the bus's own numbers — what is
 * lost, over what was offered — so the sag on the bus and the drop in the calculator are one
 * definition. Exported because `busSagRule` reads it rather than subtracting again.
 */
export function busSag(openCircuit: Quantity, tapVoltage: Quantity): Quantity {
  const outcome = solve({
    relations: [conductorSizing],
    given: [
      { id: 'V', value: subtract(openCircuit, tapVoltage) },
      { id: 'Vsource', value: openCircuit },
    ],
  });
  return requireSolved(outcome, 'dropPercent');
}

/** The resistance of one segment, from the relation the conductor calculator uses. */
function segmentResistance(config: BusConfig, oneWayLength: number): Quantity {
  const outcome = solve({
    relations: [conductorSizing],
    given: [
      { id: 'rho', value: config.resistivity },
      // Two-wire run: the current goes out along one conductor and back along the other.
      { id: 'L', value: quantity(2 * oneWayLength, METRE) },
      { id: 'A', value: config.area },
    ],
  });
  return requireSolved(outcome, 'R');
}

export function prepareBus(config: BusConfig): PreparedBus {
  const n = config.taps.length;
  if (n < 1 || n > MAX_BUS_TAPS) {
    throw new RangeError(`a bus has between 1 and ${MAX_BUS_TAPS} taps, got ${n}`);
  }
  requirePositive(config.openCircuit, 'open-circuit voltage');
  requireNonNegative(config.internal, 'internal resistance');
  requirePositive(config.resistivity, 'resistivity');
  requirePositive(config.area, 'cross-section');

  const distances = config.taps.map((tap, i) => requireNonNegative(tap.distance, `distance ${i}`));
  // Stable by index, so two loads at the same point keep their order.
  const order = distances
    .map((distance, index) => ({ distance, index }))
    .sort((a, b) => a.distance - b.distance || a.index - b.index)
    .map((entry) => entry.index);
  const position = new Array<number>(n).fill(0);
  order.forEach((tap, p) => (position[tap] = p));

  const segments = new Float64Array(n);
  const conductance = new Float64Array(n);
  const steadyCurrent = new Float64Array(n);
  const pulseCurrent = new Float64Array(n);
  const pulses: (SquareProgram | undefined)[] = new Array<SquareProgram | undefined>(n).fill(
    undefined,
  );
  const resistances: Quantity[] = [];

  let previous = 0;
  order.forEach((tap, p) => {
    const distance = distances[tap] as number;
    const resistance = segmentResistance(config, distance - previous);
    resistances.push(resistance);
    segments[p] = toBaseValue(resistance);
    previous = distance;

    const load = (config.taps[tap] as BusTap).load;
    switch (load.kind) {
      case 'off':
        break;
      case 'resistance':
        conductance[p] = 1 / requirePositive(load.resistance, `load ${tap} resistance`);
        break;
      case 'current':
        steadyCurrent[p] = requireNonNegative(load.current, `load ${tap} current`);
        break;
      case 'pulsed': {
        pulseCurrent[p] = requireNonNegative(load.current, `load ${tap} current`);
        const period = requirePositive(load.period, `load ${tap} period`);
        const duty = toBaseValue(load.duty);
        if (!(duty >= 0 && duty <= 1)) {
          throw new RangeError(`load ${tap} duty must be between 0 and 1, got ${duty}`);
        }
        pulses[p] = { period, high: duty * period };
        break;
      }
    }
  });

  return {
    tapCount: n,
    position,
    order,
    segmentResistance: resistances,
    input: {
      openCircuit: toBaseValue(config.openCircuit),
      internal: toBaseValue(config.internal),
      segments,
      conductance,
      current: Float64Array.from(steadyCurrent),
      compliance: new Float64Array(n).fill(CURRENT_SINK_COMPLIANCE),
    },
    steadyCurrent,
    pulseCurrent,
    pulses,
  };
}

/** Switch every pulsed load to its state at `time`. Allocation-free; the model calls it per step. */
export function applyPulsesAt(bus: PreparedBus, time: number): void {
  for (let p = 0; p < bus.tapCount; p += 1) {
    const program = bus.pulses[p];
    const on = program !== undefined && squareLevelAt(time, program);
    bus.input.current[p] =
      (bus.steadyCurrent[p] as number) + (on ? (bus.pulseCurrent[p] as number) : 0);
  }
}

/** Every pulsed load held on, or held off — the two static operating points worth a table. */
export function applyPulses(bus: PreparedBus, on: boolean): void {
  for (let p = 0; p < bus.tapCount; p += 1) {
    const pulsed = bus.pulses[p] !== undefined && on;
    bus.input.current[p] =
      (bus.steadyCurrent[p] as number) + (pulsed ? (bus.pulseCurrent[p] as number) : 0);
  }
}

export interface BusSegment {
  /** Tap index at the upstream end, or `undefined` for the source terminal. */
  readonly from: number | undefined;
  readonly to: number;
  readonly resistance: Quantity;
  readonly current: Quantity;
  readonly dissipation: Quantity;
}

export interface BusSolution {
  readonly terminal: Quantity;
  /** By tap index. */
  readonly taps: readonly Quantity[];
  readonly loadCurrents: readonly Quantity[];
  /** How far below the open-circuit voltage each tap sits. */
  readonly sag: readonly Quantity[];
  /** True where a constant-current load has run out of headroom. */
  readonly limited: readonly boolean[];
  /** Along the run, source first. */
  readonly segments: readonly BusSegment[];
  readonly total: Quantity;
  readonly power: {
    /** What the ideal source behind the internal resistance puts out. */
    readonly delivered: Quantity;
    readonly source: Quantity;
    readonly conductors: Quantity;
    readonly loads: Quantity;
  };
}

export function solveBus(
  config: BusConfig,
  options: { readonly pulses: 'on' | 'off' },
): BusSolution {
  const bus = prepareBus(config);
  applyPulses(bus, options.pulses === 'on');
  const work = solveLadder(bus.input, createLadderWorkspace(bus.tapCount));
  const openCircuit = bus.input.openCircuit;

  const taps: Quantity[] = [];
  const loadCurrents: Quantity[] = [];
  const sag: Quantity[] = [];
  const limited: boolean[] = [];
  let loadPower = quantity(0, WATT);
  for (let tap = 0; tap < bus.tapCount; tap += 1) {
    const p = bus.position[tap] as number;
    const v = work.taps[p] as number;
    const i = work.loadCurrents[p] as number;
    taps.push(quantity(v, VOLT));
    loadCurrents.push(quantity(i, AMPERE));
    sag.push(busSag(quantity(openCircuit, VOLT), quantity(v, VOLT)));
    limited.push(work.limited[p] === 1);
    loadPower = add(loadPower, dissipation({ I: i, V: v }));
  }

  let conductorPower = quantity(0, WATT);
  const segments: BusSegment[] = bus.order.map((tap, p) => {
    const r = bus.input.segments[p] as number;
    const i = work.segmentCurrents[p] as number;
    const heat = dissipation({ I: i, R: r });
    conductorPower = add(conductorPower, heat);
    return {
      from: p === 0 ? undefined : bus.order[p - 1],
      to: tap,
      resistance: bus.segmentResistance[p] as Quantity,
      current: quantity(i, AMPERE),
      dissipation: heat,
    };
  });

  return {
    terminal: quantity(work.terminal, VOLT),
    taps,
    loadCurrents,
    sag,
    limited,
    segments,
    total: quantity(work.total, AMPERE),
    power: {
      delivered: dissipation({ I: work.total, V: openCircuit }),
      source: dissipation({ I: work.total, R: bus.input.internal }),
      conductors: conductorPower,
      loads: loadPower,
    },
  };
}

export interface BusSweepPoint {
  /** How many times the configured load. */
  readonly load: Quantity;
  readonly total: Quantity;
  readonly rail: Quantity;
  readonly terminal: Quantity;
}

export interface BusSweep {
  readonly points: readonly BusSweepPoint[];
  readonly threshold: Quantity;
  /** The configuration as given, pulses on. */
  readonly operating: BusSweepPoint;
  /** Where the chosen rail crosses its tolerance, or `undefined` if no load gets it there. */
  readonly brownout: BusSweepPoint | undefined;
}

/**
 * "Add load until brownout": scale every load together — more current for a sink, less
 * resistance for a resistor, pulses held on as the worst case — and trace the chosen rail's
 * voltage against the total current it costs.
 *
 * The source terminal is traced too. The gap between the two curves is the conductor, and it
 * is the part of the picture a calculator that lumps everything at one point cannot draw.
 */
export function sweepBus(
  config: BusConfig,
  options: { readonly rail: number; readonly tolerance: Quantity; readonly samples?: number },
): BusSweep {
  const bus = prepareBus(config);
  if (!Number.isInteger(options.rail) || options.rail < 0 || options.rail >= bus.tapCount) {
    throw new RangeError(`no tap ${options.rail} on a ${bus.tapCount}-tap bus`);
  }
  const tolerance = toBaseValue(options.tolerance);
  if (!(tolerance > 0 && tolerance < 1)) {
    throw new RangeError(`tolerance must be between 0 and 1, got ${tolerance}`);
  }

  const samples = Math.max(2, options.samples ?? 48);
  const n = bus.tapCount;
  const railPosition = bus.position[options.rail] as number;
  const openCircuit = bus.input.openCircuit;
  const threshold = openCircuit * (1 - tolerance);
  applyPulses(bus, true);
  const baseCurrent = Float64Array.from(bus.input.current);

  const work = createLadderWorkspace(n);
  const scaled: LadderInput = {
    ...bus.input,
    conductance: new Float64Array(n),
    current: new Float64Array(n),
  };

  const at = (factor: number): BusSweepPoint => {
    for (let p = 0; p < n; p += 1) {
      scaled.conductance[p] = (bus.input.conductance[p] as number) * factor;
      scaled.current[p] = (baseCurrent[p] as number) * factor;
    }
    solveLadder(scaled, work);
    return {
      load: quantity(factor, RATIO),
      total: quantity(work.total, AMPERE),
      rail: quantity(work.taps[railPosition] as number, VOLT),
      terminal: quantity(work.terminal, VOLT),
    };
  };
  const railAt = (factor: number) => toBaseValue(at(factor).rail);

  const operating = at(1);
  let brownoutFactor: number | undefined;

  if (toBaseValue(operating.total) > 0) {
    let low = 0;
    let high = 1;
    if (railAt(1) >= threshold) {
      // Double until the rail falls through its tolerance, or give up: a load that never
      // gets there is one whose current sinks ran out of headroom first.
      while (railAt(high) >= threshold && high < 1e6) {
        low = high;
        high *= 2;
      }
    }
    if (railAt(high) < threshold) {
      for (let i = 0; i < 64; i += 1) {
        const middle = (low + high) / 2;
        if (railAt(middle) >= threshold) low = middle;
        else high = middle;
      }
      brownoutFactor = (low + high) / 2;
    }
  }

  const span = brownoutFactor === undefined ? 2 : Math.max(1, brownoutFactor) * 1.5;
  const points = Array.from({ length: samples }, (_, i) => at((i / (samples - 1)) * span));

  return {
    points,
    threshold: quantity(threshold, VOLT),
    operating: at(1),
    brownout: brownoutFactor === undefined ? undefined : at(brownoutFactor),
  };
}

/**
 * A validation context for `busSagRule`, so the bus is checked by the same engine that checks
 * every calculator rather than by a second, private one.
 */
export function busValidationContext(
  solution: BusSolution,
  config: BusConfig,
  sagLimit: Quantity,
): ValidationContext {
  return makeValidationContext(
    new Map([
      ['Vnominal', config.openCircuit],
      ['sagLimit', sagLimit],
    ]),
    // The sag the solution already worked out, rather than a second subtraction in the rule.
    new Map([
      ['Vtaps', solution.taps],
      ['sag', solution.sag],
    ]),
    [],
  );
}

/** Ω, for readouts that want the whole run as one number. */
export function totalConductorResistance(solution: BusSolution): Quantity {
  return quantity(
    solution.segments.reduce((sum, segment) => sum + toBaseValue(segment.resistance), 0),
    OHM,
  );
}

/**
 * The run as the conductor calculator sees it: one conductor the full two-wire length to the
 * farthest tap, carrying the bus's whole current.
 *
 * That is the lumped approximation — every load moved to the far end — and it always
 * overstates the drop, because the nearer loads' current never travels the full length. The
 * power bus links to the calculator with exactly this, so the difference between the two
 * numbers is the lesson rather than a discrepancy.
 */
export function lumpedRun(
  config: BusConfig,
  solution: BusSolution,
): { readonly length: Quantity; readonly current: Quantity } {
  const farthest = config.taps.reduce((far, tap) => Math.max(far, toBaseValue(tap.distance)), 0);
  return { length: quantity(2 * farthest, METRE), current: solution.total };
}
