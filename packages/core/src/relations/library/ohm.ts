import { divide, multiply, power } from '../../quantity/arithmetic.js';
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
  canonicalSolution: 'V',
  variables: [V, I, R, P],
  solutions: [
    {
      solves: 'V',
      requires: ['I', 'R'],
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
    },
    {
      solves: 'V',
      requires: ['P', 'R'],
      compute: ({ scalar }) => power(multiply(scalar('P'), scalar('R')), 0.5),
      latex: (w) => `${w('V')} = \\sqrt{${w('P')} \\cdot ${w('R')}}`,
      explanationKey: 'relation.ohm.explain.V.fromPR',
    },
    {
      solves: 'I',
      requires: ['V', 'R'],
      compute: ({ scalar }) => divide(scalar('V'), scalar('R')),
      latex: (w) => `${w('I')} = \\frac{${w('V')}}{${w('R')}}`,
      explanationKey: 'relation.ohm.explain.I.fromVR',
    },
    {
      solves: 'I',
      requires: ['P', 'V'],
      compute: ({ scalar }) => divide(scalar('P'), scalar('V')),
      latex: (w) => `${w('I')} = \\frac{${w('P')}}{${w('V')}}`,
      explanationKey: 'relation.ohm.explain.I.fromPV',
    },
    {
      solves: 'I',
      requires: ['P', 'R'],
      compute: ({ scalar }) => power(divide(scalar('P'), scalar('R')), 0.5),
      latex: (w) => `${w('I')} = \\sqrt{\\frac{${w('P')}}{${w('R')}}}`,
      explanationKey: 'relation.ohm.explain.I.fromPR',
    },
    {
      solves: 'R',
      requires: ['V', 'I'],
      compute: ({ scalar }) => divide(scalar('V'), scalar('I')),
      latex: (w) => `${w('R')} = \\frac{${w('V')}}{${w('I')}}`,
      explanationKey: 'relation.ohm.explain.R.fromVI',
    },
    {
      solves: 'R',
      requires: ['P', 'I'],
      compute: ({ scalar }) => divide(scalar('P'), power(scalar('I'), 2)),
      latex: (w) => `${w('R')} = \\frac{${w('P')}}{\\left(${w('I')}\\right)^{2}}`,
      explanationKey: 'relation.ohm.explain.R.fromPI',
    },
    {
      solves: 'R',
      requires: ['P', 'V'],
      compute: ({ scalar }) => divide(power(scalar('V'), 2), scalar('P')),
      latex: (w) => `${w('R')} = \\frac{\\left(${w('V')}\\right)^{2}}{${w('P')}}`,
      explanationKey: 'relation.ohm.explain.R.fromPV',
    },
    {
      solves: 'P',
      requires: ['V', 'I'],
      compute: ({ scalar }) => multiply(scalar('V'), scalar('I')),
      latex: (w) => `${w('P')} = ${w('V')} \\cdot ${w('I')}`,
      explanationKey: 'relation.ohm.explain.P.fromVI',
    },
    {
      solves: 'P',
      requires: ['I', 'R'],
      compute: ({ scalar }) => multiply(power(scalar('I'), 2), scalar('R')),
      latex: (w) => `${w('P')} = \\left(${w('I')}\\right)^{2} \\cdot ${w('R')}`,
      explanationKey: 'relation.ohm.explain.P.fromIR',
    },
    {
      solves: 'P',
      requires: ['V', 'R'],
      compute: ({ scalar }) => divide(power(scalar('V'), 2), scalar('R')),
      latex: (w) => `${w('P')} = \\frac{\\left(${w('V')}\\right)^{2}}{${w('R')}}`,
      explanationKey: 'relation.ohm.explain.P.fromVR',
    },
  ],
};
