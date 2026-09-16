import { divide, multiply } from '../../quantity/arithmetic.js';
import { quantity } from '../../quantity/quantity.js';
import { AMPERE, OHM, VOLT } from '../../quantity/units.js';
import type { LatexRenderer, Relation } from '../types.js';
import { ohmsLaw } from './ohm.js';
import { AREA, DROP_PERCENT, LENGTH, R, RESISTIVITY, V, V_SOURCE } from './variables.js';

/** Sizing and lengthening both rearrange the same line, so it exists once. */
const crossMultiplied = (w: LatexRenderer): string =>
  `${w('R')} \\cdot ${w('A')} = ${w('rho')} \\cdot ${w('L')}`;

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
  noteKey: 'relation.conductor.note',
  variables: [RESISTIVITY, LENGTH, AREA, R, V, V_SOURCE, DROP_PERCENT],
  practice: {
    sample: ['rho', 'L', 'A', 'I', 'Vsource'],
    // The drop is Ohm's law, so a problem that asks for it needs Ohm's law in the room.
    alongside: [ohmsLaw],
    /*
     * The same `R`, `V` and `I` as Ohm's law, in a different physical situation. A cable is
     * milliohms carrying tens of amps and dropping millivolts; a resistor in a circuit is
     * kilohms carrying milliamps. Without these overrides every draw would be rejected for
     * landing outside a range that was written for the other case.
     */
    domains: {
      I: { min: quantity(0.5, AMPERE), max: quantity(32, AMPERE), sampleScale: 'log' },
      R: { min: quantity(1e-3, OHM), max: quantity(10, OHM) },
      V: { min: quantity(1e-3, VOLT), max: quantity(48, VOLT) },
    },
  },
  solutions: [
    {
      solves: 'R',
      requires: ['rho', 'L', 'A'],
      statement: true,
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
      steps: [
        { use: 'R(A,L,rho)', explanationKey: 'relation.conductor.step.A.1' },
        { latex: crossMultiplied, explanationKey: 'relation.conductor.step.A.2' },
      ],
    },
    {
      solves: 'L',
      requires: ['rho', 'A', 'R'],
      compute: ({ scalar }) => divide(multiply(scalar('R'), scalar('A')), scalar('rho')),
      latex: (w) => `${w('L')} = \\frac{${w('R')} \\cdot ${w('A')}}{${w('rho')}}`,
      explanationKey: 'relation.conductor.explain.L',
      steps: [
        { use: 'R(A,L,rho)', explanationKey: 'relation.conductor.step.L.1' },
        { latex: crossMultiplied, explanationKey: 'relation.conductor.step.L.2' },
      ],
    },
    {
      solves: 'dropPercent',
      requires: ['V', 'Vsource'],
      statement: true,
      compute: ({ scalar }) => divide(scalar('V'), scalar('Vsource')),
      latex: (w) => `${w('dropPercent')} = \\frac{${w('V')}}{${w('Vsource')}}`,
      explanationKey: 'relation.conductor.explain.dropPercent',
    },
  ],
};
