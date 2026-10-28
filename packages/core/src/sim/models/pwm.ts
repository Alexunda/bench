import { lightnessFromLuminance } from '../../perception/lightness.js';
import { type Quantity, quantity, toBaseValue } from '../../quantity/quantity.js';
import { AMPERE, HENRY, HERTZ, OHM, PERCENT, RATIO, SECOND, VOLT } from '../../quantity/units.js';
import { ledSeriesResistor } from '../../relations/library/led.js';
import { ohmsLaw } from '../../relations/library/ohm.js';
import {
  cornerFrequency,
  rcTimeConstant,
  rlTimeConstant,
} from '../../relations/library/transient.js';
import { ledCurrentRule } from '../../relations/rules/index.js';
import { requireSolved, solve } from '../../relations/solver.js';
import type { Relation, ValidationContext, Warning } from '../../relations/types.js';
import { makeValidationContext } from '../../relations/validation.js';
import { relaxAverage, settlingTime, switchedAverage } from '../first-order.js';
import type { ChannelSpec, SimModel } from '../types.js';

/**
 * PWM: a switch chopping a supply at a fixed frequency, into one of three loads.
 *
 * - **An LED**, which has no memory: it is simply on or off, and the only interesting
 *   question is how bright the average looks. That is trap 6, answered with CIE L*.
 * - **A small DC motor**, whose winding inductance smooths the current and whose inertia
 *   smooths the speed. Its current is first order within each phase; its speed follows the
 *   average torque. A flyback diode carries the current while the switch is off, and a diode
 *   cannot carry it backwards — so when the current decays all the way to zero before the next
 *   pulse, the motor runs in discontinuous conduction, and speed stops tracking duty.
 * - **An RC low-pass filter**, the cheapest DAC there is. Its output is exactly first order in
 *   each phase, which is why its steady-state ripple has a closed form to test against.
 *
 * The frequency and the kind of load fix the timestep and the channels, so they are fixed for
 * a model's life. Everything else — duty, supply, component values — can change while it
 * runs, because watching a filter settle to a new duty cycle is the point of the demo.
 */

export type PwmLoad =
  | {
      readonly kind: 'led';
      readonly forwardVoltage: Quantity;
      readonly seriesResistance: Quantity;
    }
  | {
      readonly kind: 'motor';
      readonly resistance: Quantity;
      readonly inductance: Quantity;
      /** Mechanical load as a fraction of the motor's stall torque at this supply. */
      readonly loadTorque: Quantity;
    }
  | { readonly kind: 'rc'; readonly resistance: Quantity; readonly capacitance: Quantity };

export type PwmLoadKind = PwmLoad['kind'];

export interface PwmOptions {
  readonly frequency: Quantity;
  /** The fraction of each period the switch is on, as a ratio or a percent. */
  readonly duty: Quantity;
  readonly supply: Quantity;
  readonly load: PwmLoad;
}

export interface PwmModel extends SimModel {
  readonly loadKind: PwmLoadKind;
  /** Change duty, supply and component values mid-run. The load kind cannot change. */
  configure(next: Omit<PwmOptions, 'frequency'>): void;
}

/**
 * Duty resolution: an 8-bit timer, 256 counts per period, like `analogWrite` on an Arduino Uno.
 *
 * Real PWM is quantised, and here the quantisation does a second job. The timestep is a whole
 * number of samples per count, so every edge lands exactly on a sample. Without that, a 10%
 * duty cycle at 64 samples a period switches between samples, and a sample-by-sample mean
 * over-reads the LED's average current by 9% — measured, 1.44 mA against a true 1.32 mA —
 * while a sampled peak under-reads the filter's ripple. A demo whose meter disagrees with its
 * own closed form for reasons that are not physics would teach exactly the wrong thing.
 */
export const PWM_RESOLUTION = 256;

/** The duty cycle the timer can actually produce, and the count that produces it. */
export function quantizeDuty(duty: Quantity): { readonly duty: Quantity; readonly count: number } {
  const count = Math.round(dutyOf(duty) * PWM_RESOLUTION);
  return { duty: quantity(count / PWM_RESOLUTION, RATIO), count };
}

/**
 * The motor's speed responds to torque that depends on its own back-EMF, and that coupling is
 * advanced one slice at a time. It stays stable and accurate while a slice is short against
 * the motor's ~12 ms mechanical time constant; 50 µs keeps it a couple of hundred times shorter
 * even at a PWM frequency low enough to see each pulse.
 */
const MOTOR_LONGEST_STEP = 50e-6;

/*
 * A small brushed DC motor, the 130-size can in every hobby kit, around 5 V: about 12 000 rpm
 * unloaded, 2.5 A at stall, a 100 µs electrical and 12 ms mechanical time constant.
 *
 * The torque constant, rotor inertia and friction describe the motor rather than the circuit,
 * so they are not settings — and V·s/rad, kg·m² and N·m·s/rad would each be a new unit in the
 * Phase 1 system for the sake of one demo.
 */
const MOTOR_TORQUE_CONSTANT = 0.004; // V·s/rad, which in SI is also N·m/A
const MOTOR_INERTIA = 1e-7; // kg·m²
const MOTOR_FRICTION = 3.2e-7; // N·m·s/rad, viscous

export const SMALL_DC_MOTOR = {
  resistance: quantity(2, OHM),
  inductance: quantity(200e-6, HENRY),
} as const;

/**
 * One sample per timer count — or, for a slow motor, a whole multiple of that, so the speed
 * coupling stays inside its longest stable step without knocking edges off the sample grid.
 */
export function pwmTimestep(frequency: number, kind: PwmLoadKind): number {
  const period = 1 / frequency;
  const perCount =
    kind === 'motor' ? Math.max(1, Math.ceil(period / (MOTOR_LONGEST_STEP * PWM_RESOLUTION))) : 1;
  return period / (PWM_RESOLUTION * perCount);
}

interface Operating {
  /** The quantised duty, as a fraction. */
  readonly duty: number;
  readonly supply: number;
  readonly onCurrent: number;
  readonly resistance: number;
  readonly electricalTau: number;
  readonly loadTorque: number;
  readonly noLoadSpeed: number;
  readonly filterTau: number;
}

function check(condition: boolean, message: string): void {
  if (!condition) throw new RangeError(`pwm ${message}`);
}

/**
 * A time constant from the calculators' own relation, in seconds. Once per configuration
 * change, never per step: the step works from the number this returns (ADR 0014).
 */
function timeConstant(
  relation: Relation,
  given: readonly { readonly id: string; readonly value: Quantity }[],
): number {
  return toBaseValue(requireSolved(solve({ relations: [relation], given }), 'tau'));
}

/** The duty the timer produces: validated, then rounded to the nearest count. */
function dutyOf(duty: Quantity): number {
  const value = toBaseValue(duty);
  check(value >= 0 && value <= 1, `duty must be between 0 and 1, got ${value}`);
  return Math.round(value * PWM_RESOLUTION) / PWM_RESOLUTION;
}

function resolve(frequency: number, next: Omit<PwmOptions, 'frequency'>): Operating {
  check(
    frequency > 0 && Number.isFinite(frequency),
    `frequency must be positive, got ${frequency}`,
  );
  const duty = dutyOf(next.duty);
  const supply = toBaseValue(next.supply);
  check(supply > 0 && Number.isFinite(supply), `supply must be positive, got ${supply}`);

  const operating = {
    duty,
    supply,
    onCurrent: 0,
    resistance: 1,
    electricalTau: 0,
    loadTorque: 0,
    noLoadSpeed: 1,
    filterTau: 0,
  };

  const { load } = next;
  switch (load.kind) {
    case 'led': {
      check(toBaseValue(load.seriesResistance) > 0, 'series resistance must be positive');
      // The calculator's relation, once per change — never per step.
      const solved = solve({
        relations: [ledSeriesResistor],
        given: [
          { id: 'Vs', value: next.supply },
          { id: 'Vf', value: load.forwardVoltage },
          { id: 'Rs', value: load.seriesResistance },
        ],
      });
      return { ...operating, onCurrent: Math.max(0, toBaseValue(requireSolved(solved, 'If'))) };
    }
    case 'motor': {
      const resistance = toBaseValue(load.resistance);
      const inductance = toBaseValue(load.inductance);
      const torque = toBaseValue(load.loadTorque);
      check(resistance > 0, `motor resistance must be positive, got ${resistance}`);
      check(inductance >= 0, `motor inductance must not be negative, got ${inductance}`);
      check(torque >= 0 && torque <= 1, `load torque must be between 0 and 1 of stall`);
      const k = MOTOR_TORQUE_CONSTANT;
      return {
        ...operating,
        resistance,
        electricalTau: timeConstant(rlTimeConstant, [
          { id: 'Lind', value: load.inductance },
          { id: 'R', value: load.resistance },
        ]),
        loadTorque: (torque * k * supply) / resistance,
        noLoadSpeed: (supply * k) / (k * k + resistance * MOTOR_FRICTION),
      };
    }
    case 'rc': {
      const r = toBaseValue(load.resistance);
      const c = toBaseValue(load.capacitance);
      check(r > 0 && c > 0, 'filter resistance and capacitance must be positive');
      return {
        ...operating,
        filterTau: timeConstant(rcTimeConstant, [
          { id: 'R', value: load.resistance },
          { id: 'C', value: load.capacitance },
        ]),
      };
    }
  }
}

const SWITCH: ChannelSpec = {
  id: 'switch',
  labelKey: 'sim.channel.switch',
  unit: VOLT,
  trace: 0,
  kind: 'analog',
  latexSymbol: 'V_{sw}',
};

const CHANNELS: Record<PwmLoadKind, readonly ChannelSpec[]> = {
  led: [
    SWITCH,
    {
      id: 'ledCurrent',
      labelKey: 'sim.channel.ledCurrent',
      unit: AMPERE,
      trace: 1,
      kind: 'analog',
      latexSymbol: 'I_{LED}',
    },
  ],
  motor: [
    SWITCH,
    {
      id: 'motorCurrent',
      labelKey: 'sim.channel.motorCurrent',
      unit: AMPERE,
      trace: 1,
      kind: 'analog',
      latexSymbol: 'I_M',
    },
    {
      id: 'speed',
      labelKey: 'sim.channel.speed',
      unit: PERCENT,
      trace: 2,
      kind: 'analog',
      latexSymbol: 'n',
    },
  ],
  rc: [
    SWITCH,
    {
      id: 'output',
      labelKey: 'sim.channel.filterOutput',
      unit: VOLT,
      trace: 1,
      kind: 'analog',
      latexSymbol: 'V_{out}',
    },
  ],
};

export function createPwmModel(options: PwmOptions): PwmModel {
  const frequency = toBaseValue(options.frequency);
  const kind = options.load.kind;
  let op = resolve(frequency, options);
  const dt = pwmTimestep(frequency, kind);

  /*
   * Every step is exactly one dt — edges only fall between steps — so each first-order update's
   * exponential is a constant for a given configuration. Computing them once per change rather
   * than per step is the same arithmetic, and it took the 20 kHz motor from about 9 ms of a
   * 16.7 ms frame to a fraction of that, at 85 000 steps a frame.
   */
  const decayOver = (tau: number) => (tau > 0 ? Math.exp(-dt / tau) : 0);
  const averageOver = (tau: number) => (tau > 0 ? -Math.expm1(-dt / tau) / (dt / tau) : 0);
  const speedTau = MOTOR_INERTIA / MOTOR_FRICTION;
  const speedDecay = decayOver(speedTau);
  let filterDecay = decayOver(op.filterTau);
  let currentDecay = decayOver(op.electricalTau);
  let currentAverage = averageOver(op.electricalTau);

  /*
   * Integer time. Every edge lands on a sample, so the switch state of step n is exactly
   * `n mod samplesPerPeriod < highSamples` — no floating point anywhere near an edge. Deciding
   * it from `t mod period` instead leaves a sample that sits exactly on an edge to the rounding
   * noise of the subtraction, which flips between periods: measured, a 10% duty cycle read
   * 2% high over two hundred periods while a five-period test passed.
   */
  const samplesPerPeriod = Math.round(1 / frequency / dt);
  let highSamples = Math.round(op.duty * samplesPerPeriod);
  const switchedOn = (step: number) => step % samplesPerPeriod < highSamples;

  let steps = 0;
  let current = 0;
  let speed = 0;
  let output = 0;

  /*
   * One slice of the motor, with the switch either on or off throughout. Back-EMF is held for
   * the slice, which is what keeps this first order; the slice is short enough that it barely
   * moves. Current can only flow one way through the switch and the flyback diode, so when it
   * would cross zero the slice is split at the instant it gets there and the current stays at
   * zero for the rest.
   */
  const advanceMotor = (applied: number) => {
    const k = MOTOR_TORQUE_CONSTANT;
    const target = (applied - k * speed) / op.resistance;
    const tau = op.electricalTau;
    let average: number;

    if (current <= 0 && target <= 0) {
      current = 0;
      average = 0;
    } else if (target < 0) {
      // The one case that cannot use the precomputed factors: the current reaches zero part
      // way through the step, once per period at most, and the step has to be split there.
      const toZero = tau > 0 ? tau * Math.log((current - target) / -target) : 0;
      if (toZero < dt) {
        average = (relaxAverage(current, target, tau, toZero) * toZero) / dt;
        current = 0;
      } else {
        average = target + (current - target) * currentAverage;
        current = target + (current - target) * currentDecay;
      }
    } else {
      // relaxAverage and relax over exactly dt, with their exponentials already worked out.
      average = target + (current - target) * currentAverage;
      current = target + (current - target) * currentDecay;
    }

    const settled = (k * average - op.loadTorque) / MOTOR_FRICTION;
    speed = Math.max(0, settled + (speed - settled) * speedDecay);
  };

  return {
    id: 'pwm',
    loadKind: kind,
    channels: CHANNELS[kind],
    dt,

    configure(next) {
      if (next.load.kind !== kind) {
        throw new RangeError(
          `this model drives a ${kind} and cannot switch to a ${next.load.kind}`,
        );
      }
      op = resolve(frequency, next);
      highSamples = Math.round(op.duty * samplesPerPeriod);
      filterDecay = decayOver(op.filterTau);
      currentDecay = decayOver(op.electricalTau);
      currentAverage = averageOver(op.electricalTau);
    },

    reset() {
      steps = 0;
      current = 0;
      speed = 0;
      output = 0;
    },

    step() {
      // The switch holds one state for the whole step, because edges only ever fall between
      // steps. So there is no edge to walk, and each step is one exact first-order update.
      const applied = switchedOn(steps) ? op.supply : 0;
      steps += 1;
      // An LED has no state to carry between samples: on is on, off is off.
      if (kind === 'led') return;
      if (kind === 'rc') output = applied + (output - applied) * filterDecay;
      else advanceMotor(applied);
    },

    sample(out) {
      // The switch state reported at t is the state of the step that starts at t.
      const on = switchedOn(steps);
      out[0] = on ? op.supply : 0;
      if (kind === 'led') {
        out[1] = on ? op.onCurrent : 0;
      } else if (kind === 'rc') {
        out[1] = output;
      } else {
        out[1] = current;
        out[2] = speed / op.noLoadSpeed;
      }
    },
  };
}

// --- The static answers each demo is compared against ------------------------------------

export interface RcFilterAnalysis {
  readonly timeConstant: Quantity;
  /** 1/(2πRC), from the filter calculator's own relations — not written out here. */
  readonly corner: Quantity;
  /** How many times the PWM frequency sits above the corner. */
  readonly separation: Quantity;
  readonly average: Quantity;
  readonly minimum: Quantity;
  readonly maximum: Quantity;
  readonly ripple: Quantity;
  /** To within 2% of the final average, from a standing start. */
  readonly settling: Quantity;
}

/**
 * The filter's steady state, in closed form.
 *
 * In steady state the output rises from its minimum to its maximum while the switch is on and
 * decays back while it is off. With `a = e^(−DT/τ)` and `b = e^(−(1−D)T/τ)`, requiring the cycle
 * to close gives `Vmax = Vs·(1 − a) / (1 − a·b)` and `Vmin = Vmax·b`. For T ≪ τ the ripple is
 * close to `Vs·D·(1 − D)·T/τ` — which is the whole lesson: it falls in proportion to how far the
 * corner sits below the PWM frequency.
 */
export function analyseRcFilter(options: {
  readonly frequency: Quantity;
  readonly duty: Quantity;
  readonly supply: Quantity;
  readonly resistance: Quantity;
  readonly capacitance: Quantity;
}): RcFilterAnalysis {
  const f = toBaseValue(options.frequency);
  const duty = dutyOf(options.duty);
  const supply = toBaseValue(options.supply);
  // τ and the corner come from the same relations the filter calculator solves.
  const filter = solve({
    relations: [rcTimeConstant, cornerFrequency],
    given: [
      { id: 'R', value: options.resistance },
      { id: 'C', value: options.capacitance },
    ],
  });
  const tau = toBaseValue(requireSolved(filter, 'tau'));
  check(f > 0 && tau > 0 && supply > 0, 'filter analysis needs positive values');

  const period = 1 / f;
  // expm1 keeps these honest when T ≪ τ, which is exactly the regime a good filter is in.
  const riseFraction = -Math.expm1((-duty * period) / tau);
  const cycleFraction = -Math.expm1(-period / tau);
  const maximum = (supply * riseFraction) / cycleFraction;
  const minimum = maximum * Math.exp((-(1 - duty) * period) / tau);
  const corner = toBaseValue(requireSolved(filter, 'fc'));

  return {
    timeConstant: quantity(tau, SECOND),
    corner: quantity(corner, HERTZ),
    separation: quantity(f / corner, RATIO),
    average: quantity(switchedAverage(supply, duty), VOLT),
    minimum: quantity(minimum, VOLT),
    maximum: quantity(maximum, VOLT),
    ripple: quantity(maximum - minimum, VOLT),
    settling: quantity(settlingTime(tau, 0.02), SECOND),
  };
}

export interface LedPwmAnalysis {
  readonly onCurrent: Quantity;
  readonly averageCurrent: Quantity;
  readonly averageVoltage: Quantity;
  /** Duty cycle: what a linear model claims the eye sees. */
  readonly linearBrightness: Quantity;
  /** CIE L* of the average light, relative to the same LED fully on. What the eye does see. */
  readonly perceivedBrightness: Quantity;
  readonly conducts: boolean;
  readonly warnings: readonly Warning[];
}

export function analyseLedPwm(options: {
  readonly duty: Quantity;
  readonly supply: Quantity;
  readonly forwardVoltage: Quantity;
  readonly seriesResistance: Quantity;
  readonly maximumCurrent?: Quantity;
}): LedPwmAnalysis {
  const duty = dutyOf(options.duty);
  const outcome = solve({
    relations: [ledSeriesResistor],
    given: [
      { id: 'Vs', value: options.supply },
      { id: 'Vf', value: options.forwardVoltage },
      { id: 'Rs', value: options.seriesResistance },
      ...(options.maximumCurrent ? [{ id: 'IfMax', value: options.maximumCurrent }] : []),
    ],
    rules: [ledCurrentRule],
  });
  const solved = toBaseValue(requireSolved(outcome, 'If'));
  const conducts = solved > 0;
  const on = conducts ? solved : 0;

  return {
    onCurrent: quantity(on, AMPERE),
    averageCurrent: quantity(switchedAverage(on, duty), AMPERE),
    averageVoltage: quantity(switchedAverage(toBaseValue(options.supply), duty), VOLT),
    linearBrightness: quantity(conducts ? duty * 100 : 0, PERCENT),
    perceivedBrightness: quantity(conducts ? lightnessFromLuminance(duty) : 0, PERCENT),
    conducts,
    warnings: conducts ? outcome.warnings : [],
  };
}

export interface MotorPwmAnalysis {
  readonly averageVoltage: Quantity;
  /** Supply over winding resistance — Ohm's law, and what the motor draws the instant it starts. */
  readonly stallCurrent: Quantity;
  readonly electricalTimeConstant: Quantity;
  readonly period: Quantity;
  /**
   * Speed as a fraction of no-load speed, assuming the current never reaches zero: exactly the
   * duty cycle less the load. In steady state the average voltage is `D·Vs`, the average torque
   * balances friction plus the load, and the algebra leaves `n = D − load`.
   *
   * The assumption fails more easily than it looks. Unloaded, this motor averages ~50 mA against
   * ~300 mA of ripple even at 20 kHz, so its current reaches zero every period and it runs
   * faster than this predicts. The simulation shows that; this number cannot.
   */
  readonly expectedSpeed: Quantity;
}

export function analyseMotorPwm(options: {
  readonly frequency: Quantity;
  readonly duty: Quantity;
  readonly supply: Quantity;
  readonly resistance: Quantity;
  readonly inductance: Quantity;
  readonly loadTorque: Quantity;
}): MotorPwmAnalysis {
  const duty = dutyOf(options.duty);
  const load = toBaseValue(options.loadTorque);
  const stall = requireSolved(
    solve({
      relations: [ohmsLaw],
      given: [
        { id: 'V', value: options.supply },
        { id: 'R', value: options.resistance },
      ],
    }),
    'I',
  );

  return {
    averageVoltage: quantity(switchedAverage(toBaseValue(options.supply), duty), VOLT),
    stallCurrent: stall,
    electricalTimeConstant: requireSolved(
      solve({
        relations: [rlTimeConstant],
        given: [
          { id: 'Lind', value: options.inductance },
          { id: 'R', value: options.resistance },
        ],
      }),
      'tau',
    ),
    period: quantity(1 / toBaseValue(options.frequency), SECOND),
    expectedSpeed: quantity(Math.max(0, duty - load) * 100, PERCENT),
  };
}

/**
 * How bright an LED looks at `current` compared with the same LED at `full` — CIE L* of the
 * relative light output, since an LED's light is close to proportional to its current.
 */
export function perceivedBrightness(current: Quantity, full: Quantity): Quantity {
  const reference = toBaseValue(full);
  const relative = reference > 0 ? toBaseValue(current) / reference : 0;
  return quantity(lightnessFromLuminance(relative), PERCENT);
}

/** A context for `pwmFilterRule`, checked by the same engine as every calculator's rules. */
export function pwmFilterContext(analysis: RcFilterAnalysis, supply: Quantity): ValidationContext {
  return makeValidationContext(
    new Map([
      ['separation', analysis.separation],
      ['ripple', analysis.ripple],
      ['Vs', supply],
    ]),
    new Map(),
    [],
  );
}
