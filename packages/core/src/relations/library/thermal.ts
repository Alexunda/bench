import { add, divide, multiply, subtract } from '../../quantity/arithmetic.js';
import type { Relation } from '../types.js';
import { DELTA_T, P, P_RATING, T_AMBIENT, T_JUNCTION, THETA_JA } from './variables.js';

/**
 * Resistor temperature rise from the package's thermal resistance.
 *
 * `P` is the same variable Ohm's law solves, so `I²R` feeds straight into the rise with no
 * second definition of dissipation anywhere.
 *
 * This relation is where ADR 0005 earns its place: the rise is a *difference*, in kelvin,
 * and the junction temperature is an *absolute*, in °C. `Tamb + ΔT` stays in °C and
 * `Tj − Tamb` comes back in K, both enforced by the unit system rather than by convention.
 */
export const resistorTemperatureRise: Relation = {
  id: 'thermal.resistorRise',
  nameKey: 'relation.thermal.rise.name',
  courses: ['34600'],
  category: 'thermal',
  noteKey: 'relation.thermal.rise.note',
  variables: [P, THETA_JA, DELTA_T, T_AMBIENT, T_JUNCTION, P_RATING],
  practice: { sample: ['P', 'thetaJA', 'Tamb'] },
  solutions: [
    {
      solves: 'deltaT',
      requires: ['P', 'thetaJA'],
      statement: true,
      compute: ({ scalar }) => multiply(scalar('P'), scalar('thetaJA')),
      latex: (w) => `${w('deltaT')} = ${w('P')} \\cdot ${w('thetaJA')}`,
      explanationKey: 'relation.thermal.rise.explain.deltaT',
    },
    {
      solves: 'P',
      requires: ['deltaT', 'thetaJA'],
      compute: ({ scalar }) => divide(scalar('deltaT'), scalar('thetaJA')),
      latex: (w) => `${w('P')} = \\frac{${w('deltaT')}}{${w('thetaJA')}}`,
      explanationKey: 'relation.thermal.rise.explain.P',
      steps: [{ use: 'deltaT(P,thetaJA)', explanationKey: 'relation.thermal.rise.step.P.1' }],
    },
    {
      solves: 'thetaJA',
      requires: ['deltaT', 'P'],
      compute: ({ scalar }) => divide(scalar('deltaT'), scalar('P')),
      latex: (w) => `${w('thetaJA')} = \\frac{${w('deltaT')}}{${w('P')}}`,
      explanationKey: 'relation.thermal.rise.explain.thetaJA',
      steps: [{ use: 'deltaT(P,thetaJA)', explanationKey: 'relation.thermal.rise.step.thetaJA.1' }],
    },
    {
      solves: 'Tj',
      requires: ['Tamb', 'deltaT'],
      statement: true,
      compute: ({ scalar }) => add(scalar('Tamb'), scalar('deltaT')),
      latex: (w) => `${w('Tj')} = ${w('Tamb')} + ${w('deltaT')}`,
      explanationKey: 'relation.thermal.rise.explain.Tj',
    },
    {
      solves: 'deltaT',
      requires: ['Tj', 'Tamb'],
      compute: ({ scalar }) => subtract(scalar('Tj'), scalar('Tamb')),
      latex: (w) => `${w('deltaT')} = ${w('Tj')} - ${w('Tamb')}`,
      explanationKey: 'relation.thermal.rise.explain.deltaTfromTemps',
      steps: [
        { use: 'Tj(Tamb,deltaT)', explanationKey: 'relation.thermal.rise.step.deltaTfromTemps.1' },
      ],
    },
    {
      solves: 'Tamb',
      requires: ['Tj', 'deltaT'],
      compute: ({ scalar }) => subtract(scalar('Tj'), scalar('deltaT')),
      latex: (w) => `${w('Tamb')} = ${w('Tj')} - ${w('deltaT')}`,
      explanationKey: 'relation.thermal.rise.explain.Tamb',
      steps: [{ use: 'Tj(Tamb,deltaT)', explanationKey: 'relation.thermal.rise.step.Tamb.1' }],
    },
  ],
};
