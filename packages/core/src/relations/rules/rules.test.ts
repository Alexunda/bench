import { describe, expect, it } from 'vitest';

import { quantity } from '../../quantity/quantity.js';
import { AMPERE, DEGREE_CELSIUS, KELVIN, OHM, VOLT, WATT } from '../../quantity/units.js';
import { dividerLoaded, dividerUnloaded } from '../library/divider.js';
import { ledSeriesResistor } from '../library/led.js';
import { ohmsLaw } from '../library/ohm.js';
import { resistorTemperatureRise } from '../library/thermal.js';
import { zenerShuntRegulator } from '../library/zener.js';
import { solve } from '../solver.js';
import {
  ALL_RULES,
  dividerLoadingRule,
  ledCurrentRule,
  nonPhysicalResultRule,
  resistorDeratingRule,
  zenerPowerRule,
} from './index.js';
import { makeValidationContext, evaluateRules } from '../validation.js';

const EMPTY = makeValidationContext(new Map(), new Map(), []);

describe('resistor derating rule', () => {
  it.each([
    { dissipation: 0.1, rating: 0.25, warnings: 0, why: '40% of rating is fine' },
    {
      dissipation: 0.2,
      rating: 0.25,
      warnings: 0,
      why: 'exactly 80% is still the limit, not past it',
    },
    { dissipation: 0.22, rating: 0.25, warnings: 1, why: '88% is past the derating point' },
    { dissipation: 0.5, rating: 0.25, warnings: 1, why: 'double the rating' },
  ])(
    '$dissipation W in a $rating W part → $warnings warning(s) ($why)',
    ({ dissipation, rating, warnings }) => {
      const outcome = solve({
        relations: [ohmsLaw, resistorTemperatureRise],
        given: [
          { id: 'P', value: quantity(dissipation, WATT) },
          { id: 'Prating', value: quantity(rating, WATT) },
        ],
        rules: [resistorDeratingRule],
      });

      expect(outcome.warnings).toHaveLength(warnings);
    },
  );

  it('escalates from caution to danger once the rating is actually exceeded', () => {
    const run = (dissipation: number) =>
      solve({
        relations: [ohmsLaw, resistorTemperatureRise],
        given: [
          { id: 'P', value: quantity(dissipation, WATT) },
          { id: 'Prating', value: quantity(0.25, WATT) },
        ],
        rules: [resistorDeratingRule],
      }).warnings[0];

    expect(run(0.22)).toMatchObject({
      severity: 'caution',
      messageKey: 'warning.resistorDerating.approaching',
    });
    expect(run(0.5)).toMatchObject({
      severity: 'danger',
      messageKey: 'warning.resistorDerating.exceeded',
      params: { P: '500 mW', Prating: '250 mW', percent: '200' },
    });
  });

  it('says nothing when the package rating is unknown', () => {
    expect(resistorDeratingRule.evaluate(EMPTY)).toEqual([]);
  });
});

describe('LED current rule', () => {
  it('fires when the computed current exceeds the datasheet maximum', () => {
    // 5 V, a 2.1 V LED and a 100 Ω resistor gives 29 mA into a 20 mA part.
    const outcome = solve({
      relations: [ledSeriesResistor],
      given: [
        { id: 'Vs', value: quantity(5, VOLT) },
        { id: 'Vf', value: quantity(2.1, VOLT) },
        { id: 'Rs', value: quantity(100, OHM) },
        { id: 'IfMax', value: quantity(20e-3, AMPERE) },
      ],
      rules: [ledCurrentRule],
    });

    expect(outcome.warnings).toHaveLength(1);
    expect(outcome.warnings[0]).toMatchObject({
      ruleId: 'rule.ledCurrent',
      severity: 'danger',
      params: { If: '29.0 mA', IfMax: '20.0 mA', percent: '145' },
    });
  });

  it('stays quiet at the limit', () => {
    const outcome = solve({
      relations: [ledSeriesResistor],
      given: [
        { id: 'Vs', value: quantity(5, VOLT) },
        { id: 'Vf', value: quantity(2.1, VOLT) },
        { id: 'If', value: quantity(20e-3, AMPERE) },
        { id: 'IfMax', value: quantity(20e-3, AMPERE) },
      ],
      rules: [ledCurrentRule],
    });

    expect(outcome.warnings).toEqual([]);
  });
});

describe('divider loading rule', () => {
  const dividerWithLoad = (load: number) =>
    solve({
      relations: [dividerUnloaded, dividerLoaded],
      given: [
        { id: 'Vin', value: quantity(10, VOLT) },
        { id: 'R1', value: quantity(10e3, OHM) },
        { id: 'R2', value: quantity(10e3, OHM) },
        { id: 'RL', value: quantity(load, OHM) },
      ],
      rules: [dividerLoadingRule],
    });

  it('stays quiet when the load is at least ten times the lower leg', () => {
    expect(dividerWithLoad(100e3).warnings).toEqual([]);
  });

  it('warns, and quantifies how wrong the unloaded formula is', () => {
    const outcome = dividerWithLoad(10e3);

    expect(outcome.warnings).toHaveLength(1);
    expect(outcome.warnings[0]).toMatchObject({
      ruleId: 'rule.dividerLoading',
      severity: 'danger',
      params: { R2: '10.0 kΩ', RL: '10.0 kΩ', ratio: '1.0', errorPercent: '-33.3' },
    });
  });

  it('is a caution rather than a danger for a load between two and ten times the leg', () => {
    expect(dividerWithLoad(50e3).warnings[0]).toMatchObject({ severity: 'caution' });
  });
});

describe('the rule engine', () => {
  it('returns nothing for an empty rule set', () => {
    expect(evaluateRules([], EMPTY)).toEqual([]);
  });

  it('runs every registered rule without any of them throwing on an empty context', () => {
    expect(evaluateRules(ALL_RULES, EMPTY)).toEqual([]);
  });

  it('collects warnings from several rules at once', () => {
    const outcome = solve({
      relations: [ohmsLaw, dividerUnloaded, dividerLoaded, resistorTemperatureRise],
      given: [
        { id: 'Vin', value: quantity(10, VOLT) },
        { id: 'R1', value: quantity(10e3, OHM) },
        { id: 'R2', value: quantity(10e3, OHM) },
        { id: 'RL', value: quantity(10e3, OHM) },
        { id: 'P', value: quantity(0.5, WATT) },
        { id: 'Prating', value: quantity(0.25, WATT) },
      ],
      rules: ALL_RULES,
    });

    expect(outcome.warnings.map((warning) => warning.ruleId).sort()).toEqual([
      'rule.dividerLoading',
      'rule.resistorDerating',
    ]);
  });
});

describe('zener power rule', () => {
  // 5.1 V zener, 9–12 V in, no minimum load: 226 mW in the zener (see the relation's tests).
  const zener = (rating: number) =>
    solve({
      relations: [zenerShuntRegulator],
      given: [
        { id: 'VinMin', value: quantity(9, VOLT) },
        { id: 'VinMax', value: quantity(12, VOLT) },
        { id: 'Vz', value: quantity(5.1, VOLT) },
        { id: 'IzMin', value: quantity(5e-3, AMPERE) },
        { id: 'ILmax', value: quantity(20e-3, AMPERE) },
        { id: 'ILmin', value: quantity(0, AMPERE) },
        { id: 'PzRated', value: quantity(rating, WATT) },
      ],
      rules: [zenerPowerRule],
    });

  it('stays quiet for a zener rated well above its worst case', () => {
    expect(zener(0.5).warnings).toEqual([]);
  });

  it('cautions past 80% of the rating, with the same threshold as a resistor', () => {
    expect(zener(0.25).warnings[0]).toMatchObject({
      ruleId: 'rule.zenerPower',
      severity: 'caution',
      params: { Pz: '226 mW', PzRated: '250 mW', percent: '90' },
    });
  });

  it('is a danger once the worst case exceeds the rating', () => {
    expect(zener(0.2).warnings[0]).toMatchObject({
      severity: 'danger',
      messageKey: 'warning.zenerPower.exceeded',
    });
  });
});

describe('non-physical-result rule', () => {
  /*
   * The case Phase 7 found: a 3 V LED on a 2 V supply. The resistor would have to be −50 Ω
   * and dissipate −20 mW, and until this rule the readout showed both without a word.
   */
  it('flags a series resistor that would have to be negative', () => {
    const outcome = solve({
      relations: [ledSeriesResistor],
      given: [
        { id: 'Vs', value: quantity(2, VOLT) },
        { id: 'Vf', value: quantity(3, VOLT) },
        { id: 'If', value: quantity(20e-3, AMPERE) },
      ],
      rules: [nonPhysicalResultRule],
    });

    expect(outcome.warnings).toHaveLength(1);
    expect(outcome.warnings[0]).toMatchObject({
      ruleId: 'rule.nonPhysical',
      severity: 'danger',
      messageKey: 'warning.nonPhysical.negative',
      params: { values: '-50.0 Ω, -20.0 mW' },
      variables: ['Rs', 'Ps'],
    });
  });

  it('leaves a negative voltage alone where the domain allows one', () => {
    // A divider off a −12 V rail is an ordinary divider.
    const outcome = solve({
      relations: [dividerUnloaded],
      given: [
        { id: 'Vin', value: quantity(-12, VOLT) },
        { id: 'R1', value: quantity(10e3, OHM) },
        { id: 'R2', value: quantity(10e3, OHM) },
      ],
      rules: [nonPhysicalResultRule],
    });
    expect(outcome.values.get('Vout')?.value).toBe(-6);
    expect(outcome.warnings).toEqual([]);
  });

  it('allows a temperature below 0 °C but not below 0 K', () => {
    const solveFor = (junction: number) =>
      solve({
        relations: [resistorTemperatureRise],
        given: [
          { id: 'Tj', value: quantity(junction, DEGREE_CELSIUS) },
          { id: 'deltaT', value: quantity(10, KELVIN) },
        ],
        rules: [nonPhysicalResultRule],
      });

    // 10 K below a −20 °C part is −30 °C of air: cold, and perfectly possible.
    expect(solveFor(-20).warnings).toEqual([]);
    // 10 K below a −270 °C part would be colder than absolute zero.
    expect(solveFor(-270).warnings[0]).toMatchObject({ variables: ['Tamb'] });
  });

  it('cautions when a result has no finite value', () => {
    // No current through a resistance is an open circuit: V/0 is infinite, not an error.
    const outcome = solve({
      relations: [ohmsLaw],
      given: [
        { id: 'V', value: quantity(5, VOLT) },
        { id: 'I', value: quantity(0, AMPERE) },
      ],
      rules: [nonPhysicalResultRule],
    });

    expect(outcome.warnings.map((one) => [one.severity, one.messageKey])).toEqual([
      ['caution', 'warning.nonPhysical.notFinite'],
    ]);
    expect(outcome.warnings[0]?.variables).toContain('R');
  });

  it('says nothing about a circuit that works', () => {
    const outcome = solve({
      relations: [ledSeriesResistor],
      given: [
        { id: 'Vs', value: quantity(5, VOLT) },
        { id: 'Vf', value: quantity(2.1, VOLT) },
        { id: 'If', value: quantity(20e-3, AMPERE) },
      ],
      rules: [nonPhysicalResultRule],
    });
    expect(outcome.warnings).toEqual([]);
  });
});
