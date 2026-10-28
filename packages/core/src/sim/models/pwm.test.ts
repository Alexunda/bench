import { describe, expect, it } from 'vitest';

import { quantity, toBaseValue } from '../../quantity/quantity.js';
import { AMPERE, FARAD, HENRY, HERTZ, OHM, PERCENT, RATIO, VOLT } from '../../quantity/units.js';
import { ledSeriesResistor } from '../../relations/library/led.js';
import { cornerFrequency, rcTimeConstant } from '../../relations/library/transient.js';
import { requireSolved, solve } from '../../relations/solver.js';
import { pwmFilterRule } from '../../relations/rules/index.js';
import { evaluateRules } from '../../relations/validation.js';
import { expectClose } from '../../test-support/close.js';
import { createSignalBuffer } from '../buffer.js';
import { createEngine } from '../engine.js';
import { maximum, mean, minimum } from '../measure.js';
import {
  analyseLedPwm,
  analyseMotorPwm,
  analyseRcFilter,
  createPwmModel,
  perceivedBrightness,
  pwmFilterContext,
  type PwmLoad,
  type PwmOptions,
  PWM_RESOLUTION,
  pwmTimestep,
  quantizeDuty,
  SMALL_DC_MOTOR,
} from './pwm.js';

const base = (q: unknown) => toBaseValue(q as never);

const LED: PwmLoad = {
  kind: 'led',
  forwardVoltage: quantity(2.1, VOLT),
  seriesResistance: quantity(220, OHM),
};
const RC: PwmLoad = {
  kind: 'rc',
  resistance: quantity(1000, OHM),
  capacitance: quantity(10e-6, FARAD),
};
const motor = (load = 0): PwmLoad => ({
  kind: 'motor',
  resistance: SMALL_DC_MOTOR.resistance,
  inductance: SMALL_DC_MOTOR.inductance,
  loadTorque: quantity(load, RATIO),
});

const options = (load: PwmLoad, overrides: Partial<PwmOptions> = {}): PwmOptions => ({
  frequency: quantity(1000, HERTZ),
  duty: quantity(0.25, RATIO),
  supply: quantity(5, VOLT),
  load,
  ...overrides,
});

function run(opts: PwmOptions, capacity = 1 << 12) {
  const model = createPwmModel(opts);
  const buffer = createSignalBuffer(model.channels, capacity);
  const engine = createEngine({ model, buffer, seed: 1 });
  const periodSteps = Math.round(1 / base(opts.frequency) / model.dt);
  /** The last whole period, as a half-open window of buffer indices. */
  const lastPeriod = () => [buffer.length - 1 - periodSteps, buffer.length - 1] as const;
  return { model, buffer, engine, periodSteps, lastPeriod };
}

describe('pwm timestep', () => {
  it.each([
    { f: 1000, kind: 'led' as const, dt: 1e-3 / 256 },
    { f: 1000, kind: 'rc' as const, dt: 1e-3 / 256 },
    { f: 20_000, kind: 'motor' as const, dt: 50e-6 / 256 },
    { f: 100, kind: 'motor' as const, dt: 10e-3 / 256 },
    { f: 10, kind: 'motor' as const, dt: 100e-3 / 2048, why: 'eight samples a count, under 50 µs' },
  ])('$f Hz into $kind steps every $dt s', ({ f, kind, dt }) => {
    expectClose(pwmTimestep(f, kind), dt, 1e-12);
  });

  it('always puts a whole number of samples in each timer count', () => {
    for (const f of [7, 10, 33, 100, 440, 1000, 20_000]) {
      const samples = 1 / f / pwmTimestep(f, 'motor');
      expectClose(samples % PWM_RESOLUTION, 0, 1e-9);
      expect(pwmTimestep(f, 'motor')).toBeLessThanOrEqual(50e-6 + 1e-15);
    }
  });
});

describe('duty quantisation', () => {
  it.each([
    { requested: 0.5, count: 128, why: 'half is exact' },
    { requested: 0.25, count: 64, why: 'so is a quarter' },
    { requested: 0.1, count: 26, why: '10% is 25.6 counts, and the timer can only do 26' },
    { requested: 0.001, count: 0, why: 'below half a count is off' },
    { requested: 1, count: 256, why: 'fully on' },
  ])('$requested → $count/256 ($why)', ({ requested, count }) => {
    const result = quantizeDuty(quantity(requested, RATIO));
    expect(result.count).toBe(count);
    expectClose(base(result.duty), count / 256, 1e-12);
  });

  it('measures exactly what the analysis predicts at a duty that is not a round count', () => {
    // The regression this exists for: 10% at 64 samples a period read 1.44 mA against 1.32 mA.
    const opts = options(LED, { duty: quantity(10, PERCENT) });
    const { engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(5 * periodSteps);
    const analysis = analyseLedPwm({
      duty: opts.duty,
      supply: opts.supply,
      forwardVoltage: quantity(2.1, VOLT),
      seriesResistance: quantity(220, OHM),
    });
    const [from, to] = lastPeriod();
    expectClose(base(mean(buffer, 1, from, to)), base(analysis.averageCurrent), 1e-12);
    expectClose(base(analysis.linearBrightness), 26 / 256, 1e-12);
  });
});

describe('RC low-pass filter', () => {
  it('settles to exactly the ripple the closed form predicts', () => {
    // τ = 10 ms against a 1 ms period. Both edges land on samples, so the sampled extremes are
    // the true ones. Thirty time constants in, the start is forgotten.
    const opts = options(RC);
    const { engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(300 * periodSteps);

    const expected = analyseRcFilter({
      frequency: opts.frequency,
      duty: opts.duty,
      supply: opts.supply,
      resistance: quantity(1000, OHM),
      capacitance: quantity(10e-6, FARAD),
    });
    const [from, to] = lastPeriod();
    expectClose(base(maximum(buffer, 1, from, to + 1)), base(expected.maximum), 1e-9);
    expectClose(base(minimum(buffer, 1, from, to + 1)), base(expected.minimum), 1e-9);
    // A linear filter passes DC with a gain of exactly one.
    expectClose(base(mean(buffer, 1, from, to)), 1.25, 1e-3);
  });

  /*
   * ADR 0014's promise, kept: the PWM demo's corner and time constant are the filter
   * calculator's, solved from the same relations, so the demo and its calculator link cannot
   * disagree.
   */
  it('takes its corner and time constant from the filter calculator’s relations', () => {
    const analysis = analyseRcFilter({
      frequency: quantity(1000, HERTZ),
      duty: quantity(0.25, RATIO),
      supply: quantity(5, VOLT),
      resistance: quantity(4700, OHM),
      capacitance: quantity(220e-9, FARAD),
    });
    const calculator = solve({
      relations: [rcTimeConstant, cornerFrequency],
      given: [
        { id: 'R', value: quantity(4700, OHM) },
        { id: 'C', value: quantity(220e-9, FARAD) },
      ],
    });

    expect(base(analysis.corner)).toBe(base(requireSolved(calculator, 'fc')));
    expect(base(analysis.timeConstant)).toBe(base(requireSolved(calculator, 'tau')));
  });

  it('agrees with the textbook approximation when the period is short against τ', () => {
    // Vs·D·(1 − D)·T/τ = 5 · 0.25 · 0.75 · 0.1
    const analysis = analyseRcFilter({
      frequency: quantity(1000, HERTZ),
      duty: quantity(0.25, RATIO),
      supply: quantity(5, VOLT),
      resistance: quantity(1000, OHM),
      capacitance: quantity(10e-6, FARAD),
    });
    expectClose(base(analysis.ripple), 0.09375, 2e-3);
    expectClose(base(analysis.corner), 1 / (2 * Math.PI * 0.01), 1e-12);
    expectClose(base(analysis.separation), 1000 * 2 * Math.PI * 0.01, 1e-12);
  });

  it('halves its ripple when the corner moves an octave further below the PWM frequency', () => {
    const ripple = (capacitance: number) =>
      base(
        analyseRcFilter({
          frequency: quantity(1000, HERTZ),
          duty: quantity(0.5, RATIO),
          supply: quantity(5, VOLT),
          resistance: quantity(1000, OHM),
          capacitance: quantity(capacitance, FARAD),
        }).ripple,
      );
    expectClose(ripple(100e-6) / ripple(200e-6), 2, 1e-3);
  });

  it.each([
    { duty: 0, value: 0, why: 'never on' },
    { duty: 1, value: 5, why: 'always on' },
  ])('has no ripple at all at $duty duty ($why)', ({ duty, value }) => {
    const analysis = analyseRcFilter({
      frequency: quantity(1000, HERTZ),
      duty: quantity(duty, RATIO),
      supply: quantity(5, VOLT),
      resistance: quantity(1000, OHM),
      capacitance: quantity(10e-6, FARAD),
    });
    expectClose(base(analysis.maximum), value, 1e-12);
    expectClose(base(analysis.ripple), 0, 1e-12);
  });

  it('settles to within 2% of its average in about four time constants', () => {
    const opts = options(RC);
    const { engine, buffer, periodSteps } = run(opts, 1 << 14);
    const settling = base(
      analyseRcFilter({
        frequency: opts.frequency,
        duty: opts.duty,
        supply: opts.supply,
        resistance: quantity(1000, OHM),
        capacitance: quantity(10e-6, FARAD),
      }).settling,
    );
    expectClose(settling, 0.01 * Math.log(50), 1e-12);

    // Just before settling it is still more than 2% short; just after, within it.
    const { dt } = createPwmModel(opts);
    engine.advance(Math.floor((0.9 * settling) / dt));
    const early = base(mean(buffer, 1, buffer.length - 1 - periodSteps, buffer.length - 1));
    expect(early).toBeLessThan(1.25 * 0.98);
    engine.advance(Math.floor((0.3 * settling) / dt));
    const late = base(mean(buffer, 1, buffer.length - 1 - periodSteps, buffer.length - 1));
    expect(late).toBeGreaterThan(1.25 * 0.98);
  });

  it('follows a new duty cycle without restarting', () => {
    const opts = options(RC);
    const { model, engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(300 * periodSteps);
    model.configure({ ...opts, duty: quantity(75, PERCENT) });
    const before = engine.steps;
    engine.advance(300 * periodSteps);
    expect(engine.steps).toBe(before + 300 * periodSteps);
    const [from, to] = lastPeriod();
    expectClose(base(mean(buffer, 1, from, to)), 3.75, 1e-3);
  });
});

describe('LED', () => {
  it('draws the calculator’s on-current while the switch is on, and nothing while it is off', () => {
    const opts = options(LED);
    const { engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(5 * periodSteps);
    const onCurrent = base(
      solve({
        relations: [ledSeriesResistor],
        given: [
          { id: 'Vs', value: quantity(5, VOLT) },
          { id: 'Vf', value: quantity(2.1, VOLT) },
          { id: 'Rs', value: quantity(220, OHM) },
        ],
      }).values.get('If'),
    );
    const [from, to] = lastPeriod();
    expectClose(base(maximum(buffer, 1, from, to)), onCurrent, 1e-12);
    expect(base(minimum(buffer, 1, from, to))).toBe(0);
    // 64 of 256 samples on: exactly a quarter of the on-current on average.
    expectClose(base(mean(buffer, 1, from, to)), onCurrent / 4, 1e-12);
  });

  it.each([
    // An eighth is a whole count, and ∛(1/8) is exactly ½: 116·½ − 16 = 42.
    { duty: 0.125, linear: 12.5, perceived: 42 },
    { duty: 0.5, linear: 50, perceived: 76.069 },
    { duty: 1, linear: 100, perceived: 100 },
    { duty: 0, linear: 0, perceived: 0 },
  ])('at $duty duty looks $perceived% bright, not $linear%', ({ duty, linear, perceived }) => {
    const analysis = analyseLedPwm({
      duty: quantity(duty, RATIO),
      supply: quantity(5, VOLT),
      forwardVoltage: quantity(2.1, VOLT),
      seriesResistance: quantity(220, OHM),
    });
    expectClose(base(analysis.linearBrightness) * 100, linear, 1e-9);
    expectClose(base(analysis.perceivedBrightness) * 100, perceived, 1e-4);
  });

  it('averages current and voltage in proportion to duty', () => {
    const analysis = analyseLedPwm({
      duty: quantity(0.25, RATIO),
      supply: quantity(5, VOLT),
      forwardVoltage: quantity(2.1, VOLT),
      seriesResistance: quantity(220, OHM),
    });
    expectClose(base(analysis.onCurrent), 2.9 / 220, 1e-12);
    expectClose(base(analysis.averageCurrent), 2.9 / 880, 1e-12);
    expectClose(base(analysis.averageVoltage), 1.25, 1e-12);
  });

  it('checks the on-current against the part’s maximum with the calculator’s rule', () => {
    const analysis = analyseLedPwm({
      duty: quantity(0.25, RATIO),
      supply: quantity(12, VOLT),
      forwardVoltage: quantity(2.1, VOLT),
      seriesResistance: quantity(220, OHM),
      maximumCurrent: quantity(20e-3, AMPERE),
    });
    expect(analysis.warnings.map((w) => w.severity)).toEqual(['danger']);
  });

  it('stays dark, rather than going negative, when the supply cannot reach Vf', () => {
    const analysis = analyseLedPwm({
      duty: quantity(0.5, RATIO),
      supply: quantity(1.5, VOLT),
      forwardVoltage: quantity(2.1, VOLT),
      seriesResistance: quantity(220, OHM),
    });
    expect(analysis.conducts).toBe(false);
    expect(base(analysis.perceivedBrightness)).toBe(0);
    const { engine, buffer } = run(options(LED, { supply: quantity(1.5, VOLT) }));
    engine.advance(64);
    expect(base(maximum(buffer, 1))).toBe(0);
  });
});

describe('DC motor', () => {
  it('runs at duty minus load once the load keeps the current from reaching zero', () => {
    // 20 kHz is a 50 µs period against a 100 µs electrical time constant, so the ripple is about
    // 0.3 A. A 20% load holds the average near 0.5 A, well clear of it: continuous conduction,
    // and the textbook result n = D − load. Ten mechanical time constants in, speed is steady.
    const opts = options(motor(0.2), {
      frequency: quantity(20_000, HERTZ),
      duty: quantity(0.5, RATIO),
    });
    const { engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(2400 * periodSteps);
    const [from, to] = lastPeriod();
    expect(base(minimum(buffer, 1, from, to))).toBeGreaterThan(0);
    expectClose(base(mean(buffer, 2, from, to)), 0.3, 2e-3);
  });

  it('runs faster than its duty cycle unloaded, even at 20 kHz', () => {
    // With nothing to drive, the motor needs only ~50 mA on average — less than the ripple. The
    // current reaches zero every period, the terminals float up to the back-EMF while the diode
    // blocks, and the motor sees more than D·Vs. Proportional speed control needs a load, or
    // more inductance, or a higher frequency still.
    const opts = options(motor(), {
      frequency: quantity(20_000, HERTZ),
      duty: quantity(0.5, RATIO),
    });
    const { engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(2400 * periodSteps);
    const [from, to] = lastPeriod();
    expect(base(minimum(buffer, 1, from, to))).toBe(0);
    expect(base(mean(buffer, 2, from, to))).toBeGreaterThan(0.5 * 1.05);
  });

  it('loses exactly the load fraction from that speed', () => {
    const opts = options(motor(0.1), {
      frequency: quantity(20_000, HERTZ),
      duty: quantity(0.5, RATIO),
    });
    const { engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(2400 * periodSteps);
    const [from, to] = lastPeriod();
    const expected = analyseMotorPwm({
      frequency: opts.frequency,
      duty: opts.duty,
      supply: opts.supply,
      resistance: SMALL_DC_MOTOR.resistance,
      inductance: SMALL_DC_MOTOR.inductance,
      loadTorque: quantity(0.1, RATIO),
    });
    expectClose(base(mean(buffer, 2, from, to)), base(expected.expectedSpeed), 2e-3);
  });

  it('runs faster than its duty cycle once the current reaches zero every period', () => {
    // At 500 Hz the 1.4 ms off-time is fourteen electrical time constants: the winding empties
    // long before the next pulse. While the diode blocks, the terminals sit at the back-EMF
    // rather than at zero, so the motor sees more than D·Vs on average.
    const opts = options(motor(), { frequency: quantity(500, HERTZ), duty: quantity(0.3, RATIO) });
    const { engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(150 * periodSteps);
    const [from, to] = lastPeriod();
    expect(base(minimum(buffer, 1, from, to))).toBe(0);
    expect(base(mean(buffer, 2, from, to))).toBeGreaterThan(0.3 * 1.05);
  });

  it('never carries current backwards through the diode', () => {
    const opts = options(motor(0.3), {
      frequency: quantity(200, HERTZ),
      duty: quantity(0.2, RATIO),
    });
    const { engine, buffer } = run(opts, 1 << 16);
    engine.advance(40_000);
    expect(base(minimum(buffer, 1))).toBeGreaterThanOrEqual(0);
    expect(base(minimum(buffer, 2))).toBeGreaterThanOrEqual(0);
  });

  it('handles an ideal winding with no inductance, where current follows the switch at once', () => {
    const opts = options({ ...motor(0.2), inductance: quantity(0, HENRY) } as PwmLoad, {
      frequency: quantity(1000, HERTZ),
      duty: quantity(0.5, RATIO),
    });
    const { engine, buffer, periodSteps, lastPeriod } = run(opts);
    engine.advance(300 * periodSteps);
    const [from, to] = lastPeriod();
    // With no inductance the current is zero the instant the switch opens.
    expect(base(minimum(buffer, 1, from, to))).toBe(0);
    expect(base(mean(buffer, 2, from, to))).toBeGreaterThan(0);
  });

  it('comes to rest under a load it cannot overcome', () => {
    const opts = options(motor(0.9), {
      duty: quantity(0.5, RATIO),
      frequency: quantity(20_000, HERTZ),
    });
    const { engine, buffer, periodSteps } = run(opts);
    engine.advance(2400 * periodSteps);
    expect(base(buffer.latest(2))).toBe(0);
  });

  it('reports the static quantities its link to Ohm’s law is about', () => {
    const analysis = analyseMotorPwm({
      frequency: quantity(20_000, HERTZ),
      duty: quantity(0.5, RATIO),
      supply: quantity(5, VOLT),
      resistance: quantity(2, OHM),
      inductance: quantity(200e-6, HENRY),
      loadTorque: quantity(0, RATIO),
    });
    expectClose(base(analysis.stallCurrent), 2.5, 1e-12);
    expectClose(base(analysis.electricalTimeConstant), 100e-6, 1e-12);
    expectClose(base(analysis.period), 50e-6, 1e-12);
    expectClose(base(analysis.averageVoltage), 2.5, 1e-12);
  });
});

describe('pwm model', () => {
  it.each([
    { load: LED, ids: ['switch', 'ledCurrent'] },
    { load: motor(), ids: ['switch', 'motorCurrent', 'speed'] },
    { load: RC, ids: ['switch', 'output'] },
  ])('gives a $load.kind its own channels', ({ load, ids }) => {
    const model = createPwmModel(options(load));
    expect(model.channels.map((channel) => channel.id)).toEqual(ids);
    expect(model.loadKind).toBe(load.kind);
  });

  it('switches at exactly the duty cycle', () => {
    const { engine, buffer, periodSteps } = run(options(LED));
    engine.advance(periodSteps);
    for (let i = 0; i < periodSteps; i += 1) {
      expect(buffer.rawAt(0, i)).toBe(i < periodSteps / 4 ? 5 : 0);
    }
  });

  it('switches on for exactly the same number of samples in every period, for thousands of periods', () => {
    // The regression: deciding the switch from t mod period let edge samples flip at random.
    const opts = options(LED, { duty: quantity(10, PERCENT), frequency: quantity(20_000, HERTZ) });
    const model = createPwmModel(opts);
    const perPeriod = Math.round(1 / 20_000 / model.dt);
    const out = new Float64Array(2);
    model.reset(1);
    for (let period = 0; period < 5000; period += 1) {
      let on = 0;
      for (let i = 0; i < perPeriod; i += 1) {
        model.sample(out);
        if (out[0] === 5) on += 1;
        model.step(model.dt);
      }
      expect(on).toBe(26);
    }
  });

  it('refuses to change the kind of load mid-run', () => {
    const model = createPwmModel(options(RC));
    expect(() => model.configure(options(LED))).toThrow(RangeError);
  });

  it.each([
    { name: 'zero frequency', o: options(RC, { frequency: quantity(0, HERTZ) }) },
    { name: 'duty above one', o: options(RC, { duty: quantity(120, PERCENT) }) },
    { name: 'zero supply', o: options(RC, { supply: quantity(0, VOLT) }) },
    { name: 'zero capacitance', o: options({ ...RC, capacitance: quantity(0, FARAD) }) },
    {
      name: 'zero motor resistance',
      o: options({ ...motor(), resistance: quantity(0, OHM) } as PwmLoad),
    },
    { name: 'overload', o: options(motor(1.5)) },
  ])('refuses $name', ({ o }) => {
    expect(() => createPwmModel(o)).toThrow(RangeError);
  });

  it.each([{ load: LED }, { load: motor() }, { load: RC }])(
    'is deterministic driving a $load.kind',
    ({ load }) => {
      const collect = () => {
        const { engine, buffer } = run(options(load, { frequency: quantity(2000, HERTZ) }));
        engine.advance(3000);
        return Array.from({ length: buffer.length }, (_, i) =>
          buffer.channels.map((_, channel) => buffer.rawAt(channel, i)),
        );
      };
      expect(collect()).toEqual(collect());
    },
  );
});

describe('perceivedBrightness', () => {
  it.each([
    { current: 0, full: 20e-3, percent: 0 },
    { current: 20e-3, full: 20e-3, percent: 100 },
    { current: 2.5e-3, full: 20e-3, percent: 42, why: 'an eighth of the current looks 42% bright' },
  ])('$current A of $full A looks $percent% bright', ({ current, full, percent }) => {
    const value = perceivedBrightness(quantity(current, AMPERE), quantity(full, AMPERE));
    expect(value.unit).toBe(PERCENT);
    expectClose(value.value, percent, 1e-9);
  });

  it('is dark rather than undefined when there is no reference current', () => {
    expect(perceivedBrightness(quantity(1, AMPERE), quantity(0, AMPERE)).value).toBe(0);
  });
});

describe('pwmFilterRule', () => {
  const warn = (capacitance: number, frequency = 1000) => {
    const analysis = analyseRcFilter({
      frequency: quantity(frequency, HERTZ),
      duty: quantity(0.5, RATIO),
      supply: quantity(5, VOLT),
      resistance: quantity(1000, OHM),
      capacitance: quantity(capacitance, FARAD),
    });
    return evaluateRules([pwmFilterRule], pwmFilterContext(analysis, quantity(5, VOLT)));
  };

  it.each([
    { c: 10e-6, count: 0, why: 'τ = 10 ms: the corner is 63× below 1 kHz' },
    { c: 1e-6, count: 1, severity: 'caution', why: 'τ = 1 ms: only 6.3× below' },
    { c: 0.2e-6, count: 1, severity: 'danger', why: 'τ = 200 µs: barely a filter at all' },
  ])('$why', ({ c, count, severity }) => {
    const warnings = warn(c);
    expect(warnings).toHaveLength(count);
    if (severity) expect(warnings[0]?.severity).toBe(severity);
  });

  it('says how many times below and how much ripple gets through', () => {
    const [warning] = warn(1e-6);
    expect(warning?.params['ratio']).toBe('6.3');
    expect(Number(warning?.params['percent'])).toBeGreaterThan(5);
  });
});
