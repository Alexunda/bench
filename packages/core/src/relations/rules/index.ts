import { formatQuantityText } from '../../quantity/format.js';
import { type Quantity, toBaseValue } from '../../quantity/quantity.js';
import { relationById } from '../registry.js';
import type { Derivation, ValidationRule, VariableId, WarningDraft } from '../types.js';

/**
 * The validation rules the brief names.
 *
 * Every rule tolerates a partially-solved context and returns `[]` rather than throwing,
 * because a tool re-solves on every keystroke and a rule that crashed on a half-filled form
 * would take the field down with it.
 */

const NONE: readonly WarningDraft[] = [];

/**
 * A part run near its power rating gets hot, drifts, and eventually fails. 80% is the
 * conventional derating point, and exceeding the rating outright is a different severity.
 *
 * Written once for every part with a rating — a resistor, a zener — so the 80% is too.
 */
function deratingDrafts(
  dissipation: Quantity | undefined,
  rating: Quantity | undefined,
  ids: { readonly power: VariableId; readonly rating: VariableId },
  exceededKey: string,
): readonly WarningDraft[] {
  if (!dissipation || !rating) return NONE;

  const dissipated = toBaseValue(dissipation);
  const rated = toBaseValue(rating);
  if (!Number.isFinite(dissipated) || rated <= 0) return NONE;

  const fraction = dissipated / rated;
  if (fraction <= 0.8) return NONE;

  const params = {
    [ids.power]: formatQuantityText(dissipation),
    [ids.rating]: formatQuantityText(rating),
    percent: (fraction * 100).toFixed(0),
  };
  const variables = [ids.power, ids.rating];

  return fraction > 1
    ? [{ params, variables, severity: 'danger', messageKey: exceededKey }]
    : [{ params, variables }];
}

export const resistorDeratingRule: ValidationRule = {
  id: 'rule.resistorDerating',
  severity: 'caution',
  messageKey: 'warning.resistorDerating.approaching',
  evaluate: (context) =>
    deratingDrafts(
      context.value('P'),
      context.value('Prating'),
      { power: 'P', rating: 'Prating' },
      'warning.resistorDerating.exceeded',
    ),
};

/** A zener absorbs whatever the load does not take, so its worst case is the lightest load. */
export const zenerPowerRule: ValidationRule = {
  id: 'rule.zenerPower',
  severity: 'caution',
  messageKey: 'warning.zenerPower.approaching',
  evaluate: (context) =>
    deratingDrafts(
      context.value('Pz'),
      context.value('PzRated'),
      { power: 'Pz', rating: 'PzRated' },
      'warning.zenerPower.exceeded',
    ),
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

    // How wrong the unloaded formula is here comes from the relation that defines it, not
    // from a second subtraction in this rule.
    const error = context.value('loadingError');
    if (error) params['errorPercent'] = error.value.toFixed(1);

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
 * The brief's own example of a rule: a bus that sags more than a few percent is starving
 * whatever hangs off its far end. Caution from 60% of the tolerance, danger past it — the
 * same shape as the conductor-drop rule's 3% and 5%, scaled to whatever tolerance was set.
 *
 * It names the worst tap by letter rather than by a word, so the message reads the same
 * whichever language the dictionaries are in.
 */
export const busSagRule: ValidationRule = {
  id: 'rule.busSag',
  severity: 'caution',
  messageKey: 'warning.busSag.approaching',
  evaluate: (context) => {
    const limit = context.value('sagLimit');
    const taps = context.list('Vtaps');
    // The sag each tap sits at is worked out where the bus is solved, by the same relation
    // the conductor calculator uses for a drop. This rule reads it rather than redoing it.
    const sags = context.list('sag');
    if (!limit || !taps || !sags || sags.length === 0) return NONE;

    const allowed = toBaseValue(limit);
    if (!(allowed > 0)) return NONE;

    let worst = 0;
    sags.forEach((value, index) => {
      if (toBaseValue(value) > toBaseValue(sags[worst] as (typeof sags)[number])) worst = index;
    });

    const sag = toBaseValue(sags[worst] as (typeof sags)[number]);
    const lowest = taps[worst];
    if (!lowest || !Number.isFinite(sag) || sag < allowed * 0.6) return NONE;

    const params = {
      tap: String.fromCharCode(65 + worst),
      V: formatQuantityText(lowest),
      sag: (sag * 100).toFixed(1),
      limit: formatQuantityText(limit),
    };
    const variables = ['Vtaps', 'Vnominal', 'sagLimit'];

    return sag > allowed
      ? [{ params, variables, severity: 'danger', messageKey: 'warning.busSag.exceeded' }]
      : [{ params, variables }];
  },
};

/**
 * A PWM filter whose corner is not well below the PWM frequency passes the PWM straight
 * through. The ripple is roughly proportional to the corner over the frequency, so under a
 * decade of separation it stops being a small correction and becomes part of the output.
 */
export const pwmFilterRule: ValidationRule = {
  id: 'rule.pwmFilter',
  severity: 'caution',
  messageKey: 'warning.pwmFilter.close',
  evaluate: (context) => {
    const separation = context.value('separation');
    const ripple = context.value('ripple');
    const supply = context.value('Vs');
    if (!separation || !ripple || !supply) return NONE;

    const ratio = toBaseValue(separation);
    const volts = toBaseValue(supply);
    if (!(ratio > 0) || ratio >= 10 || !(volts > 0)) return NONE;

    const params = {
      ratio: ratio.toFixed(1),
      ripple: formatQuantityText(ripple),
      percent: ((toBaseValue(ripple) / volts) * 100).toFixed(0),
    };
    const variables = ['separation', 'ripple'];
    return ratio < 3 ? [{ params, variables, severity: 'danger' }] : [{ params, variables }];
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

/**
 * A negative noise margin is not a small margin, it is no margin: the driver's guaranteed level
 * lies inside the band the receiver does not promise to read. Such a pair works on the bench at
 * room temperature and fails somewhere else, which is the worst way for anything to fail. One
 * warning per side, because high and low fail independently — a 74LS output driving a 74HC input
 * is fine low and not high.
 */
export const noiseMarginRule: ValidationRule = {
  id: 'rule.noiseMargin',
  severity: 'danger',
  messageKey: 'warning.noiseMargin.high',
  evaluate: (context) => {
    const drafts: WarningDraft[] = [];
    const sides = [
      { margin: 'NMH', output: 'VOH', input: 'VIH', key: 'warning.noiseMargin.high' },
      { margin: 'NML', output: 'VOL', input: 'VIL', key: 'warning.noiseMargin.low' },
    ] as const;

    for (const side of sides) {
      const margin = context.value(side.margin);
      if (!margin || !(toBaseValue(margin) < 0)) continue;
      const output = context.value(side.output);
      const input = context.value(side.input);
      drafts.push({
        params: {
          margin: formatQuantityText(margin),
          output: output ? formatQuantityText(output) : '—',
          input: input ? formatQuantityText(input) : '—',
        },
        variables: [side.margin, side.output, side.input],
        messageKey: side.key,
      });
    }
    return drafts;
  },
};

/**
 * More inputs on a net than the output can hold at a valid level. The level sags into the band
 * where nothing is promised, the same failure as a negative noise margin reached by another road.
 */
export const fanOutRule: ValidationRule = {
  id: 'rule.fanOut',
  severity: 'danger',
  messageKey: 'warning.fanOut.exceeded',
  evaluate: (context) => {
    const loads = context.value('loads');
    const limit = context.value('N');
    if (!loads || !limit) return NONE;

    const driven = toBaseValue(loads);
    const allowed = toBaseValue(limit);
    if (!Number.isFinite(driven) || !Number.isFinite(allowed) || driven <= allowed) return NONE;

    return [
      {
        params: { loads: formatQuantityText(loads), N: formatQuantityText(limit) },
        variables: ['loads', 'N'],
      },
    ];
  },
};

/**
 * A result no circuit can have: a negative resistance, a capacitor of minus a microfarad, a
 * time that never arrives. Each is what a relation honestly returns for inputs that do not
 * describe a working circuit — 2 V cannot drive a 3 V LED, so its series resistor comes out at
 * −100 Ω — and until Phase 7 the readout showed it without a word.
 *
 * "Cannot be negative" is read off the variable's own domain, so the rule needs no list of
 * which quantities are signed: a voltage may sit either side of ground where its domain says so,
 * a percentage error may be negative, and a temperature in °C may be — but not below 0 K, which
 * is where its base value turns negative.
 *
 * Only derived values are checked. A negative number somebody typed is theirs to type; what
 * matters is what the relations make of it.
 */
export const nonPhysicalResultRule: ValidationRule = {
  id: 'rule.nonPhysical',
  severity: 'danger',
  messageKey: 'warning.nonPhysical.negative',
  evaluate: (context) => {
    const negative: Derivation[] = [];
    const unbounded: Derivation[] = [];

    for (const derivation of context.derivations) {
      const base = toBaseValue(derivation.result);
      if (!Number.isFinite(base)) unbounded.push(derivation);
      else if (base < 0 && cannotBeNegative(derivation)) negative.push(derivation);
    }

    // One warning per kind, naming every offender, so two bad results are one message.
    const drafts: WarningDraft[] = [];
    if (negative.length > 0) {
      drafts.push({
        params: { values: negative.map((one) => formatQuantityText(one.result)).join(', ') },
        variables: negative.map((one) => one.solves),
      });
    }
    if (unbounded.length > 0) {
      drafts.push({
        params: {},
        variables: unbounded.map((one) => one.solves),
        severity: 'caution',
        messageKey: 'warning.nonPhysical.notFinite',
      });
    }
    return drafts;
  },
};

/** True when the variable's domain starts at or above zero — in base units, so 0 K for °C. */
function cannotBeNegative(derivation: Derivation): boolean {
  const spec = relationById(derivation.relationId)?.variables.find(
    (variable) => variable.id === derivation.solves,
  );
  const floor = spec?.domain.min;
  return floor !== undefined && toBaseValue(floor) >= 0;
}

export const ALL_RULES: readonly ValidationRule[] = [
  resistorDeratingRule,
  ledCurrentRule,
  dividerLoadingRule,
  conductorDropRule,
  batteryDeratingRule,
  busSagRule,
  pwmFilterRule,
  zenerPowerRule,
  noiseMarginRule,
  fanOutRule,
  nonPhysicalResultRule,
];
