import { divide, multiply, scale } from '../../quantity/arithmetic.js';
import { quantity } from '../../quantity/quantity.js';
import { HERTZ, RATIO } from '../../quantity/units.js';
import type { Relation } from '../types.js';
import { CAPACITANCE, FREQUENCY, INDUCTANCE, X_C, X_L } from './variables.js';

/**
 * Capacitive and inductive reactance.
 *
 * Written with 2πf rather than ω. Angular frequency has the dimension of hertz, so a readout
 * of ω would print as Hz — correct by dimension and wrong by convention, since rad/s is what a
 * textbook writes. 2πf keeps the frequency a reader types the frequency the formula shows.
 */

const ONE = quantity(1, RATIO);
const TWO_PI = 2 * Math.PI;

/** Practice stays in the range a bench generator covers, where reactance is worth asking. */
const BENCH_FREQUENCIES = {
  f: { min: quantity(10, HERTZ), max: quantity(1e6, HERTZ) },
} as const;

export const capacitiveReactance: Relation = {
  id: 'reactance.capacitive',
  nameKey: 'relation.reactance.capacitive.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.reactance.capacitive.note',
  variables: [FREQUENCY, CAPACITANCE, X_C],
  practice: { sample: ['f', 'C'], domains: BENCH_FREQUENCIES },
  solutions: [
    {
      solves: 'XC',
      requires: ['f', 'C'],
      statement: true,
      compute: ({ scalar }) => divide(ONE, scale(multiply(scalar('f'), scalar('C')), TWO_PI)),
      latex: (w) => `${w('XC')} = \\frac{1}{2\\pi \\cdot ${w('f')} \\cdot ${w('C')}}`,
      explanationKey: 'relation.reactance.capacitive.explain.XC',
    },
    {
      solves: 'C',
      requires: ['f', 'XC'],
      compute: ({ scalar }) => divide(ONE, scale(multiply(scalar('f'), scalar('XC')), TWO_PI)),
      latex: (w) => `${w('C')} = \\frac{1}{2\\pi \\cdot ${w('f')} \\cdot ${w('XC')}}`,
      explanationKey: 'relation.reactance.capacitive.explain.C',
      steps: [{ use: 'XC(C,f)', explanationKey: 'relation.reactance.capacitive.step.C.1' }],
    },
    {
      solves: 'f',
      requires: ['C', 'XC'],
      compute: ({ scalar }) => divide(ONE, scale(multiply(scalar('C'), scalar('XC')), TWO_PI)),
      latex: (w) => `${w('f')} = \\frac{1}{2\\pi \\cdot ${w('C')} \\cdot ${w('XC')}}`,
      explanationKey: 'relation.reactance.capacitive.explain.f',
      steps: [{ use: 'XC(C,f)', explanationKey: 'relation.reactance.capacitive.step.f.1' }],
    },
  ],
};

export const inductiveReactance: Relation = {
  id: 'reactance.inductive',
  nameKey: 'relation.reactance.inductive.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.reactance.inductive.note',
  variables: [FREQUENCY, INDUCTANCE, X_L],
  practice: { sample: ['f', 'Lind'], domains: BENCH_FREQUENCIES },
  solutions: [
    {
      solves: 'XL',
      requires: ['f', 'Lind'],
      statement: true,
      compute: ({ scalar }) => scale(multiply(scalar('f'), scalar('Lind')), TWO_PI),
      latex: (w) => `${w('XL')} = 2\\pi \\cdot ${w('f')} \\cdot ${w('Lind')}`,
      explanationKey: 'relation.reactance.inductive.explain.XL',
    },
    {
      solves: 'Lind',
      requires: ['f', 'XL'],
      compute: ({ scalar }) => divide(scalar('XL'), scale(scalar('f'), TWO_PI)),
      latex: (w) => `${w('Lind')} = \\frac{${w('XL')}}{2\\pi \\cdot ${w('f')}}`,
      explanationKey: 'relation.reactance.inductive.explain.Lind',
      steps: [{ use: 'XL(Lind,f)', explanationKey: 'relation.reactance.inductive.step.Lind.1' }],
    },
    {
      solves: 'f',
      requires: ['Lind', 'XL'],
      compute: ({ scalar }) => divide(scalar('XL'), scale(scalar('Lind'), TWO_PI)),
      latex: (w) => `${w('f')} = \\frac{${w('XL')}}{2\\pi \\cdot ${w('Lind')}}`,
      explanationKey: 'relation.reactance.inductive.explain.f',
      steps: [{ use: 'XL(Lind,f)', explanationKey: 'relation.reactance.inductive.step.f.1' }],
    },
  ],
};
