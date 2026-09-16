import { divide, multiply } from '../../quantity/arithmetic.js';
import type { Relation } from '../types.js';
import {
  DERATING,
  E_CAPACITY,
  I_LOAD,
  P_LOAD,
  Q_CAPACITY,
  RUNTIME,
  V_NOMINAL,
} from './variables.js';

/**
 * Battery runtime.
 *
 * A cell is sold in mAh or in Wh, so both routes to a runtime are here, along with the
 * nominal voltage that converts between them. The derating factor is not decoration: a cell
 * does not deliver its nameplate capacity at a real load or a real temperature, and a
 * calculation that assumes it does is optimistic by a useful margin.
 *
 * Dimensionally this is honest rather than a unit trick — charge over current is time, and
 * energy over power is time, so the unit system checks the whole thing for free.
 */
export const batteryRuntime: Relation = {
  id: 'battery.runtime',
  nameKey: 'relation.battery.name',
  courses: ['34600'],
  category: 'power',
  noteKey: 'relation.battery.note',
  variables: [Q_CAPACITY, E_CAPACITY, V_NOMINAL, I_LOAD, P_LOAD, DERATING, RUNTIME],
  practice: { sample: ['Qcap', 'Vnom', 'Iload', 'derating'] },
  solutions: [
    {
      solves: 'runtime',
      requires: ['Qcap', 'Iload', 'derating'],
      statement: true,
      compute: ({ scalar }) =>
        divide(multiply(scalar('Qcap'), scalar('derating')), scalar('Iload')),
      latex: (w) => `${w('runtime')} = \\frac{${w('Qcap')} \\cdot ${w('derating')}}{${w('Iload')}}`,
      explanationKey: 'relation.battery.explain.runtimeFromCharge',
    },
    {
      solves: 'runtime',
      requires: ['Ecap', 'Pload', 'derating'],
      statement: true,
      compute: ({ scalar }) =>
        divide(multiply(scalar('Ecap'), scalar('derating')), scalar('Pload')),
      latex: (w) => `${w('runtime')} = \\frac{${w('Ecap')} \\cdot ${w('derating')}}{${w('Pload')}}`,
      explanationKey: 'relation.battery.explain.runtimeFromEnergy',
    },
    {
      solves: 'Iload',
      requires: ['Qcap', 'runtime', 'derating'],
      compute: ({ scalar }) =>
        divide(multiply(scalar('Qcap'), scalar('derating')), scalar('runtime')),
      latex: (w) => `${w('Iload')} = \\frac{${w('Qcap')} \\cdot ${w('derating')}}{${w('runtime')}}`,
      explanationKey: 'relation.battery.explain.Iload',
      steps: [
        { use: 'runtime(Iload,Qcap,derating)', explanationKey: 'relation.battery.step.Iload.1' },
        {
          latex: (w) =>
            `${w('Iload')} \\cdot ${w('runtime')} = ${w('Qcap')} \\cdot ${w('derating')}`,
          explanationKey: 'relation.battery.step.Iload.2',
        },
      ],
    },
    {
      solves: 'Qcap',
      requires: ['Ecap', 'Vnom'],
      compute: ({ scalar }) => divide(scalar('Ecap'), scalar('Vnom')),
      latex: (w) => `${w('Qcap')} = \\frac{${w('Ecap')}}{${w('Vnom')}}`,
      explanationKey: 'relation.battery.explain.Qcap',
      steps: [{ use: 'Ecap(Qcap,Vnom)', explanationKey: 'relation.battery.step.Qcap.1' }],
    },
    {
      solves: 'Ecap',
      requires: ['Qcap', 'Vnom'],
      statement: true,
      compute: ({ scalar }) => multiply(scalar('Qcap'), scalar('Vnom')),
      latex: (w) => `${w('Ecap')} = ${w('Qcap')} \\cdot ${w('Vnom')}`,
      explanationKey: 'relation.battery.explain.Ecap',
    },
    {
      solves: 'Pload',
      requires: ['Iload', 'Vnom'],
      statement: true,
      compute: ({ scalar }) => multiply(scalar('Iload'), scalar('Vnom')),
      latex: (w) => `${w('Pload')} = ${w('Iload')} \\cdot ${w('Vnom')}`,
      explanationKey: 'relation.battery.explain.Pload',
    },
  ],
};
