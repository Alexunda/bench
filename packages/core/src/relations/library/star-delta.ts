import { add, divide, multiply } from '../../quantity/arithmetic.js';
import type { LatexRenderer, Relation, SolutionInputs } from '../types.js';
import { R_DELTA_AB, R_DELTA_BC, R_DELTA_CA, R_STAR_A, R_STAR_B, R_STAR_C } from './variables.js';

/**
 * The star–delta (Y–Δ) transformation, both ways.
 *
 * Star resistors are named for the node they hang from: R_a joins node a to the centre. Delta
 * resistors are named for the two nodes they join, so R_ab lies opposite node c. That naming is
 * the whole mnemonic: going to delta, divide by the star resistor *opposite*; going to star,
 * multiply the two delta resistors *beside* the node.
 *
 * Two relations rather than one, so practice asks each direction on its own.
 */

const productSum = (w: LatexRenderer): string =>
  `${w('Ra')} \\cdot ${w('Rb')} + ${w('Rb')} \\cdot ${w('Rc')} + ${w('Rc')} \\cdot ${w('Ra')}`;
const deltaSum = (w: LatexRenderer): string => `${w('Rab')} + ${w('Rbc')} + ${w('Rca')}`;

function productSumOf({ scalar }: SolutionInputs) {
  return add(
    add(multiply(scalar('Ra'), scalar('Rb')), multiply(scalar('Rb'), scalar('Rc'))),
    multiply(scalar('Rc'), scalar('Ra')),
  );
}

function deltaSumOf({ scalar }: SolutionInputs) {
  return add(add(scalar('Rab'), scalar('Rbc')), scalar('Rca'));
}

export const starToDelta: Relation = {
  id: 'network.starToDelta',
  nameKey: 'relation.network.starToDelta.name',
  courses: ['34600'],
  category: 'network',
  noteKey: 'relation.network.starToDelta.note',
  variables: [R_STAR_A, R_STAR_B, R_STAR_C, R_DELTA_AB, R_DELTA_BC, R_DELTA_CA],
  practice: { sample: ['Ra', 'Rb', 'Rc'] },
  solutions: [
    {
      solves: 'Rab',
      requires: ['Ra', 'Rb', 'Rc'],
      statement: true,
      compute: (inputs) => divide(productSumOf(inputs), inputs.scalar('Rc')),
      latex: (w) => `${w('Rab')} = \\frac{${productSum(w)}}{${w('Rc')}}`,
      explanationKey: 'relation.network.starToDelta.explain.Rab',
    },
    {
      solves: 'Rbc',
      requires: ['Ra', 'Rb', 'Rc'],
      statement: true,
      compute: (inputs) => divide(productSumOf(inputs), inputs.scalar('Ra')),
      latex: (w) => `${w('Rbc')} = \\frac{${productSum(w)}}{${w('Ra')}}`,
      explanationKey: 'relation.network.starToDelta.explain.Rbc',
    },
    {
      solves: 'Rca',
      requires: ['Ra', 'Rb', 'Rc'],
      statement: true,
      compute: (inputs) => divide(productSumOf(inputs), inputs.scalar('Rb')),
      latex: (w) => `${w('Rca')} = \\frac{${productSum(w)}}{${w('Rb')}}`,
      explanationKey: 'relation.network.starToDelta.explain.Rca',
    },
  ],
};

export const deltaToStar: Relation = {
  id: 'network.deltaToStar',
  nameKey: 'relation.network.deltaToStar.name',
  courses: ['34600'],
  category: 'network',
  noteKey: 'relation.network.deltaToStar.note',
  variables: [R_DELTA_AB, R_DELTA_BC, R_DELTA_CA, R_STAR_A, R_STAR_B, R_STAR_C],
  practice: { sample: ['Rab', 'Rbc', 'Rca'] },
  solutions: [
    {
      solves: 'Ra',
      requires: ['Rab', 'Rbc', 'Rca'],
      statement: true,
      compute: (inputs) =>
        divide(multiply(inputs.scalar('Rab'), inputs.scalar('Rca')), deltaSumOf(inputs)),
      latex: (w) => `${w('Ra')} = \\frac{${w('Rab')} \\cdot ${w('Rca')}}{${deltaSum(w)}}`,
      explanationKey: 'relation.network.deltaToStar.explain.Ra',
    },
    {
      solves: 'Rb',
      requires: ['Rab', 'Rbc', 'Rca'],
      statement: true,
      compute: (inputs) =>
        divide(multiply(inputs.scalar('Rab'), inputs.scalar('Rbc')), deltaSumOf(inputs)),
      latex: (w) => `${w('Rb')} = \\frac{${w('Rab')} \\cdot ${w('Rbc')}}{${deltaSum(w)}}`,
      explanationKey: 'relation.network.deltaToStar.explain.Rb',
    },
    {
      solves: 'Rc',
      requires: ['Rab', 'Rbc', 'Rca'],
      statement: true,
      compute: (inputs) =>
        divide(multiply(inputs.scalar('Rbc'), inputs.scalar('Rca')), deltaSumOf(inputs)),
      latex: (w) => `${w('Rc')} = \\frac{${w('Rbc')} \\cdot ${w('Rca')}}{${deltaSum(w)}}`,
      explanationKey: 'relation.network.deltaToStar.explain.Rc',
    },
  ],
};
