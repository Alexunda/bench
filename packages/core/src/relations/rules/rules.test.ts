import { describe, expect, it } from 'vitest';

import { quantity } from '../../quantity/quantity.js';
import { AMPERE, OHM, VOLT, WATT } from '../../quantity/units.js';
import { dividerLoaded, dividerUnloaded } from '../library/divider.js';
import { ledSeriesResistor } from '../library/led.js';
import { ohmsLaw } from '../library/ohm.js';
import { resistorTemperatureRise } from '../library/thermal.js';
import { solve } from '../solver.js';
import { ALL_RULES, dividerLoadingRule, ledCurrentRule, resistorDeratingRule } from './index.js';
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
