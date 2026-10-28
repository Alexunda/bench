import { divide } from '../../quantity/arithmetic.js';
import { quantity } from '../../quantity/quantity.js';
import { RATIO } from '../../quantity/units.js';
import type { Relation } from '../types.js';
import { FREQUENCY, PERIOD } from './variables.js';

/**
 * `f = 1/T`. Small enough to be obvious and needed by enough relations — the 555, a counter's
 * clock, any periodic signal — that it is stated once here rather than inside each of them.
 */
export const frequencyPeriod: Relation = {
  id: 'periodic.frequency',
  nameKey: 'relation.periodic.frequency.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.periodic.frequency.note',
  variables: [FREQUENCY, PERIOD],
  practice: { sample: ['T'] },
  solutions: [
    {
      solves: 'f',
      requires: ['T'],
      statement: true,
      compute: ({ scalar }) => divide(quantity(1, RATIO), scalar('T')),
      latex: (w) => `${w('f')} = \\frac{1}{${w('T')}}`,
      explanationKey: 'relation.periodic.frequency.explain.f',
    },
    {
      solves: 'T',
      requires: ['f'],
      compute: ({ scalar }) => divide(quantity(1, RATIO), scalar('f')),
      latex: (w) => `${w('T')} = \\frac{1}{${w('f')}}`,
      explanationKey: 'relation.periodic.frequency.explain.T',
      steps: [{ use: 'f(T)', explanationKey: 'relation.periodic.frequency.step.T.1' }],
    },
  ],
};
