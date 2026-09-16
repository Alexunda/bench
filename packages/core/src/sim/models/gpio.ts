import { type Quantity, quantity, toBaseValue } from '../../quantity/quantity.js';
import { AMPERE, PERCENT, RATIO, SECOND, VOLT, WATT } from '../../quantity/units.js';
import { ledSeriesResistor } from '../../relations/library/led.js';
import { ledCurrentRule } from '../../relations/rules/index.js';
import { requireSolved, solve } from '../../relations/solver.js';
import type { Warning } from '../../relations/types.js';
import {
  nextSquareEdge,
  relax,
  riseTimeToTau,
  type SquareProgram,
  squareLevelAt,
  switchedAverage,
  tauToRiseTime,
} from '../first-order.js';
import type { ChannelSpec, SimModel } from '../types.js';

/**
 * A microcontroller pin running the four-line program every embedded course starts with:
 * set high, delay, set low, delay, forever — driving an LED through a series resistor.
 *
 * The pin does not switch instantly. Its output stage charges whatever capacitance hangs on
 * the trace, so each edge is a first-order response with the rise and fall times a datasheet
 * prints, integrated exactly. The LED current follows the pin voltage: nothing flows until the
 * pin clears the forward voltage.
 *
 * Two logic channels show the thing worth seeing. `commanded` is what the program asked for,
 * and changes the instant the program says so. `readBack` is what a CMOS input on the same
 * net would report: it goes high only once the pin passes 70% of the supply, and low only
 * below 30%, with hysteresis between. On a real board those two disagree for exactly as long
 * as an edge takes to cross the threshold.
 *
 * **Timescales.** A real edge takes nanoseconds and a blink delay takes hundreds of
 * milliseconds, eight orders of magnitude apart. The timestep follows the program, which is
 * what the scope and the logic analyser need to show, and the exact integration keeps every
 * sample correct however much faster the edge is. The edge itself is shown by `gpioEdge`,
 * which evaluates the very same `relax` on a timescale of its own — so the zoomed-in view and
 * the running simulation cannot disagree about the physics.
 */

export interface GpioOptions {
  readonly highTime: Quantity;
  readonly lowTime: Quantity;
  /** The pin's high level: the MCU's supply, less whatever its output stage drops. */
  readonly supply: Quantity;
  /** 10% to 90%, as the datasheet defines it. Zero is an ideal edge. */
  readonly riseTime: Quantity;
  /** 90% to 10%. */
  readonly fallTime: Quantity;
  readonly forwardVoltage: Quantity;
  readonly seriesResistance: Quantity;
}

/** CMOS input thresholds as fractions of the supply: V_IH = 0.7·VDD, V_IL = 0.3·VDD. */
export const CMOS_INPUT_HIGH = 0.7;
export const CMOS_INPUT_LOW = 0.3;

/** A thousand samples per program cycle would do; two thousand leaves the edges crisp. */
const SAMPLES_PER_CYCLE = 2000;
const SLOWEST_STEP = 500e-6;
const FASTEST_STEP = 1e-6;

function snapDown125(value: number): number {
  const decade = 10 ** Math.floor(Math.log10(value));
  const mantissa = value / decade;
  // A hair of tolerance, because 2e-4 / 1e-4 is 1.9999999999999998 and would snap to 1.
  const step = mantissa >= 5 - 1e-9 ? 5 : mantissa >= 2 - 1e-9 ? 2 : 1;
  return step * decade;
}

/**
 * The timestep for a program of this period: a round number, so the scope's time per
 * division lands on whole samples, and bounded so neither a very fast nor a very slow blink
 * runs away with the frame budget.
 */
export function gpioTimestep(period: number): number {
  const rough = Math.min(SLOWEST_STEP, Math.max(FASTEST_STEP, period / SAMPLES_PER_CYCLE));
  return snapDown125(rough);
}

interface Resolved {
  readonly program: SquareProgram;
  readonly high: number;
  readonly tauRise: number;
  readonly tauFall: number;
  readonly forward: number;
  readonly series: number;
}

function resolve(options: GpioOptions): Resolved {
  const highTime = toBaseValue(options.highTime);
  const lowTime = toBaseValue(options.lowTime);
  const high = toBaseValue(options.supply);
  const rise = toBaseValue(options.riseTime);
  const fall = toBaseValue(options.fallTime);
  const forward = toBaseValue(options.forwardVoltage);
  const series = toBaseValue(options.seriesResistance);

  const checks: readonly [boolean, string][] = [
    [highTime > 0 && Number.isFinite(highTime), `high time must be positive, got ${highTime}`],
    [lowTime > 0 && Number.isFinite(lowTime), `low time must be positive, got ${lowTime}`],
    [high > 0 && Number.isFinite(high), `pin supply must be positive, got ${high}`],
    [rise >= 0 && Number.isFinite(rise), `rise time must not be negative, got ${rise}`],
    [fall >= 0 && Number.isFinite(fall), `fall time must not be negative, got ${fall}`],
    [forward >= 0 && Number.isFinite(forward), `forward voltage must not be negative`],
    [series > 0 && Number.isFinite(series), `series resistance must be positive, got ${series}`],
  ];
  for (const [ok, message] of checks) if (!ok) throw new RangeError(`gpio ${message}`);

  return {
    program: { period: highTime + lowTime, high: highTime },
    high,
    tauRise: riseTimeToTau(rise),
    tauFall: riseTimeToTau(fall),
    forward,
    series,
  };
}

export function createGpioModel(options: GpioOptions): SimModel {
  const r = resolve(options);
  const dt = gpioTimestep(r.program.period);
  const inputHigh = CMOS_INPUT_HIGH * r.high;
  const inputLow = CMOS_INPUT_LOW * r.high;

  const channels: ChannelSpec[] = [
    {
      id: 'pin',
      labelKey: 'sim.channel.pin',
      unit: VOLT,
      trace: 0,
      kind: 'analog',
      latexSymbol: 'V_{pin}',
    },
    {
      id: 'ledCurrent',
      labelKey: 'sim.channel.ledCurrent',
      unit: AMPERE,
      trace: 1,
      kind: 'analog',
      latexSymbol: 'I_{LED}',
    },
    { id: 'commanded', labelKey: 'sim.channel.commanded', unit: RATIO, trace: 2, kind: 'logic' },
    { id: 'readBack', labelKey: 'sim.channel.readBack', unit: RATIO, trace: 3, kind: 'logic' },
  ];

  let steps = 0;
  let pin = 0;
  let readBack = 0;

  const watchThresholds = () => {
    if (pin >= inputHigh) readBack = 1;
    else if (pin <= inputLow) readBack = 0;
  };

  return {
    id: 'gpio',
    channels,
    dt,

    reset() {
      // Power-on: the pin is low, and the first line of the program is about to drive it high.
      steps = 0;
      pin = 0;
      readBack = 0;
    },

    step() {
      let from = steps * dt;
      steps += 1;
      const to = steps * dt;
      // Walk every program edge inside the step, so an edge that falls between two samples
      // still starts at the instant the program switched rather than at the next sample.
      while (from < to) {
        const until = Math.min(nextSquareEdge(from, r.program), to);
        const driving = squareLevelAt((from + until) / 2, r.program);
        pin = relax(pin, driving ? r.high : 0, driving ? r.tauRise : r.tauFall, until - from);
        watchThresholds();
        from = until;
      }
    },

    sample(out) {
      out[0] = pin;
      out[1] = pin > r.forward ? (pin - r.forward) / r.series : 0;
      // The level of the step that starts here. At an instant that is exactly an edge,
      // `t mod period` leaves "before or after" to rounding noise; half a step in, it is
      // unambiguous — and it matches the switch convention every other simulator uses.
      out[2] = squareLevelAt((steps + 0.5) * dt, r.program) ? 1 : 0;
      out[3] = readBack;
    },
  };
}

export interface GpioOperatingPoint {
  /** While the pin is high, from the same relation the LED resistor calculator solves. */
  readonly onCurrent: Quantity;
  /** Over a whole program cycle. The edges are too short to matter at any realistic delay. */
  readonly averageCurrent: Quantity;
  readonly duty: Quantity;
  /** In the series resistor while the pin is high. */
  readonly resistorPower: Quantity;
  /** False when the pin cannot even reach the LED's forward voltage. */
  readonly conducts: boolean;
  readonly warnings: readonly Warning[];
}

/**
 * The static answer to "what current does this draw", solved by `ledSeriesResistor` and
 * checked by `ledCurrentRule` — the calculator's relation and the calculator's rule, so the
 * demo's link to that calculator shows the very same number.
 */
export function gpioOperatingPoint(
  options: GpioOptions,
  maximumCurrent?: Quantity,
): GpioOperatingPoint {
  const r = resolve(options);
  const outcome = solve({
    relations: [ledSeriesResistor],
    given: [
      { id: 'Vs', value: options.supply },
      { id: 'Vf', value: options.forwardVoltage },
      { id: 'Rs', value: options.seriesResistance },
      ...(maximumCurrent ? [{ id: 'IfMax', value: maximumCurrent }] : []),
    ],
    rules: [ledCurrentRule],
  });

  const solved = toBaseValue(requireSolved(outcome, 'If'));
  const conducts = solved > 0;
  const on = conducts ? solved : 0;
  const duty = r.program.high / r.program.period;

  return {
    onCurrent: quantity(on, AMPERE),
    averageCurrent: quantity(switchedAverage(on, duty), AMPERE),
    duty: quantity(duty * 100, PERCENT),
    resistorPower: conducts ? requireSolved(outcome, 'Ps') : quantity(0, WATT),
    conducts,
    warnings: conducts ? outcome.warnings : [],
  };
}

export type EdgeDirection = 'rising' | 'falling';

export interface GpioEdge {
  /** Relative to the instant the program switched the pin. */
  readonly times: readonly Quantity[];
  readonly pin: readonly Quantity[];
  /** What an ideal edge would do: the program's own step. */
  readonly ideal: readonly Quantity[];
  /** 10–90% for a rising edge, 90–10% for a falling one. */
  readonly transition: Quantity;
  /** When a CMOS input on the same net reports the change. */
  readonly logicDelay: Quantity;
  /** The level that input switches at: V_IH rising, V_IL falling. */
  readonly threshold: Quantity;
}

/**
 * One edge, zoomed in far enough to see its shape.
 *
 * The window runs from a quarter of the view before the switch to four transition times after
 * it, from a fully settled start. A zero transition time is an ideal edge, drawn over a
 * nominal nanosecond so the step still has somewhere to be.
 */
export function gpioEdge(options: GpioOptions, direction: EdgeDirection, samples = 240): GpioEdge {
  const r = resolve(options);
  const rising = direction === 'rising';
  const tau = rising ? r.tauRise : r.tauFall;
  const transition = tauToRiseTime(tau);
  const span = transition > 0 ? 4 * transition : 1e-9;
  const start = -span / 4;
  const [from, to] = rising ? [0, r.high] : [r.high, 0];
  const threshold = (rising ? CMOS_INPUT_HIGH : CMOS_INPUT_LOW) * r.high;

  const count = Math.max(2, samples);
  const times: Quantity[] = [];
  const pin: Quantity[] = [];
  const ideal: Quantity[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = start + (i / (count - 1)) * (span - start);
    times.push(quantity(t, SECOND));
    pin.push(quantity(t < 0 ? from : relax(from, to, tau, t), VOLT));
    ideal.push(quantity(t < 0 ? from : to, VOLT));
  }

  // Solving relax for the threshold crossing: rising, V·(1 − e^(−t/τ)) = V_IH;
  // falling, V·e^(−t/τ) = V_IL.
  const delay =
    tau <= 0
      ? 0
      : rising
        ? tau * Math.log(r.high / (r.high - threshold))
        : tau * Math.log(r.high / threshold);

  return {
    times,
    pin,
    ideal,
    transition: quantity(transition, SECOND),
    logicDelay: quantity(delay, SECOND),
    threshold: quantity(threshold, VOLT),
  };
}

export interface ProgramPosition {
  /**
   * The line now executing, counting from zero: `set high`, `delay`, `set low`, `delay`. The
   * two set lines take no time, so the answer is always one of the delays — 1 or 3 — and the
   * line before it is the one that has just run.
   */
  readonly line: 1 | 3;
  readonly elapsed: Quantity;
  readonly progress: Quantity;
}

/** Where the blink loop is at a given simulated time, for the program listing to follow. */
export function gpioProgramPosition(options: GpioOptions, time: Quantity): ProgramPosition {
  const { program } = resolve(options);
  const t = Math.max(0, toBaseValue(time));
  const phase = t - Math.floor(t / program.period) * program.period;
  const high = phase < program.high;
  const elapsed = high ? phase : phase - program.high;
  const duration = high ? program.high : program.period - program.high;
  return {
    line: high ? 1 : 3,
    elapsed: quantity(elapsed, SECOND),
    progress: quantity(Math.min(1, elapsed / duration), RATIO),
  };
}
