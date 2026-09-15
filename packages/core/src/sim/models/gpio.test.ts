import { describe, expect, it } from 'vitest';

import { quantity, toBaseValue } from '../../quantity/quantity.js';
import { AMPERE, OHM, SECOND, VOLT } from '../../quantity/units.js';
import { ledSeriesResistor } from '../../relations/library/led.js';
import { solve } from '../../relations/solver.js';
import { expectClose } from '../../test-support/close.js';
import { createSignalBuffer } from '../buffer.js';
import { createEngine } from '../engine.js';
import { LN9 } from '../first-order.js';
import {
  CMOS_INPUT_HIGH,
  CMOS_INPUT_LOW,
  createGpioModel,
  gpioEdge,
  type GpioOptions,
  gpioOperatingPoint,
  gpioProgramPosition,
  gpioTimestep,
} from './gpio.js';

const options = (overrides: Partial<GpioOptions> = {}): GpioOptions => ({
  highTime: quantity(10e-3, SECOND),
  lowTime: quantity(10e-3, SECOND),
  supply: quantity(3.3, VOLT),
  // τ = 1 ms exactly, so edges are easy to reason about by hand.
  riseTime: quantity(LN9 * 1e-3, SECOND),
  fallTime: quantity(LN9 * 1e-3, SECOND),
  forwardVoltage: quantity(2.1, VOLT),
  seriesResistance: quantity(150, OHM),
  ...overrides,
});

function run(opts = options(), capacity = 1 << 15) {
  const model = createGpioModel(opts);
  const buffer = createSignalBuffer(model.channels, capacity);
  const engine = createEngine({ model, buffer, seed: 1 });
  return { model, buffer, engine };
}

const base = (q: unknown) => toBaseValue(q as never);

describe('gpio timestep', () => {
  it.each([
    { period: 1, dt: 500e-6, why: 'a 1 Hz blink: the slowest step allowed' },
    { period: 20e-3, dt: 10e-6, why: 'a 50 Hz program: two thousand samples a cycle' },
    { period: 3e-3, dt: 1e-6, why: 'a fast program: 1.5 µs rounds down to 1 µs' },
    { period: 1e-6, dt: 1e-6, why: 'faster than that is clamped' },
    { period: 0.4, dt: 200e-6, why: '200 µs lands on the 1-2-5 sequence' },
  ])('$why', ({ period, dt }) => {
    expectClose(gpioTimestep(period), dt, 1e-9);
  });
});

describe('gpio model', () => {
  it('shows the pin and LED current as waveforms, the program and the input as logic', () => {
    const { model } = run();
    expect(model.channels.map((channel) => [channel.id, channel.kind])).toEqual([
      ['pin', 'analog'],
      ['ledCurrent', 'analog'],
      ['commanded', 'logic'],
      ['readBack', 'logic'],
    ]);
  });

  it('starts from power-on: pin low, the program already asking for high', () => {
    const { buffer } = run();
    expect(buffer.rawAt(0, 0)).toBe(0);
    expect(buffer.rawAt(2, 0)).toBe(1);
    expect(buffer.rawAt(3, 0)).toBe(0);
  });

  it('charges the pin to 63.2% of the supply after exactly one time constant', () => {
    const { engine, buffer, model } = run();
    const steps = Math.round(1e-3 / model.dt);
    engine.advance(steps);
    expectClose(buffer.rawAt(0, steps) as number, 3.3 * (1 - Math.exp(-1)), 1e-9);
  });

  it('has the 10–90% rise time it was given', () => {
    const { engine, buffer, model } = run();
    engine.advance(Math.round(8e-3 / model.dt));
    const crossing = (level: number) => {
      for (let i = 1; i < buffer.length; i += 1) {
        const [a, b] = [buffer.rawAt(0, i - 1) as number, buffer.rawAt(0, i) as number];
        if (a < level && b >= level) {
          const [ta, tb] = [buffer.timeAt(i - 1) as number, buffer.timeAt(i) as number];
          return ta + ((level - a) / (b - a)) * (tb - ta);
        }
      }
      throw new Error(`never reached ${level}`);
    };
    expectClose(crossing(0.9 * 3.3) - crossing(0.1 * 3.3), LN9 * 1e-3, 1e-3);
  });

  it('starts the falling edge at the instant the program switches, not at the next sample', () => {
    // A 10.007 ms high time puts the falling edge 0.7 of the way through a 10 µs step. If the
    // edge were quantised to the next sample, the decay would start 3 µs late and this would
    // miss by 0.3%, a hundred million times the tolerance.
    const offset = options({ highTime: quantity(10.007e-3, SECOND) });
    const { engine, buffer, model } = run(offset);
    const settledHigh = 3.3 * (1 - Math.exp(-10.007));
    engine.advance(Math.round(12e-3 / model.dt));
    const t = 12e-3;
    const expected = settledHigh * Math.exp(-(t - 10.007e-3) / 1e-3);
    expectClose(buffer.latest(0)?.value as number, expected, 1e-9);
  });

  it('draws the LED current the calculator predicts once the pin has settled high', () => {
    const { engine, buffer, model } = run(options({ riseTime: quantity(0, SECOND) }));
    engine.advance(Math.round(5e-3 / model.dt));
    const calculator = solve({
      relations: [ledSeriesResistor],
      given: [
        { id: 'Vs', value: quantity(3.3, VOLT) },
        { id: 'Vf', value: quantity(2.1, VOLT) },
        { id: 'Rs', value: quantity(150, OHM) },
      ],
    });
    expectClose(buffer.latest(1)?.value as number, base(calculator.values.get('If')), 1e-12);
  });

  it('draws no LED current until the pin clears the forward voltage', () => {
    const { engine, buffer, model } = run();
    // 2.1 V of 3.3 V is reached at t = τ·ln(3.3/1.2) ≈ 1.01 ms.
    engine.advance(Math.round(0.9e-3 / model.dt));
    expect(buffer.latest(1)?.value).toBe(0);
    engine.advance(Math.round(0.3e-3 / model.dt));
    expect(buffer.latest(1)?.value).toBeGreaterThan(0);
  });

  it('follows the program exactly on the commanded channel', () => {
    const { engine, buffer, model } = run();
    engine.advance(Math.round(40e-3 / model.dt));
    for (let i = 0; i < buffer.length; i += 1) {
      const t = buffer.timeAt(i) as number;
      const phase = (t + 1e-12) % 20e-3;
      expect(buffer.rawAt(2, i)).toBe(phase < 10e-3 ? 1 : 0);
    }
  });

  it('reads back high only once the pin passes V_IH, which lags the command by τ·ln(10/3)', () => {
    const { engine, buffer, model } = run();
    engine.advance(Math.round(5e-3 / model.dt));
    let firstHigh = -1;
    for (let i = 0; i < buffer.length; i += 1) {
      if (buffer.rawAt(3, i) === 1) {
        firstHigh = buffer.timeAt(i) as number;
        break;
      }
    }
    expectClose(firstHigh, 1e-3 * Math.log(1 / (1 - CMOS_INPUT_HIGH)), model.dt / 1.2e-3);
  });

  it('holds its reading between the thresholds, because CMOS inputs have hysteresis', () => {
    const { engine, buffer, model } = run();
    engine.advance(Math.round(18e-3 / model.dt));
    // Falling from 10 ms: the pin is still well above V_IL at 10.5 ms and must read high.
    const index = buffer.indexAtOrAfter(10.5e-3);
    const pin = buffer.rawAt(0, index) as number;
    expect(pin).toBeLessThan(CMOS_INPUT_HIGH * 3.3);
    expect(pin).toBeGreaterThan(CMOS_INPUT_LOW * 3.3);
    expect(buffer.rawAt(3, index)).toBe(1);
  });

  it('commands high for exactly the same number of samples in every cycle, indefinitely', () => {
    // 10 ms / 10 ms at 10 µs puts every edge exactly on a sample: the case rounding breaks.
    const model = createGpioModel(options());
    const out = new Float64Array(4);
    model.reset(1);
    const perCycle = Math.round(20e-3 / model.dt);
    for (let cycle = 0; cycle < 400; cycle += 1) {
      let high = 0;
      for (let i = 0; i < perCycle; i += 1) {
        model.sample(out);
        if (out[2] === 1) high += 1;
        model.step(model.dt);
      }
      expect(high).toBe(perCycle / 2);
    }
  });

  it('switches instantly with ideal edges', () => {
    const { engine, buffer } = run(options({ riseTime: quantity(0, SECOND) }));
    engine.advance(1);
    expect(buffer.latest(0)?.value).toBe(3.3);
    expect(buffer.latest(3)?.value).toBe(1);
  });

  it('is deterministic', () => {
    const collect = () => {
      const { engine, buffer } = run();
      engine.advance(5000);
      return Array.from({ length: buffer.length }, (_, i) => [
        buffer.rawAt(0, i),
        buffer.rawAt(1, i),
        buffer.rawAt(3, i),
      ]);
    };
    expect(collect()).toEqual(collect());
  });

  it.each([
    { name: 'zero high time', o: { highTime: quantity(0, SECOND) } },
    { name: 'negative low time', o: { lowTime: quantity(-1, SECOND) } },
    { name: 'zero supply', o: { supply: quantity(0, VOLT) } },
    { name: 'negative rise', o: { riseTime: quantity(-1e-9, SECOND) } },
    { name: 'zero resistor', o: { seriesResistance: quantity(0, OHM) } },
  ])('refuses $name', ({ o }) => {
    expect(() => createGpioModel(options(o))).toThrow(RangeError);
  });
});

describe('gpio operating point', () => {
  it('gives the calculator’s answer: (3.3 − 2.1) / 150 = 8 mA', () => {
    const point = gpioOperatingPoint(options());
    expectClose(base(point.onCurrent), 8e-3, 1e-12);
    expectClose(base(point.averageCurrent), 4e-3, 1e-12);
    expectClose(base(point.duty), 0.5, 1e-12);
    expectClose(base(point.resistorPower), 1.2 * 8e-3, 1e-12);
    expect(point.conducts).toBe(true);
  });

  it('weights the average by the time the pin spends high', () => {
    const point = gpioOperatingPoint(
      options({ highTime: quantity(5e-3, SECOND), lowTime: quantity(15e-3, SECOND) }),
    );
    expectClose(base(point.averageCurrent), 2e-3, 1e-12);
  });

  it('runs the LED current rule against the part’s maximum', () => {
    const point = gpioOperatingPoint(options(), quantity(5e-3, AMPERE));
    expect(point.warnings).toHaveLength(1);
    expect(point.warnings[0]?.severity).toBe('danger');
  });

  it('says so when the pin cannot reach the forward voltage at all', () => {
    const point = gpioOperatingPoint(options({ forwardVoltage: quantity(3.4, VOLT) }));
    expect(point.conducts).toBe(false);
    expect(base(point.onCurrent)).toBe(0);
  });
});

describe('gpio edge inspector', () => {
  it('traces the same curve the simulation runs on', () => {
    const edge = gpioEdge(options(), 'rising', 401);
    const index = edge.times.findIndex((t) => base(t) >= 1e-3);
    const t = base(edge.times[index]);
    expectClose(base(edge.pin[index]), 3.3 * (1 - Math.exp(-t / 1e-3)), 1e-12);
  });

  it('reports the transition time it was given', () => {
    expectClose(base(gpioEdge(options(), 'rising').transition), LN9 * 1e-3, 1e-12);
  });

  it.each([
    { direction: 'rising' as const, delay: Math.log(10 / 3), threshold: 0.7 * 3.3 },
    { direction: 'falling' as const, delay: Math.log(10 / 3), threshold: 0.3 * 3.3 },
  ])(
    'a $direction edge reaches a CMOS input after τ·ln(10/3)',
    ({ direction, delay, threshold }) => {
      const edge = gpioEdge(options(), direction);
      expectClose(base(edge.logicDelay), delay * 1e-3, 1e-12);
      expectClose(base(edge.threshold), threshold, 1e-12);
    },
  );

  it('draws the ideal step alongside, switching exactly at zero', () => {
    const edge = gpioEdge(options(), 'falling');
    edge.times.forEach((time, i) => {
      expect(base(edge.ideal[i])).toBe(base(time) < 0 ? 3.3 : 0);
    });
  });

  it('shows some time before the switch, so the edge has a flat run-up to start from', () => {
    const edge = gpioEdge(options(), 'rising');
    expect(base(edge.times[0])).toBeLessThan(0);
    expect(base(edge.pin[0])).toBe(0);
  });

  it('handles an ideal edge without dividing by zero', () => {
    const edge = gpioEdge(options({ riseTime: quantity(0, SECOND) }), 'rising');
    expect(base(edge.logicDelay)).toBe(0);
    expect(base(edge.transition)).toBe(0);
    expect(edge.pin.every((v, i) => base(v) === base(edge.ideal[i]))).toBe(true);
  });
});

describe('gpio program position', () => {
  it.each([
    { t: 0, line: 1, progress: 0, why: 'set high has just run; the first delay starts' },
    { t: 2.5e-3, line: 1, progress: 0.25, why: 'a quarter of the way through the high delay' },
    { t: 10e-3, line: 3, progress: 0, why: 'set low has just run' },
    { t: 17.5e-3, line: 3, progress: 0.75, why: 'most of the way through the low delay' },
    { t: 40e-3, line: 1, progress: 0, why: 'round the loop twice and back to the top' },
  ])('at $t s the program is on line $line ($why)', ({ t, line, progress }) => {
    const position = gpioProgramPosition(options(), quantity(t, SECOND));
    expect(position.line).toBe(line);
    expectClose(base(position.progress), progress, 1e-9);
  });

  it('treats a time before the start as the start', () => {
    expect(gpioProgramPosition(options(), quantity(-1, SECOND)).line).toBe(1);
  });
});
