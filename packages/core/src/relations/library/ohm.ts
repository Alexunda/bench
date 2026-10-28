import { divide, multiply, power } from '../../quantity/arithmetic.js';
import { quantity } from '../../quantity/quantity.js';
import { AMPERE } from '../../quantity/units.js';
import type { Relation } from '../types.js';
import { I, P, R, V } from './variables.js';

/**
 * Ohm's law and the full power set: any two of V, I, R, P give the other two.
 *
 * All twelve rearrangements are written out rather than left to chain through one another.
 * Chaining would still reach the right number, but the derivation the student reads would go
 * the long way round — `R` via `P` when they gave `V` and `I`. Twelve hand-checked
 * rearrangements are cheaper than one wrong explanation.
 *
 * Squares are parenthesised because the same template is rendered with values substituted:
 * `I^2` would become `0.500\,\mathrm{A}^2`, where the exponent binds to the unit alone.
 */
export const ohmsLaw: Relation = {
  id: 'ohm.law',
  nameKey: 'relation.ohm.name',
  courses: ['34600'],
  category: 'dc',
  noteKey: 'relation.ohm.note',
  variables: [V, I, R, P],
  practice: {
    // A rail and a resistor off the reel: what a circuit is actually built from. Sampling the
    // current instead would ask about a 3.7 V supply feeding 63.4 mA.
    sample: ['V', 'R'],
    // A current may be negative in general, but a question about microamps through a megohm
    // is not one worth asking: at least a milliamp, as before currents carried a sign.
    domains: { I: { min: quantity(1e-3, AMPERE), max: quantity(2, AMPERE) } },
  },
  solutions: [
    {
      solves: 'V',
      requires: ['I', 'R'],
      statement: true,
      compute: ({ scalar }) => multiply(scalar('I'), scalar('R')),
      latex: (w) => `${w('V')} = ${w('I')} \\cdot ${w('R')}`,
      explanationKey: 'relation.ohm.explain.V.fromIR',
    },
    {
      solves: 'V',
      requires: ['P', 'I'],
      compute: ({ scalar }) => divide(scalar('P'), scalar('I')),
      latex: (w) => `${w('V')} = \\frac{${w('P')}}{${w('I')}}`,
      explanationKey: 'relation.ohm.explain.V.fromPI',
      steps: [{ use: 'P(I,V)', explanationKey: 'relation.ohm.step.V.fromPI.1' }],
    },
    {
      solves: 'V',
      requires: ['P', 'R'],
      compute: ({ scalar }) => power(multiply(scalar('P'), scalar('R')), 0.5),
      latex: (w) => `${w('V')} = \\sqrt{${w('P')} \\cdot ${w('R')}}`,
      explanationKey: 'relation.ohm.explain.V.fromPR',
      steps: [
        { use: 'P(R,V)', explanationKey: 'relation.ohm.step.V.fromPR.1' },
        {
          latex: (w) => `\\left(${w('V')}\\right)^{2} = ${w('P')} \\cdot ${w('R')}`,
          explanationKey: 'relation.ohm.step.V.fromPR.2',
        },
      ],
    },
    {
      solves: 'I',
      requires: ['V', 'R'],
      compute: ({ scalar }) => divide(scalar('V'), scalar('R')),
      latex: (w) => `${w('I')} = \\frac{${w('V')}}{${w('R')}}`,
      explanationKey: 'relation.ohm.explain.I.fromVR',
      steps: [{ use: 'V(I,R)', explanationKey: 'relation.ohm.step.I.fromVR.1' }],
    },
    {
      solves: 'I',
      requires: ['P', 'V'],
      compute: ({ scalar }) => divide(scalar('P'), scalar('V')),
      latex: (w) => `${w('I')} = \\frac{${w('P')}}{${w('V')}}`,
      explanationKey: 'relation.ohm.explain.I.fromPV',
      steps: [{ use: 'P(I,V)', explanationKey: 'relation.ohm.step.I.fromPV.1' }],
    },
    {
      solves: 'I',
      requires: ['P', 'R'],
      compute: ({ scalar }) => power(divide(scalar('P'), scalar('R')), 0.5),
      latex: (w) => `${w('I')} = \\sqrt{\\frac{${w('P')}}{${w('R')}}}`,
      explanationKey: 'relation.ohm.explain.I.fromPR',
      steps: [
        { use: 'P(I,R)', explanationKey: 'relation.ohm.step.I.fromPR.1' },
        {
          latex: (w) => `\\left(${w('I')}\\right)^{2} = \\frac{${w('P')}}{${w('R')}}`,
          explanationKey: 'relation.ohm.step.I.fromPR.2',
        },
      ],
    },
    {
      solves: 'R',
      requires: ['V', 'I'],
      compute: ({ scalar }) => divide(scalar('V'), scalar('I')),
      latex: (w) => `${w('R')} = \\frac{${w('V')}}{${w('I')}}`,
      explanationKey: 'relation.ohm.explain.R.fromVI',
      steps: [{ use: 'V(I,R)', explanationKey: 'relation.ohm.step.R.fromVI.1' }],
    },
    {
      solves: 'R',
      requires: ['P', 'I'],
      compute: ({ scalar }) => divide(scalar('P'), power(scalar('I'), 2)),
      latex: (w) => `${w('R')} = \\frac{${w('P')}}{\\left(${w('I')}\\right)^{2}}`,
      explanationKey: 'relation.ohm.explain.R.fromPI',
      steps: [{ use: 'P(I,R)', explanationKey: 'relation.ohm.step.R.fromPI.1' }],
    },
    {
      solves: 'R',
      requires: ['P', 'V'],
      compute: ({ scalar }) => divide(power(scalar('V'), 2), scalar('P')),
      latex: (w) => `${w('R')} = \\frac{\\left(${w('V')}\\right)^{2}}{${w('P')}}`,
      explanationKey: 'relation.ohm.explain.R.fromPV',
      steps: [
        { use: 'P(R,V)', explanationKey: 'relation.ohm.step.R.fromPV.1' },
        {
          latex: (w) => `${w('P')} \\cdot ${w('R')} = \\left(${w('V')}\\right)^{2}`,
          explanationKey: 'relation.ohm.step.R.fromPV.2',
        },
      ],
    },
    {
      solves: 'P',
      requires: ['V', 'I'],
      statement: true,
      compute: ({ scalar }) => multiply(scalar('V'), scalar('I')),
      latex: (w) => `${w('P')} = ${w('V')} \\cdot ${w('I')}`,
      explanationKey: 'relation.ohm.explain.P.fromVI',
    },
    /*
     * Both power forms are statements rather than rearrangements: `P = VI = I²R = V²/R` is
     * how a formula sheet prints the set, and every rearrangement above starts from one of
     * them rather than restating it.
     */
    {
      solves: 'P',
      requires: ['I', 'R'],
      statement: true,
      compute: ({ scalar }) => multiply(power(scalar('I'), 2), scalar('R')),
      latex: (w) => `${w('P')} = \\left(${w('I')}\\right)^{2} \\cdot ${w('R')}`,
      explanationKey: 'relation.ohm.explain.P.fromIR',
    },
    {
      solves: 'P',
      requires: ['V', 'R'],
      statement: true,
      compute: ({ scalar }) => divide(power(scalar('V'), 2), scalar('R')),
      latex: (w) => `${w('P')} = \\frac{\\left(${w('V')}\\right)^{2}}{${w('R')}}`,
      explanationKey: 'relation.ohm.explain.P.fromVR',
    },
  ],
};
