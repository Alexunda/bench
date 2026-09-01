import { divide, multiply } from '../../quantity/arithmetic.js';
import type { Relation } from '../types.js';
import { AREA, DROP_PERCENT, LENGTH, R, RESISTIVITY, V, V_SOURCE } from './variables.js';

/**
 * Conductor sizing and voltage drop.
 *
 * Note what is NOT here: the drop itself. A conductor's resistance times the current through
 * it is Ohm's law, and Ohm's law is already written down once — so this relation reuses the
 * same `V`, `I` and `R` variables and a tool simply includes `ohmsLaw` alongside it. Writing
 * `V_{drop} = I \\cdot R_{cond}` here would be the same formula in a second place, which is
 * exactly the trap the registry exists to prevent.
 *
 * Length is the total conductor length. On a two-wire run that is twice the distance to the
 * load, because the current has to come back.
 */
export const conductorSizing: Relation = {
  id: 'conductor.sizing',
  nameKey: 'relation.conductor.name',
  courses: ['34600'],
  category: 'power',
  canonicalSolution: 'R',
  variables: [RESISTIVITY, LENGTH, AREA, R, V, V_SOURCE, DROP_PERCENT],
  solutions: [
    {
      solves: 'R',
      requires: ['rho', 'L', 'A'],
      compute: ({ scalar }) => divide(multiply(scalar('rho'), scalar('L')), scalar('A')),
      latex: (w) => `${w('R')} = \\frac{${w('rho')} \\cdot ${w('L')}}{${w('A')}}`,
      explanationKey: 'relation.conductor.explain.R',
    },
    {
      solves: 'A',
      requires: ['rho', 'L', 'R'],
      compute: ({ scalar }) => divide(multiply(scalar('rho'), scalar('L')), scalar('R')),
      latex: (w) => `${w('A')} = \\frac{${w('rho')} \\cdot ${w('L')}}{${w('R')}}`,
      explanationKey: 'relation.conductor.explain.A',
    },
    {
      solves: 'L',
      requires: ['rho', 'A', 'R'],
      compute: ({ scalar }) => divide(multiply(scalar('R'), scalar('A')), scalar('rho')),
      latex: (w) => `${w('L')} = \\frac{${w('R')} \\cdot ${w('A')}}{${w('rho')}}`,
      explanationKey: 'relation.conductor.explain.L',
    },
    {
      solves: 'dropPercent',
      requires: ['V', 'Vsource'],
      compute: ({ scalar }) => divide(scalar('V'), scalar('Vsource')),
      latex: (w) => `${w('dropPercent')} = \\frac{${w('V')}}{${w('Vsource')}}`,
      explanationKey: 'relation.conductor.explain.dropPercent',
    },
  ],
};
