import { describe, expect, it } from 'vitest';

import { COPPER_RESISTIVITY } from '../../conductor/awg.js';
import { quantity, toBaseValue } from '../../quantity/quantity.js';
import {
  AMPERE,
  METRE,
  OHM,
  OHM_METRE,
  RATIO,
  SECOND,
  SQUARE_MILLIMETRE,
  VOLT,
} from '../../quantity/units.js';
import { expectClose } from '../../test-support/close.js';
import { createSignalBuffer } from '../buffer.js';
import { type BusConfig, solveBus } from '../bus/bus.js';
import { createEngine } from '../engine.js';
import { createPowerBusModel, POWER_BUS_DT } from './power-bus.js';

const config = (farCurrent = 2): BusConfig => ({
  openCircuit: quantity(12, VOLT),
  internal: quantity(0.2, OHM),
  resistivity: quantity(COPPER_RESISTIVITY, OHM_METRE),
  area: quantity(1.5, SQUARE_MILLIMETRE),
  taps: [
    { distance: quantity(3, METRE), load: { kind: 'resistance', resistance: quantity(24, OHM) } },
    { distance: quantity(8, METRE), load: { kind: 'current', current: quantity(1, AMPERE) } },
    {
      distance: quantity(15, METRE),
      load: {
        kind: 'pulsed',
        current: quantity(farCurrent, AMPERE),
        period: quantity(10e-3, SECOND),
        duty: quantity(0.2, RATIO),
      },
    },
  ],
});

function run(bus = config()) {
  const model = createPowerBusModel(bus);
  const buffer = createSignalBuffer(model.channels, 1 << 14);
  const engine = createEngine({ model, buffer, seed: 1 });
  return { model, buffer, engine };
}

describe('power bus model', () => {
  it('has a voltage channel per tap and the total current last', () => {
    const { model } = run();
    expect(model.channels.map((channel) => channel.id)).toEqual([
      'tapA',
      'tapB',
      'tapC',
      'current',
    ]);
    expect(model.channels.map((channel) => channel.unit)).toEqual([VOLT, VOLT, VOLT, AMPERE]);
    expect(model.channels.map((channel) => channel.trace)).toEqual([0, 1, 2, 3]);
    expect(model.channels[2]?.latexSymbol).toBe('V_C');
    expect(model.dt).toBe(POWER_BUS_DT);
  });

  it('matches the static solve with the pulse off, and again with it on', () => {
    const { engine, buffer } = run();
    const off = solveBus(config(), { pulses: 'off' });
    const on = solveBus(config(), { pulses: 'on' });

    // 20% of 10 ms: on for the first 2 ms of each cycle. t = 1 ms is on, t = 5 ms is off.
    engine.advance(20);
    for (let tap = 0; tap < 3; tap += 1) {
      expectClose(buffer.rawAt(tap, 20) as number, toBaseValue(on.taps[tap] as never), 1e-12);
    }
    expectClose(buffer.rawAt(3, 20) as number, toBaseValue(on.total), 1e-12);

    engine.advance(80);
    for (let tap = 0; tap < 3; tap += 1) {
      expectClose(buffer.rawAt(tap, 100) as number, toBaseValue(off.taps[tap] as never), 1e-12);
    }
  });

  it('switches the pulse at exactly the scheduled instants', () => {
    const { engine, buffer } = run();
    engine.advance(400); // 20 ms: two full cycles
    const steady = toBaseValue(solveBus(config(), { pulses: 'off' }).total);
    const pulsing = toBaseValue(solveBus(config(), { pulses: 'on' }).total);
    for (let step = 0; step <= 400; step += 1) {
      const time = step * POWER_BUS_DT;
      const phase = (time + 1e-12) % 10e-3;
      const expected = phase < 2e-3 ? pulsing : steady;
      expectClose(buffer.rawAt(3, step) as number, expected, 1e-9);
    }
  });

  it('keeps every pulse exactly as long as every other, however long it runs', () => {
    // 10 ms at 50 µs puts every pulse edge on a sample, which is where rounding would bite.
    const model = createPowerBusModel(config());
    const out = new Float64Array(4);
    model.reset(1);
    const perPeriod = Math.round(10e-3 / POWER_BUS_DT);
    const steady = toBaseValue(solveBus(config(), { pulses: 'off' }).total);
    for (let period = 0; period < 1000; period += 1) {
      let on = 0;
      for (let i = 0; i < perPeriod; i += 1) {
        model.sample(out);
        if ((out[3] as number) > steady + 0.5) on += 1;
        model.step(model.dt);
      }
      expect(on).toBe(perPeriod / 5);
    }
  });

  it('takes a new configuration on the next step without restarting', () => {
    const { model, engine, buffer } = run();
    engine.advance(50);
    const before = buffer.latest(2);
    model.configure(config(6));
    engine.advance(10);
    expect(engine.steps).toBe(60);
    // Step 60 is t = 3 ms, the pulse is off, so a heavier pulse changes nothing yet...
    expectClose(toBaseValue(buffer.latest(2) as never), toBaseValue(before as never), 1e-12);
    // ...and at t = 10.5 ms it is on, and the far tap sags harder than it did before.
    engine.advance(150);
    const heavier = toBaseValue(solveBus(config(6), { pulses: 'on' }).taps[2] as never);
    expectClose(buffer.rawAt(2, buffer.length - 1) as number, heavier, 1e-12);
  });

  it('refuses a reconfiguration that changes the number of taps', () => {
    const { model } = run();
    expect(() => model.configure({ ...config(), taps: config().taps.slice(0, 2) })).toThrow(
      RangeError,
    );
  });

  it('produces identical output for identical input', () => {
    const collect = () => {
      const { engine, buffer } = run();
      engine.advance(3000);
      return Array.from({ length: buffer.length }, (_, i) => [
        buffer.rawAt(0, i),
        buffer.rawAt(2, i),
        buffer.rawAt(3, i),
      ]);
    };
    expect(collect()).toEqual(collect());
  });

  it('supports a bus with fewer taps, with fewer channels', () => {
    const model = createPowerBusModel({ ...config(), taps: config().taps.slice(0, 1) });
    expect(model.channels).toHaveLength(2);
    expect(model.channels[1]?.trace).toBe(1);
  });
});
