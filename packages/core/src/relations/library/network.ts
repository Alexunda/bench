import { add, divide } from '../../quantity/arithmetic.js';
import { quantity } from '../../quantity/quantity.js';
import { OHM, RATIO } from '../../quantity/units.js';
import type { Relation } from '../types.js';
import { R_LIST, R_TOTAL_PARALLEL, R_TOTAL_SERIES } from './variables.js';

/**
 * Series and parallel resistance networks over an arbitrary number of resistors.
 *
 * `Rlist` is a list variable, which means it can be read but never solved for. Inverting a
 * network — "which resistor completes this total?" — is a search rather than a
 * rearrangement, and Phase 1's `findBestCombination` already answers it properly.
 *
 * The parallel form passes a term template so that substituting values lands inside each
 * reciprocal, giving `1/100 Ω + 1/220 Ω` rather than a reciprocal wrapped around the sum.
 */

const ONE = quantity(1, RATIO);

export const seriesNetwork: Relation = {
  id: 'network.series',
  nameKey: 'relation.network.series.name',
  courses: ['34600'],
  category: 'network',
  noteKey: 'relation.network.series.note',
  variables: [R_LIST, R_TOTAL_SERIES],
  practice: { sample: ['Rlist'] },
  solutions: [
    {
      solves: 'Rseries',
      requires: ['Rlist'],
      statement: true,
      compute: ({ list }) => list('Rlist').reduce((total, r) => add(total, r), quantity(0, OHM)),
      latex: (w) => `${w('Rseries')} = ${w('Rlist')}`,
      explanationKey: 'relation.network.series.explain',
    },
  ],
};

export const parallelNetwork: Relation = {
  id: 'network.parallel',
  nameKey: 'relation.network.parallel.name',
  courses: ['34600'],
  category: 'network',
  noteKey: 'relation.network.parallel.note',
  variables: [R_LIST, R_TOTAL_PARALLEL],
  practice: { sample: ['Rlist'] },
  solutions: [
    {
      solves: 'Rparallel',
      requires: ['Rlist'],
      statement: true,
      compute: ({ list }) => {
        const resistors = list('Rlist');
        // No legs at all is an open circuit, not a division by zero.
        if (resistors.length === 0) return quantity(Number.POSITIVE_INFINITY, OHM);

        const reciprocalTotal = resistors
          .map((r) => divide(ONE, r))
          .reduce((total, reciprocal) => add(total, reciprocal));

        return divide(ONE, reciprocalTotal);
      },
      latex: (w) =>
        `\\frac{1}{${w('Rparallel')}} = ${w('Rlist', (element) => `\\frac{1}{${element}}`)}`,
      explanationKey: 'relation.network.parallel.explain',
    },
  ],
};
