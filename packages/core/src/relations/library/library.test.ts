import { describe, expect, it } from 'vitest';

import { quantity } from '../../quantity/quantity.js';
import {
  AMPERE,
  DEGREE_CELSIUS,
  KELVIN,
  KELVIN_PER_WATT,
  OHM,
  VOLT,
  WATT,
} from '../../quantity/units.js';
import { expectClose } from '../../test-support/close.js';
import { solve } from '../solver.js';
import { dividerLoaded, dividerUnloaded } from './divider.js';
import { ledSeriesResistor } from './led.js';
import { parallelNetwork, seriesNetwork } from './network.js';
import { resistorTemperatureRise } from './thermal.js';

describe('voltage divider — unloaded', () => {
  // 10 V across two equal 10 kΩ legs taps exactly half.
  it('halves the supply for two equal legs', () => {
    const outcome = solve({
      relations: [dividerUnloaded],
      given: [
        { id: 'Vin', value: quantity(10, VOLT) },
        { id: 'R1', value: quantity(10e3, OHM) },
        { id: 'R2', value: quantity(10e3, OHM) },
      ],
    });

    expectClose(outcome.values.get('Vout')!.value, 5, 1e-12);
    expect(outcome.derivations[0]!.symbolicLatex).toBe(
      'V_{out} = V_{in} \\cdot \\frac{R_2}{R_1 + R_2}',
    );
  });

  it.each([
    {
      solveFor: 'R2',
      given: { Vin: 10, Vout: 2, R1: 8e3 },
      expected: 2e3,
      why: '2 V from 10 V needs a 1:4 split',
    },
    {
      solveFor: 'R1',
      given: { Vin: 10, Vout: 2, R2: 2e3 },
      expected: 8e3,
      why: 'the same split, other leg',
    },
    {
      solveFor: 'Vin',
      given: { Vout: 2, R1: 8e3, R2: 2e3 },
      expected: 10,
      why: 'inverted back to the supply',
    },
  ])('solves for $solveFor ($why)', ({ solveFor, given, expected }) => {
    const units: Record<string, typeof VOLT> = { Vin: VOLT, Vout: VOLT, R1: OHM, R2: OHM };
    const outcome = solve({
      relations: [dividerUnloaded],
      given: Object.entries(given).map(([id, value]) => ({
        id,
        value: quantity(value, units[id]!),
      })),
    });

    expectClose(outcome.values.get(solveFor)!.value, expected, 1e-12);
  });
});

describe('voltage divider — loaded', () => {
  /*
   * Trap 5. Three equal 10 kΩ resistors: the unloaded formula says 5 V, the real tap sits at
   * 3.33 V. That is a third of the answer missing, not a rounding difference.
   */
  it('shows the tap collapsing when the load matches the lower leg', () => {
    const outcome = solve({
      relations: [dividerUnloaded, dividerLoaded],
      given: [
        { id: 'Vin', value: quantity(10, VOLT) },
        { id: 'R1', value: quantity(10e3, OHM) },
        { id: 'R2', value: quantity(10e3, OHM) },
        { id: 'RL', value: quantity(10e3, OHM) },
      ],
    });

    expectClose(outcome.values.get('Vout')!.value, 5, 1e-12);
    expectClose(outcome.values.get('R2eff')!.value, 5e3, 1e-12);
    expectClose(outcome.values.get('VoutLoaded')!.value, 10 / 3, 1e-12);
  });

  it('leaves the tap alone when the load is far larger than the lower leg', () => {
    const outcome = solve({
      relations: [dividerUnloaded, dividerLoaded],
      given: [
        { id: 'Vin', value: quantity(10, VOLT) },
        { id: 'R1', value: quantity(10e3, OHM) },
        { id: 'R2', value: quantity(10e3, OHM) },
        { id: 'RL', value: quantity(10e6, OHM) },
      ],
    });

    const loaded = outcome.values.get('VoutLoaded')!.value;
    expect(Math.abs((loaded - 5) / 5)).toBeLessThan(0.001);
  });
});

describe('resistor temperature rise', () => {
  // A quarter watt in a package rated 200 K/W is a 50 K rise: 25 °C ambient becomes 75 °C.
  it('derives the rise and the junction temperature', () => {
    const outcome = solve({
      relations: [resistorTemperatureRise],
      given: [
        { id: 'P', value: quantity(0.25, WATT) },
        { id: 'thetaJA', value: quantity(200, KELVIN_PER_WATT) },
        { id: 'Tamb', value: quantity(25, DEGREE_CELSIUS) },
      ],
    });

    const rise = outcome.values.get('deltaT')!;
    const junction = outcome.values.get('Tj')!;

    expectClose(rise.value, 50, 1e-12);
    expect(rise.unit.symbol).toBe('K');
    expectClose(junction.value, 75, 1e-12);
    expect(junction.unit.symbol).toBe('°C');
  });

  it('returns a difference of two absolute temperatures in kelvin, not °C', () => {
    const outcome = solve({
      relations: [resistorTemperatureRise],
      given: [
        { id: 'Tj', value: quantity(85, DEGREE_CELSIUS) },
        { id: 'Tamb', value: quantity(25, DEGREE_CELSIUS) },
      ],
    });

    const rise = outcome.values.get('deltaT')!;
    expectClose(rise.value, 60, 1e-12);
    expect(rise.unit.symbol).toBe('K');
  });

  it('chains dissipation into a rise, so I²R and the thermal model share one definition of P', () => {
    const outcome = solve({
      relations: [resistorTemperatureRise],
      given: [
        { id: 'deltaT', value: quantity(50, KELVIN) },
        { id: 'thetaJA', value: quantity(200, KELVIN_PER_WATT) },
      ],
    });

    expectClose(outcome.values.get('P')!.value, 0.25, 1e-12);
  });
});

describe('LED series resistor', () => {
  // A 2.1 V red LED at 20 mA from 5 V: the resistor drops 2.9 V, so it must be 145 Ω.
  it('sizes the resistor and its dissipation', () => {
    const outcome = solve({
      relations: [ledSeriesResistor],
      given: [
        { id: 'Vs', value: quantity(5, VOLT) },
        { id: 'Vf', value: quantity(2.1, VOLT) },
        { id: 'If', value: quantity(20e-3, AMPERE) },
      ],
    });

    expectClose(outcome.values.get('Rs')!.value, 145, 1e-9);
    expectClose(outcome.values.get('Ps')!.value, 0.058, 1e-9);
  });

  it('answers the question that matters after the E-series snap: what current do I actually get', () => {
    // 145 Ω is not buyable; 150 Ω is. This is the inverse solution doing that job.
    const outcome = solve({
      relations: [ledSeriesResistor],
      given: [
        { id: 'Vs', value: quantity(5, VOLT) },
        { id: 'Vf', value: quantity(2.1, VOLT) },
        { id: 'Rs', value: quantity(150, OHM) },
      ],
    });

    expectClose(outcome.values.get('If')!.value, 2.9 / 150, 1e-12);
  });
});

describe('resistor networks', () => {
  it('sums a series chain', () => {
    const outcome = solve({
      relations: [seriesNetwork],
      given: [
        {
          id: 'Rlist',
          value: [quantity(100, OHM), quantity(220, OHM), quantity(470, OHM)],
        },
      ],
    });

    expectClose(outcome.values.get('Rseries')!.value, 790, 1e-12);
    expect(outcome.derivations[0]!.symbolicLatex).toBe('R_{series} = R_1 + R_2 + \\cdots + R_n');
    expect(outcome.derivations[0]!.substitutedLatex).toBe(
      'R_{series} = 100\\,\\Omega + 220\\,\\Omega + 470\\,\\Omega',
    );
  });

  it.each([
    { resistors: [100, 100], expected: 50, why: 'two equal resistors halve' },
    { resistors: [10, 10, 10], expected: 10 / 3, why: 'three equal resistors give a third' },
    { resistors: [1000], expected: 1000, why: 'a single resistor is itself' },
  ])('combines $resistors in parallel to $expected ($why)', ({ resistors, expected }) => {
    const outcome = solve({
      relations: [parallelNetwork],
      given: [{ id: 'Rlist', value: resistors.map((r) => quantity(r, OHM)) }],
    });

    expectClose(outcome.values.get('Rparallel')!.value, expected, 1e-12);
  });

  it('substitutes inside each reciprocal, not around the whole sum', () => {
    const outcome = solve({
      relations: [parallelNetwork],
      given: [{ id: 'Rlist', value: [quantity(100, OHM), quantity(220, OHM)] }],
    });

    expect(outcome.derivations[0]!.symbolicLatex).toBe(
      '\\frac{1}{R_{parallel}} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\cdots + \\frac{1}{R_n}',
    );
    expect(outcome.derivations[0]!.substitutedLatex).toBe(
      '\\frac{1}{R_{parallel}} = \\frac{1}{100\\,\\Omega} + \\frac{1}{220\\,\\Omega}',
    );
  });

  it('treats an empty parallel network as an open circuit rather than dividing by zero', () => {
    const outcome = solve({
      relations: [parallelNetwork],
      given: [{ id: 'Rlist', value: [] }],
    });

    expect(outcome.values.get('Rparallel')!.value).toBe(Number.POSITIVE_INFINITY);
  });
});
