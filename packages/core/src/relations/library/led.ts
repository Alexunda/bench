import { add, divide, multiply, subtract } from '../../quantity/arithmetic.js';
import type { LatexRenderer, Relation } from '../types.js';
import { I_FORWARD, I_FORWARD_MAX, P_SERIES, R_SERIES, V_FORWARD, V_SUPPLY } from './variables.js';

/** The line every rearrangement here passes through: the resistor drops what is left over. */
const resistorDrop = (w: LatexRenderer): string =>
  `${w('If')} \\cdot ${w('Rs')} = ${w('Vs')} - ${w('Vf')}`;

/**
 * LED series resistor.
 *
 * The resistor drops whatever the LED does not, so everything follows from `Vs − Vf`. The
 * inverse solution matters as much as the forward one: after the E-series layer snaps the
 * computed resistance to something buyable, the tool asks this relation what current that
 * standard part actually produces.
 */
export const ledSeriesResistor: Relation = {
  id: 'led.seriesResistor',
  nameKey: 'relation.led.name',
  courses: ['34600'],
  category: 'semiconductor',
  noteKey: 'relation.led.note',
  variables: [V_SUPPLY, V_FORWARD, I_FORWARD, R_SERIES, P_SERIES, I_FORWARD_MAX],
  practice: { sample: ['Vs', 'Vf', 'If'] },
  solutions: [
    {
      solves: 'Rs',
      requires: ['Vs', 'Vf', 'If'],
      statement: true,
      compute: ({ scalar }) => divide(subtract(scalar('Vs'), scalar('Vf')), scalar('If')),
      latex: (w) => `${w('Rs')} = \\frac{${w('Vs')} - ${w('Vf')}}{${w('If')}}`,
      explanationKey: 'relation.led.explain.Rs',
    },
    {
      solves: 'If',
      requires: ['Vs', 'Vf', 'Rs'],
      compute: ({ scalar }) => divide(subtract(scalar('Vs'), scalar('Vf')), scalar('Rs')),
      latex: (w) => `${w('If')} = \\frac{${w('Vs')} - ${w('Vf')}}{${w('Rs')}}`,
      explanationKey: 'relation.led.explain.If',
      steps: [
        { use: 'Rs(If,Vf,Vs)', explanationKey: 'relation.led.step.If.1' },
        { latex: resistorDrop, explanationKey: 'relation.led.step.If.2' },
      ],
    },
    {
      solves: 'Vf',
      requires: ['Vs', 'If', 'Rs'],
      compute: ({ scalar }) => subtract(scalar('Vs'), multiply(scalar('If'), scalar('Rs'))),
      latex: (w) => `${w('Vf')} = ${w('Vs')} - ${w('If')} \\cdot ${w('Rs')}`,
      explanationKey: 'relation.led.explain.Vf',
      steps: [
        { use: 'Rs(If,Vf,Vs)', explanationKey: 'relation.led.step.Vf.1' },
        { latex: resistorDrop, explanationKey: 'relation.led.step.Vf.2' },
      ],
    },
    {
      solves: 'Vs',
      requires: ['Vf', 'If', 'Rs'],
      compute: ({ scalar }) => add(scalar('Vf'), multiply(scalar('If'), scalar('Rs'))),
      latex: (w) => `${w('Vs')} = ${w('Vf')} + ${w('If')} \\cdot ${w('Rs')}`,
      explanationKey: 'relation.led.explain.Vs',
      steps: [
        { use: 'Rs(If,Vf,Vs)', explanationKey: 'relation.led.step.Vs.1' },
        { latex: resistorDrop, explanationKey: 'relation.led.step.Vs.2' },
      ],
    },
    {
      solves: 'Ps',
      requires: ['Vs', 'Vf', 'If'],
      statement: true,
      compute: ({ scalar }) => multiply(subtract(scalar('Vs'), scalar('Vf')), scalar('If')),
      latex: (w) => `${w('Ps')} = \\left(${w('Vs')} - ${w('Vf')}\\right) \\cdot ${w('If')}`,
      explanationKey: 'relation.led.explain.Ps',
    },
  ],
};
