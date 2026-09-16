import { add, divide, multiply, subtract } from '../../quantity/arithmetic.js';
import { quantity } from '../../quantity/quantity.js';
import { PERCENT } from '../../quantity/units.js';
import type { LatexRenderer, Relation } from '../types.js';
import { LOADING_ERROR, R1, R2, R2_EFFECTIVE, RLOAD, VIN, VOUT, VOUT_LOADED } from './variables.js';

/**
 * Both resistors are found by rearranging the same cross-multiplied line, so it is written
 * once here rather than once in each step list.
 */
const crossMultiplied = (w: LatexRenderer): string =>
  `${w('Vout')} \\cdot \\left(${w('R1')} + ${w('R2')}\\right) = ${w('Vin')} \\cdot ${w('R2')}`;

/**
 * The unloaded divider. Correct only when nothing meaningful is drawn from the tap.
 *
 * Trap 5 in the brief: shipping this without the loaded case is the single most common
 * source of wrong answers in first-year circuit work, so `dividerLoaded` below is not
 * optional extra credit — it is the point, and `dividerLoadingRule` makes the gap visible.
 */
export const dividerUnloaded: Relation = {
  id: 'divider.unloaded',
  nameKey: 'relation.divider.unloaded.name',
  courses: ['34600'],
  category: 'dc',
  noteKey: 'relation.divider.unloaded.note',
  variables: [VIN, VOUT, R1, R2],
  practice: { sample: ['Vin', 'R1', 'R2'] },
  solutions: [
    {
      solves: 'Vout',
      requires: ['Vin', 'R1', 'R2'],
      statement: true,
      compute: ({ scalar }) =>
        multiply(scalar('Vin'), divide(scalar('R2'), add(scalar('R1'), scalar('R2')))),
      latex: (w) => `${w('Vout')} = ${w('Vin')} \\cdot \\frac{${w('R2')}}{${w('R1')} + ${w('R2')}}`,
      explanationKey: 'relation.divider.unloaded.explain.Vout',
    },
    {
      solves: 'Vin',
      requires: ['Vout', 'R1', 'R2'],
      compute: ({ scalar }) =>
        multiply(scalar('Vout'), divide(add(scalar('R1'), scalar('R2')), scalar('R2'))),
      latex: (w) => `${w('Vin')} = ${w('Vout')} \\cdot \\frac{${w('R1')} + ${w('R2')}}{${w('R2')}}`,
      explanationKey: 'relation.divider.unloaded.explain.Vin',
      steps: [
        {
          use: 'Vout(R1,R2,Vin)',
          explanationKey: 'relation.divider.unloaded.step.Vin.1',
        },
      ],
    },
    {
      solves: 'R1',
      requires: ['Vin', 'Vout', 'R2'],
      compute: ({ scalar }) =>
        multiply(scalar('R2'), divide(subtract(scalar('Vin'), scalar('Vout')), scalar('Vout'))),
      latex: (w) =>
        `${w('R1')} = ${w('R2')} \\cdot \\frac{${w('Vin')} - ${w('Vout')}}{${w('Vout')}}`,
      explanationKey: 'relation.divider.unloaded.explain.R1',
      steps: [
        { use: 'Vout(R1,R2,Vin)', explanationKey: 'relation.divider.unloaded.step.R1.1' },
        { latex: crossMultiplied, explanationKey: 'relation.divider.unloaded.step.R1.2' },
        {
          latex: (w) =>
            `${w('R1')} + ${w('R2')} = \\frac{${w('Vin')} \\cdot ${w('R2')}}{${w('Vout')}}`,
          explanationKey: 'relation.divider.unloaded.step.R1.3',
        },
      ],
    },
    {
      solves: 'R2',
      requires: ['Vin', 'Vout', 'R1'],
      compute: ({ scalar }) =>
        multiply(scalar('R1'), divide(scalar('Vout'), subtract(scalar('Vin'), scalar('Vout')))),
      latex: (w) =>
        `${w('R2')} = ${w('R1')} \\cdot \\frac{${w('Vout')}}{${w('Vin')} - ${w('Vout')}}`,
      explanationKey: 'relation.divider.unloaded.explain.R2',
      steps: [
        { use: 'Vout(R1,R2,Vin)', explanationKey: 'relation.divider.unloaded.step.R2.1' },
        { latex: crossMultiplied, explanationKey: 'relation.divider.unloaded.step.R2.2' },
        {
          latex: (w) =>
            `${w('Vout')} \\cdot ${w('R1')} = \\left(${w('Vin')} - ${w('Vout')}\\right) \\cdot ${w('R2')}`,
          explanationKey: 'relation.divider.unloaded.step.R2.3',
        },
      ],
    },
  ],
};

/**
 * The loaded divider. The load sits in parallel with the lower leg, which pulls the tap
 * down — by a third, in the textbook case where all three resistors are equal.
 */
export const dividerLoaded: Relation = {
  id: 'divider.loaded',
  nameKey: 'relation.divider.loaded.name',
  courses: ['34600'],
  category: 'dc',
  noteKey: 'relation.divider.loaded.note',
  variables: [VIN, R1, R2, RLOAD, R2_EFFECTIVE, VOUT_LOADED, VOUT, LOADING_ERROR],
  // Every line here is a statement, so a problem is a chain through all three: the parallel
  // lower leg, the tap it produces, and how far that is from the unloaded prediction — which
  // is why the unloaded relation has to come along.
  practice: {
    sample: ['Vin', 'R1', 'R2', 'RL'],
    alongside: [dividerUnloaded],
    /*
     * A load a thousand times the lower leg is arithmetically a loaded divider and
     * pedagogically an unloaded one: the answer would be "0.003% lower, near enough zero".
     * Requiring a loading error worth stating is what keeps every problem here about trap 5.
     */
    domains: { loadingError: { min: quantity(-60, PERCENT), max: quantity(-1, PERCENT) } },
  },
  solutions: [
    {
      solves: 'R2eff',
      requires: ['R2', 'RL'],
      statement: true,
      compute: ({ scalar }) =>
        divide(multiply(scalar('R2'), scalar('RL')), add(scalar('R2'), scalar('RL'))),
      latex: (w) => `${w('R2eff')} = \\frac{${w('R2')} \\cdot ${w('RL')}}{${w('R2')} + ${w('RL')}}`,
      explanationKey: 'relation.divider.loaded.explain.R2eff',
    },
    {
      solves: 'VoutLoaded',
      requires: ['Vin', 'R1', 'R2eff'],
      statement: true,
      compute: ({ scalar }) =>
        multiply(scalar('Vin'), divide(scalar('R2eff'), add(scalar('R1'), scalar('R2eff')))),
      latex: (w) =>
        `${w('VoutLoaded')} = ${w('Vin')} \\cdot \\frac{${w('R2eff')}}{${w('R1')} + ${w('R2eff')}}`,
      explanationKey: 'relation.divider.loaded.explain.VoutLoaded',
    },
    {
      // The point of the whole relation: not just the right answer, but how wrong the
      // unloaded one was for this particular load.
      solves: 'loadingError',
      requires: ['Vout', 'VoutLoaded'],
      statement: true,
      compute: ({ scalar }) =>
        divide(subtract(scalar('VoutLoaded'), scalar('Vout')), scalar('Vout')),
      latex: (w) =>
        `${w('loadingError')} = \\frac{${w('VoutLoaded')} - ${w('Vout')}}{${w('Vout')}}`,
      explanationKey: 'relation.divider.loaded.explain.loadingError',
    },
  ],
};
