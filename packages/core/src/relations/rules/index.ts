import { formatQuantityText } from '../../quantity/format.js';
import { toBaseValue } from '../../quantity/quantity.js';
import type { ValidationRule, WarningDraft } from '../types.js';

/**
 * The validation rules the brief names.
 *
 * Every rule tolerates a partially-solved context and returns `[]` rather than throwing,
 * because a tool re-solves on every keystroke and a rule that crashed on a half-filled form
 * would take the field down with it.
 */

const NONE: readonly WarningDraft[] = [];

/**
 * A resistor run near its rating gets hot, drifts, and eventually fails. 80% is the
 * conventional derating point, and exceeding the rating outright is a different severity.
 */
export const resistorDeratingRule: ValidationRule = {
  id: 'rule.resistorDerating',
  severity: 'caution',
  messageKey: 'warning.resistorDerating.approaching',
  evaluate: (context) => {
    const dissipation = context.value('P');
    const rating = context.value('Prating');
    if (!dissipation || !rating) return NONE;

    const dissipated = toBaseValue(dissipation);
    const rated = toBaseValue(rating);
    if (!Number.isFinite(dissipated) || rated <= 0) return NONE;

    const fraction = dissipated / rated;
    if (fraction <= 0.8) return NONE;

    const params = {
      P: formatQuantityText(dissipation),
      Prating: formatQuantityText(rating),
      percent: (fraction * 100).toFixed(0),
    };
    const variables = ['P', 'Prating'];

    return fraction > 1
      ? [{ params, variables, severity: 'danger', messageKey: 'warning.resistorDerating.exceeded' }]
      : [{ params, variables }];
  },
};

/** Exceeding the absolute maximum forward current does not dim an LED, it kills it. */
export const ledCurrentRule: ValidationRule = {
  id: 'rule.ledCurrent',
  severity: 'danger',
  messageKey: 'warning.ledCurrent.exceeded',
  evaluate: (context) => {
    const current = context.value('If');
    const maximum = context.value('IfMax');
    if (!current || !maximum) return NONE;

    const actual = toBaseValue(current);
    const limit = toBaseValue(maximum);
    if (!Number.isFinite(actual) || limit <= 0 || actual <= limit) return NONE;

    return [
      {
        params: {
          If: formatQuantityText(current),
          IfMax: formatQuantityText(maximum),
          percent: ((actual / limit) * 100).toFixed(0),
        },
        variables: ['If', 'IfMax'],
      },
    ];
  },
};

/**
 * Trap 5, made visible. Once the load is within 10× of the lower leg, the unloaded formula
 * is not a small approximation — with three equal resistors the tap drops by a third.
 */
export const dividerLoadingRule: ValidationRule = {
  id: 'rule.dividerLoading',
  severity: 'caution',
  messageKey: 'warning.dividerLoading',
  evaluate: (context) => {
    const lowerLeg = context.value('R2');
    const load = context.value('RL');
    if (!lowerLeg || !load) return NONE;

    const lower = toBaseValue(lowerLeg);
    const loadValue = toBaseValue(load);
    if (lower <= 0 || !Number.isFinite(loadValue)) return NONE;

    const ratio = loadValue / lower;
    if (ratio >= 10) return NONE;

    const params: Record<string, string> = {
      R2: formatQuantityText(lowerLeg),
      RL: formatQuantityText(load),
      ratio: ratio.toFixed(1),
    };

    // When both taps are known, say by how much the unloaded formula is wrong.
    const unloaded = context.value('Vout');
    const loaded = context.value('VoutLoaded');
    if (unloaded && loaded && unloaded.value !== 0) {
      params['errorPercent'] = (((loaded.value - unloaded.value) / unloaded.value) * 100).toFixed(
        1,
      );
    }

    return [
      {
        params,
        variables: ['R2', 'RL', 'Vout', 'VoutLoaded'],
        // A load comparable to the lower leg is not a caveat, it is a different circuit.
        ...(ratio < 2 ? { severity: 'danger' as const } : {}),
      },
    ];
  },
};

/**
 * A long thin conductor turns supply voltage into heat. Installation practice keeps the drop
 * under a few percent, because everything downstream sees what is left.
 */
export const conductorDropRule: ValidationRule = {
  id: 'rule.conductorDrop',
  severity: 'caution',
  messageKey: 'warning.conductorDrop.high',
  evaluate: (context) => {
    const drop = context.value('dropPercent');
    if (!drop) return NONE;

    // dropPercent is stored in percent, so its base value is the raw ratio.
    const percent = Math.abs(toBaseValue(drop) * 100);
    if (!Number.isFinite(percent) || percent <= 3) return NONE;

    const params = { dropPercent: formatQuantityText(drop) };
    const variables = ['dropPercent', 'V', 'A', 'L'];

    return percent > 5
      ? [{ params, variables, severity: 'danger', messageKey: 'warning.conductorDrop.excessive' }]
      : [{ params, variables }];
  },
};

/**
 * A cell does not deliver its nameplate capacity at a real load or a real temperature.
 * Assuming it does is the most common way a battery estimate comes out optimistic.
 */
export const batteryDeratingRule: ValidationRule = {
  id: 'rule.batteryDerating',
  severity: 'caution',
  messageKey: 'warning.batteryDerating.optimistic',
  evaluate: (context) => {
    const derating = context.value('derating');
    if (!derating || !context.has('runtime')) return NONE;
    if (toBaseValue(derating) < 1) return NONE;

    return [{ params: {}, variables: ['derating', 'runtime'] }];
  },
};

export const ALL_RULES: readonly ValidationRule[] = [
  resistorDeratingRule,
  ledCurrentRule,
  dividerLoadingRule,
  conductorDropRule,
  batteryDeratingRule,
];
