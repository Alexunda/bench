import { add, divide, multiply, power, subtract } from '../../quantity/arithmetic.js';
import type { LatexRenderer, Relation } from '../types.js';
import {
  I_LOAD_MAX,
  I_LOAD_MIN,
  I_ZENER_MAX,
  I_ZENER_MIN,
  P_SERIES,
  P_ZENER,
  P_ZENER_RATED,
  R_SERIES,
  V_IN_MAX,
  V_IN_MIN,
  V_ZENER,
} from './variables.js';

/**
 * A zener shunt regulator, in worst-case design form.
 *
 * A regulator has two bad days, and each sizes one thing. At the lowest input and the heaviest
 * load the zener must still get its minimum current, or it stops regulating: that caps the
 * series resistor. At the highest input and the lightest load the zener soaks up everything the
 * load does not take: that is the dissipation it has to survive. Designing for the nominal case
 * instead is how a regulator works on the bench and drops out in the field.
 *
 * R_s is the largest resistor that works, so the standard value to fit is the next one *below*.
 * Entering that value and clearing I_L(max) gives the load the chosen resistor can actually carry.
 */

/** The series resistor drops the input less the zener voltage, at load plus zener current. */
const designLine = (w: LatexRenderer): string =>
  `\\left(${w('ILmax')} + ${w('IzMin')}\\right) \\cdot ${w('Rs')} = ${w('VinMin')} - ${w('Vz')}`;

export const zenerShuntRegulator: Relation = {
  id: 'zener.shunt',
  nameKey: 'relation.zener.shunt.name',
  courses: ['34600'],
  category: 'semiconductor',
  noteKey: 'relation.zener.shunt.note',
  variables: [
    V_IN_MIN,
    V_IN_MAX,
    V_ZENER,
    I_ZENER_MIN,
    I_LOAD_MAX,
    I_LOAD_MIN,
    R_SERIES,
    I_ZENER_MAX,
    P_ZENER,
    P_SERIES,
    P_ZENER_RATED,
  ],
  practice: { sample: ['VinMin', 'VinMax', 'Vz', 'IzMin', 'ILmax', 'ILmin'] },
  solutions: [
    {
      solves: 'Rs',
      requires: ['VinMin', 'Vz', 'ILmax', 'IzMin'],
      statement: true,
      compute: ({ scalar }) =>
        divide(subtract(scalar('VinMin'), scalar('Vz')), add(scalar('ILmax'), scalar('IzMin'))),
      latex: (w) =>
        `${w('Rs')} = \\frac{${w('VinMin')} - ${w('Vz')}}{${w('ILmax')} + ${w('IzMin')}}`,
      explanationKey: 'relation.zener.shunt.explain.Rs',
    },
    {
      solves: 'IzMax',
      requires: ['VinMax', 'Vz', 'Rs', 'ILmin'],
      statement: true,
      compute: ({ scalar }) =>
        subtract(divide(subtract(scalar('VinMax'), scalar('Vz')), scalar('Rs')), scalar('ILmin')),
      latex: (w) =>
        `${w('IzMax')} = \\frac{${w('VinMax')} - ${w('Vz')}}{${w('Rs')}} - ${w('ILmin')}`,
      explanationKey: 'relation.zener.shunt.explain.IzMax',
    },
    {
      solves: 'Pz',
      requires: ['Vz', 'IzMax'],
      statement: true,
      compute: ({ scalar }) => multiply(scalar('Vz'), scalar('IzMax')),
      latex: (w) => `${w('Pz')} = ${w('Vz')} \\cdot ${w('IzMax')}`,
      explanationKey: 'relation.zener.shunt.explain.Pz',
    },
    {
      solves: 'Ps',
      requires: ['VinMax', 'Vz', 'Rs'],
      statement: true,
      compute: ({ scalar }) =>
        divide(power(subtract(scalar('VinMax'), scalar('Vz')), 2), scalar('Rs')),
      latex: (w) =>
        `${w('Ps')} = \\frac{\\left(${w('VinMax')} - ${w('Vz')}\\right)^{2}}{${w('Rs')}}`,
      explanationKey: 'relation.zener.shunt.explain.Ps',
    },
    {
      solves: 'ILmax',
      requires: ['VinMin', 'Vz', 'Rs', 'IzMin'],
      compute: ({ scalar }) =>
        subtract(divide(subtract(scalar('VinMin'), scalar('Vz')), scalar('Rs')), scalar('IzMin')),
      latex: (w) =>
        `${w('ILmax')} = \\frac{${w('VinMin')} - ${w('Vz')}}{${w('Rs')}} - ${w('IzMin')}`,
      explanationKey: 'relation.zener.shunt.explain.ILmax',
      steps: [
        { use: 'Rs(ILmax,IzMin,VinMin,Vz)', explanationKey: 'relation.zener.shunt.step.ILmax.1' },
        { latex: designLine, explanationKey: 'relation.zener.shunt.step.ILmax.2' },
      ],
    },
  ],
};
