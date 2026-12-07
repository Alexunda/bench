import { add, divide, multiply, subtract } from '../../quantity/arithmetic.js';
import { quantity, toBaseValue } from '../../quantity/quantity.js';
import { COUNT, SECOND } from '../../quantity/units.js';
import type { Relation } from '../types.js';
import { frequencyPeriod } from './period.js';
import {
  F_MAX,
  STAGES,
  T_CLOCK_TO_Q,
  T_LOGIC,
  T_MIN,
  T_PD_LIST,
  T_PD_STAGE,
  T_SETUP,
} from './variables.js';

/**
 * How fast a digital circuit can be clocked, in the three steps 02138 takes to get there.
 *
 * 1. A combinational path is as slow as the gates along it: the critical path is the slowest
 *    such sum, and finding it is the skill — adding it up is this relation.
 * 2. A synchronous circuit has to get a new value out of its flip-flops, through that path and
 *    into the next flip-flops' setup window within one period.
 * 3. A ripple counter has no path to speak of, but each stage is clocked by the one before it,
 *    so its last output settles only after every stage's delay in turn.
 *
 * The shortest period is `T` and the fastest clock `f`, the same variables `frequencyPeriod`
 * relates, so `f = 1/T` is said there and nowhere else; a problem that asks for the frequency
 * goes through it.
 */

export const criticalPath: Relation = {
  id: 'timing.criticalPath',
  nameKey: 'relation.timing.criticalPath.name',
  courses: ['02138'],
  category: 'digital',
  noteKey: 'relation.timing.criticalPath.note',
  variables: [T_PD_LIST, T_LOGIC],
  practice: { sample: ['tpdList'] },
  solutions: [
    {
      solves: 'tlogic',
      requires: ['tpdList'],
      statement: true,
      compute: ({ list }) =>
        list('tpdList').reduce((total, delay) => add(total, delay), quantity(0, SECOND)),
      latex: (w) => `${w('tlogic')} = ${w('tpdList')}`,
      explanationKey: 'relation.timing.criticalPath.explain',
    },
  ],
};

export const synchronousTiming: Relation = {
  id: 'timing.synchronous',
  nameKey: 'relation.timing.synchronous.name',
  courses: ['02138'],
  category: 'digital',
  noteKey: 'relation.timing.synchronous.note',
  variables: [T_CLOCK_TO_Q, T_LOGIC, T_SETUP, T_MIN, F_MAX],
  practice: { sample: ['tcq', 'tlogic', 'tsu'], alongside: [frequencyPeriod] },
  solutions: [
    {
      solves: 'T',
      requires: ['tcq', 'tlogic', 'tsu'],
      statement: true,
      compute: ({ scalar }) => add(add(scalar('tcq'), scalar('tlogic')), scalar('tsu')),
      latex: (w) => `${w('T')} = ${w('tcq')} + ${w('tlogic')} + ${w('tsu')}`,
      explanationKey: 'relation.timing.synchronous.explain.T',
    },
    {
      solves: 'tlogic',
      requires: ['T', 'tcq', 'tsu'],
      compute: ({ scalar }) => subtract(subtract(scalar('T'), scalar('tcq')), scalar('tsu')),
      latex: (w) => `${w('tlogic')} = ${w('T')} - ${w('tcq')} - ${w('tsu')}`,
      explanationKey: 'relation.timing.synchronous.explain.tlogic',
      steps: [
        { use: 'T(tcq,tlogic,tsu)', explanationKey: 'relation.timing.synchronous.step.tlogic.1' },
      ],
    },
    {
      solves: 'tsu',
      requires: ['T', 'tcq', 'tlogic'],
      compute: ({ scalar }) => subtract(subtract(scalar('T'), scalar('tcq')), scalar('tlogic')),
      latex: (w) => `${w('tsu')} = ${w('T')} - ${w('tcq')} - ${w('tlogic')}`,
      explanationKey: 'relation.timing.synchronous.explain.tsu',
      steps: [
        { use: 'T(tcq,tlogic,tsu)', explanationKey: 'relation.timing.synchronous.step.tsu.1' },
      ],
    },
    {
      solves: 'tcq',
      requires: ['T', 'tlogic', 'tsu'],
      compute: ({ scalar }) => subtract(subtract(scalar('T'), scalar('tlogic')), scalar('tsu')),
      latex: (w) => `${w('tcq')} = ${w('T')} - ${w('tlogic')} - ${w('tsu')}`,
      explanationKey: 'relation.timing.synchronous.explain.tcq',
      steps: [
        { use: 'T(tcq,tlogic,tsu)', explanationKey: 'relation.timing.synchronous.step.tcq.1' },
      ],
    },
  ],
};

/**
 * A ripple counter's settling time. Stage k is clocked by stage k − 1's output, so a carry into
 * the top bit — 0111 to 1000 — passes through every stage in turn, and the count on the outputs
 * is not the count until the last of them has switched. The counter keeps counting faster than
 * this; what fails is anything that reads it.
 *
 * The flip-flop simulator draws exactly this: its staggered edges are this relation's `t_pd`
 * apart, and a test holds the two together.
 */
export const rippleCounter: Relation = {
  id: 'timing.ripple',
  nameKey: 'relation.timing.ripple.name',
  courses: ['02138'],
  category: 'digital',
  noteKey: 'relation.timing.ripple.note',
  variables: [STAGES, T_PD_STAGE, T_MIN, F_MAX],
  practice: { sample: ['n', 'tpd'], alongside: [frequencyPeriod] },
  solutions: [
    {
      solves: 'T',
      requires: ['n', 'tpd'],
      statement: true,
      compute: ({ scalar }) => multiply(scalar('n'), scalar('tpd')),
      latex: (w) => `${w('T')} = ${w('n')} \\cdot ${w('tpd')}`,
      explanationKey: 'relation.timing.ripple.explain.T',
    },
    {
      solves: 'tpd',
      requires: ['T', 'n'],
      compute: ({ scalar }) => divide(scalar('T'), scalar('n')),
      latex: (w) => `${w('tpd')} = \\frac{${w('T')}}{${w('n')}}`,
      explanationKey: 'relation.timing.ripple.explain.tpd',
      steps: [{ use: 'T(n,tpd)', explanationKey: 'relation.timing.ripple.step.tpd.1' }],
    },
    {
      solves: 'n',
      requires: ['T', 'tpd'],
      // Whole stages, rounded down: a stage that does not settle in time cannot be added. The
      // whisker of tolerance keeps 4 × 13 ns / 13 ns at 4 when floating point says 3.9999999.
      compute: ({ scalar }) =>
        quantity(Math.floor(toBaseValue(divide(scalar('T'), scalar('tpd'))) * (1 + 1e-9)), COUNT),
      latex: (w) => `${w('n')} = \\left\\lfloor \\frac{${w('T')}}{${w('tpd')}} \\right\\rfloor`,
      explanationKey: 'relation.timing.ripple.explain.n',
      steps: [
        { use: 'T(n,tpd)', explanationKey: 'relation.timing.ripple.step.n.1' },
        {
          latex: (w) => `${w('n')} = \\frac{${w('T')}}{${w('tpd')}}`,
          explanationKey: 'relation.timing.ripple.step.n.2',
        },
      ],
    },
  ],
};
