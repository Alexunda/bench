import { add, divide, multiply, power, subtract } from '../../quantity/arithmetic.js';
import { fromBaseValue, quantity, toBaseValue } from '../../quantity/quantity.js';
import { DEGREE, HERTZ, RATIO } from '../../quantity/units.js';
import type { LatexRenderer, PracticeSpec, Relation } from '../types.js';
import { CORNER, FREQUENCY, GAIN, PHASE } from './variables.js';

/**
 * First-order low-pass and high-pass filters: how much of a sine gets through at a frequency,
 * and how late it arrives.
 *
 * Both are written against the corner rather than against R and C, so one pair of formulas
 * serves the RC and the RL circuit alike — the corner relation and the time constant before it
 * are where the two circuits differ. The Bode plot is these same statements solved across
 * frequency; nothing about the curve is written down a second time.
 *
 * Gain is the amplitude ratio |H|. In decibels it is 20·log₁₀|H|, but a decibel is a function
 * rather than a unit (ADR 0012), so the plot converts through `decibel/` and the sheet prints
 * the ratio (ADR 0021).
 */

const ONE = quantity(1, RATIO);

/** `f/f_c`, the only thing a first-order response depends on. */
const normalised = (w: LatexRenderer): string => `\\frac{${w('f')}}{${w('fc')}}`;

/** An arctangent is a ratio in, an angle out: radians are the base unit of `DEGREE`. */
function angle(radians: number) {
  return fromBaseValue(radians, DEGREE);
}

/** Two frequencies within a decade of each other: a question about the corner, not far from it. */
const PRACTICE: PracticeSpec = {
  sample: ['fc', 'f'],
  domains: {
    f: { min: quantity(1, HERTZ), max: quantity(1e6, HERTZ) },
    fc: { min: quantity(1, HERTZ), max: quantity(1e6, HERTZ) },
  },
};

export const lowPassFilter: Relation = {
  id: 'filter.lowPass',
  nameKey: 'relation.filter.lowPass.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.filter.lowPass.note',
  variables: [FREQUENCY, CORNER, GAIN, PHASE],
  practice: PRACTICE,
  solutions: [
    {
      solves: 'gain',
      requires: ['f', 'fc'],
      statement: true,
      compute: ({ scalar }) => {
        const x = divide(scalar('f'), scalar('fc'));
        return divide(ONE, power(add(ONE, power(x, 2)), 0.5));
      },
      latex: (w) => `${w('gain')} = \\frac{1}{\\sqrt{1 + \\left(${normalised(w)}\\right)^{2}}}`,
      explanationKey: 'relation.filter.lowPass.explain.gain',
    },
    {
      solves: 'phase',
      requires: ['f', 'fc'],
      statement: true,
      compute: ({ scalar }) => angle(-Math.atan(toBaseValue(divide(scalar('f'), scalar('fc'))))),
      latex: (w) => `${w('phase')} = -\\arctan\\left(${normalised(w)}\\right)`,
      explanationKey: 'relation.filter.lowPass.explain.phase',
    },
    {
      solves: 'f',
      requires: ['fc', 'gain'],
      compute: ({ scalar }) =>
        multiply(scalar('fc'), power(subtract(divide(ONE, power(scalar('gain'), 2)), ONE), 0.5)),
      latex: (w) =>
        `${w('f')} = ${w('fc')} \\cdot \\sqrt{\\frac{1}{\\left(${w('gain')}\\right)^{2}} - 1}`,
      explanationKey: 'relation.filter.lowPass.explain.f',
      steps: [
        { use: 'gain(f,fc)', explanationKey: 'relation.filter.lowPass.step.f.1' },
        {
          latex: (w) =>
            `\\frac{1}{\\left(${w('gain')}\\right)^{2}} = 1 + \\left(${normalised(w)}\\right)^{2}`,
          explanationKey: 'relation.filter.lowPass.step.f.2',
        },
      ],
    },
  ],
};

export const highPassFilter: Relation = {
  id: 'filter.highPass',
  nameKey: 'relation.filter.highPass.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.filter.highPass.note',
  variables: [FREQUENCY, CORNER, GAIN, PHASE],
  practice: PRACTICE,
  solutions: [
    {
      solves: 'gain',
      requires: ['f', 'fc'],
      statement: true,
      compute: ({ scalar }) => {
        const x = divide(scalar('f'), scalar('fc'));
        return divide(x, power(add(ONE, power(x, 2)), 0.5));
      },
      latex: (w) =>
        `${w('gain')} = \\frac{${normalised(w)}}{\\sqrt{1 + \\left(${normalised(w)}\\right)^{2}}}`,
      explanationKey: 'relation.filter.highPass.explain.gain',
    },
    {
      solves: 'phase',
      requires: ['f', 'fc'],
      statement: true,
      compute: ({ scalar }) => angle(Math.atan(toBaseValue(divide(scalar('fc'), scalar('f'))))),
      latex: (w) => `${w('phase')} = \\arctan\\left(\\frac{${w('fc')}}{${w('f')}}\\right)`,
      explanationKey: 'relation.filter.highPass.explain.phase',
    },
    {
      solves: 'f',
      requires: ['fc', 'gain'],
      compute: ({ scalar }) =>
        divide(
          multiply(scalar('fc'), scalar('gain')),
          power(subtract(ONE, power(scalar('gain'), 2)), 0.5),
        ),
      latex: (w) =>
        `${w('f')} = \\frac{${w('fc')} \\cdot ${w('gain')}}{\\sqrt{1 - \\left(${w('gain')}\\right)^{2}}}`,
      explanationKey: 'relation.filter.highPass.explain.f',
      steps: [
        { use: 'gain(f,fc)', explanationKey: 'relation.filter.highPass.step.f.1' },
        {
          latex: (w) =>
            `\\left(${w('gain')}\\right)^{2} \\cdot \\left(1 + \\left(${normalised(w)}\\right)^{2}\\right) = \\left(${normalised(w)}\\right)^{2}`,
          explanationKey: 'relation.filter.highPass.step.f.2',
        },
        {
          latex: (w) =>
            `\\left(${normalised(w)}\\right)^{2} \\cdot \\left(1 - \\left(${w('gain')}\\right)^{2}\\right) = \\left(${w('gain')}\\right)^{2}`,
          explanationKey: 'relation.filter.highPass.step.f.3',
        },
      ],
    },
  ],
};
