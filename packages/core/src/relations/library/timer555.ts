import { add, divide, multiply, scale, subtract } from '../../quantity/arithmetic.js';
import { type Quantity, quantity } from '../../quantity/quantity.js';
import { OHM, RATIO } from '../../quantity/units.js';
import type { LatexRenderer, Relation } from '../types.js';
import { frequencyPeriod } from './period.js';
import {
  CAPACITANCE,
  DUTY,
  FREQUENCY,
  PERIOD,
  R_A,
  R_B,
  T_HIGH,
  T_LOW,
  T_PULSE,
} from './variables.js';

/**
 * The NE555 timer, astable and monostable, with exact logarithms.
 *
 * The capacitor charges and discharges between one third and two thirds of the supply. From ⅓
 * to ⅔ toward the supply is `RC·ln 2`; from 0 to ⅔ is `RC·ln 3`. The datasheet rounds those to
 * 0.693 and 1.1 — the second a 0.1% approximation of 1.0986 — and this keeps the logarithms, so
 * a derivation shows where the numbers come from rather than two constants to memorise.
 *
 * Both are the step response of `transient.ts` with its start and end at fixed fractions of the
 * supply, and the supply cancels: that is why a 555's timing does not drift with its rail.
 *
 * R_A and R_B as the TI datasheet names them. In astable mode the capacitor charges through both
 * and discharges through R_B alone, so the high time is always the longer — a duty cycle at or
 * below 50% needs R_A of zero or less, and the non-physical-result rule says so.
 */

/**
 * The two comparator levels, as fractions of the supply: the capacitor runs between them. The
 * logarithms below are these and nothing else — ln((1 − ⅓)/(1 − ⅔)) = ln 2 for the charge, and
 * ln(1/(1 − ⅔)) = ln 3 for a monostable charging from empty — and a test holds them to it.
 */
export const TIMER555_TRIGGER: Quantity = quantity(1 / 3, RATIO);
export const TIMER555_THRESHOLD: Quantity = quantity(2 / 3, RATIO);

/** The 555 datasheet asks for R_A ≥ 1 kΩ, so the discharge pin is not shorted to the supply. */
const DATASHEET_RESISTORS = {
  RA: { min: quantity(1e3, OHM), max: quantity(1e6, OHM) },
  RB: { min: quantity(1e3, OHM), max: quantity(1e6, OHM) },
} as const;

const chargeTime = (w: LatexRenderer): string =>
  `${w('tH')} = \\ln 2 \\cdot \\left(${w('RA')} + ${w('RB')}\\right) \\cdot ${w('C')}`;

export const timer555Astable: Relation = {
  id: 'timer555.astable',
  nameKey: 'relation.timer555.astable.name',
  courses: ['34600'],
  category: 'semiconductor',
  noteKey: 'relation.timer555.astable.note',
  // `f` is `frequencyPeriod`'s, declared here so a problem can ask for it: the frequency is the
  // question people actually ask of a 555, and it is one `f = 1/T` past the period.
  variables: [R_A, R_B, CAPACITANCE, T_HIGH, T_LOW, PERIOD, DUTY, FREQUENCY],
  practice: {
    sample: ['RA', 'RB', 'C'],
    alongside: [frequencyPeriod],
    domains: DATASHEET_RESISTORS,
  },
  solutions: [
    {
      solves: 'tH',
      requires: ['RA', 'RB', 'C'],
      statement: true,
      compute: ({ scalar }) =>
        scale(multiply(add(scalar('RA'), scalar('RB')), scalar('C')), Math.LN2),
      latex: chargeTime,
      explanationKey: 'relation.timer555.astable.explain.tH',
    },
    {
      solves: 'tL',
      requires: ['RB', 'C'],
      statement: true,
      compute: ({ scalar }) => scale(multiply(scalar('RB'), scalar('C')), Math.LN2),
      latex: (w) => `${w('tL')} = \\ln 2 \\cdot ${w('RB')} \\cdot ${w('C')}`,
      explanationKey: 'relation.timer555.astable.explain.tL',
    },
    {
      solves: 'T',
      requires: ['tH', 'tL'],
      statement: true,
      compute: ({ scalar }) => add(scalar('tH'), scalar('tL')),
      latex: (w) => `${w('T')} = ${w('tH')} + ${w('tL')}`,
      explanationKey: 'relation.timer555.astable.explain.T',
    },
    {
      solves: 'duty',
      requires: ['tH', 'T'],
      statement: true,
      compute: ({ scalar }) => divide(scalar('tH'), scalar('T')),
      latex: (w) => `${w('duty')} = \\frac{${w('tH')}}{${w('T')}}`,
      explanationKey: 'relation.timer555.astable.explain.duty',
    },
    // Designing one: from a frequency and a duty cycle back to the two resistors.
    {
      solves: 'tH',
      requires: ['T', 'duty'],
      compute: ({ scalar }) => multiply(scalar('duty'), scalar('T')),
      latex: (w) => `${w('tH')} = ${w('duty')} \\cdot ${w('T')}`,
      explanationKey: 'relation.timer555.astable.explain.tHFromDuty',
      steps: [{ use: 'duty(T,tH)', explanationKey: 'relation.timer555.astable.step.tHFromDuty.1' }],
    },
    {
      solves: 'tL',
      requires: ['T', 'tH'],
      compute: ({ scalar }) => subtract(scalar('T'), scalar('tH')),
      latex: (w) => `${w('tL')} = ${w('T')} - ${w('tH')}`,
      explanationKey: 'relation.timer555.astable.explain.tLFromPeriod',
      steps: [{ use: 'T(tH,tL)', explanationKey: 'relation.timer555.astable.step.tLFromPeriod.1' }],
    },
    {
      solves: 'RB',
      requires: ['tL', 'C'],
      compute: ({ scalar }) => divide(scalar('tL'), scale(scalar('C'), Math.LN2)),
      latex: (w) => `${w('RB')} = \\frac{${w('tL')}}{\\ln 2 \\cdot ${w('C')}}`,
      explanationKey: 'relation.timer555.astable.explain.RB',
      steps: [{ use: 'tL(C,RB)', explanationKey: 'relation.timer555.astable.step.RB.1' }],
    },
    {
      solves: 'RA',
      requires: ['tH', 'RB', 'C'],
      compute: ({ scalar }) =>
        subtract(divide(scalar('tH'), scale(scalar('C'), Math.LN2)), scalar('RB')),
      latex: (w) => `${w('RA')} = \\frac{${w('tH')}}{\\ln 2 \\cdot ${w('C')}} - ${w('RB')}`,
      explanationKey: 'relation.timer555.astable.explain.RA',
      steps: [
        { use: 'tH(C,RA,RB)', explanationKey: 'relation.timer555.astable.step.RA.1' },
        {
          latex: (w) => `${w('RA')} + ${w('RB')} = \\frac{${w('tH')}}{\\ln 2 \\cdot ${w('C')}}`,
          explanationKey: 'relation.timer555.astable.step.RA.2',
        },
      ],
    },
  ],
};

export const timer555Monostable: Relation = {
  id: 'timer555.monostable',
  nameKey: 'relation.timer555.monostable.name',
  courses: ['34600'],
  category: 'semiconductor',
  noteKey: 'relation.timer555.monostable.note',
  variables: [R_A, CAPACITANCE, T_PULSE],
  practice: { sample: ['RA', 'C'], domains: { RA: DATASHEET_RESISTORS.RA } },
  solutions: [
    {
      solves: 'tw',
      requires: ['RA', 'C'],
      statement: true,
      compute: ({ scalar }) => scale(multiply(scalar('RA'), scalar('C')), Math.log(3)),
      latex: (w) => `${w('tw')} = \\ln 3 \\cdot ${w('RA')} \\cdot ${w('C')}`,
      explanationKey: 'relation.timer555.monostable.explain.tw',
    },
    {
      solves: 'RA',
      requires: ['tw', 'C'],
      compute: ({ scalar }) => divide(scalar('tw'), scale(scalar('C'), Math.log(3))),
      latex: (w) => `${w('RA')} = \\frac{${w('tw')}}{\\ln 3 \\cdot ${w('C')}}`,
      explanationKey: 'relation.timer555.monostable.explain.RA',
      steps: [{ use: 'tw(C,RA)', explanationKey: 'relation.timer555.monostable.step.RA.1' }],
    },
    {
      solves: 'C',
      requires: ['tw', 'RA'],
      compute: ({ scalar }) => divide(scalar('tw'), scale(scalar('RA'), Math.log(3))),
      latex: (w) => `${w('C')} = \\frac{${w('tw')}}{\\ln 3 \\cdot ${w('RA')}}`,
      explanationKey: 'relation.timer555.monostable.explain.C',
      steps: [{ use: 'tw(C,RA)', explanationKey: 'relation.timer555.monostable.step.C.1' }],
    },
  ],
};
