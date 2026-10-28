import { add, divide, multiply, scale, subtract } from '../../quantity/arithmetic.js';
import { type Quantity, quantity, toBaseValue } from '../../quantity/quantity.js';
import { OHM, RATIO } from '../../quantity/units.js';
import { solutionKey } from '../solutions.js';
import type {
  LatexRenderer,
  Relation,
  RelationId,
  Solution,
  VariableId,
  VariableSpec,
} from '../types.js';
import {
  CAPACITANCE,
  CORNER,
  I_AT_T,
  I_FINAL,
  I_INITIAL,
  INDUCTANCE,
  R,
  TAU,
  TIME,
  V_AT_T,
  V_FINAL,
  V_INITIAL,
} from './variables.js';

/**
 * First-order circuits: the two time constants, the corner frequency they set, and the step
 * response every RC and RL circuit follows.
 *
 * These are the three formulas Phase 5 wrote into `sim/first-order.ts` and promised to Phase 7
 * (ADR 0019). They live here now, and the PWM demo takes them from here through the solver.
 *
 * The step response is the one formula that also exists outside a relation: `relax` in the
 * simulation kernel integrates exactly this curve thousands of times a frame, where `solve()`
 * would be far too slow. A test pins the two together (ADR 0021).
 */

const ONE = quantity(1, RATIO);
const TWO_PI = 2 * Math.PI;

export const rcTimeConstant: Relation = {
  id: 'firstOrder.rc',
  nameKey: 'relation.firstOrder.rc.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.firstOrder.rc.note',
  variables: [R, CAPACITANCE, TAU],
  practice: { sample: ['R', 'C'] },
  solutions: [
    {
      solves: 'tau',
      requires: ['R', 'C'],
      statement: true,
      compute: ({ scalar }) => multiply(scalar('R'), scalar('C')),
      latex: (w) => `${w('tau')} = ${w('R')} \\cdot ${w('C')}`,
      explanationKey: 'relation.firstOrder.rc.explain.tau',
    },
    {
      solves: 'R',
      requires: ['C', 'tau'],
      compute: ({ scalar }) => divide(scalar('tau'), scalar('C')),
      latex: (w) => `${w('R')} = \\frac{${w('tau')}}{${w('C')}}`,
      explanationKey: 'relation.firstOrder.rc.explain.R',
      steps: [{ use: 'tau(C,R)', explanationKey: 'relation.firstOrder.rc.step.R.1' }],
    },
    {
      solves: 'C',
      requires: ['R', 'tau'],
      compute: ({ scalar }) => divide(scalar('tau'), scalar('R')),
      latex: (w) => `${w('C')} = \\frac{${w('tau')}}{${w('R')}}`,
      explanationKey: 'relation.firstOrder.rc.explain.C',
      steps: [{ use: 'tau(C,R)', explanationKey: 'relation.firstOrder.rc.step.C.1' }],
    },
  ],
};

export const rlTimeConstant: Relation = {
  id: 'firstOrder.rl',
  nameKey: 'relation.firstOrder.rl.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.firstOrder.rl.note',
  variables: [INDUCTANCE, R, TAU],
  practice: {
    sample: ['Lind', 'R'],
    // An inductor's partner is a winding or a sense resistor, not a megohm.
    domains: { R: { min: quantity(1, OHM), max: quantity(10e3, OHM) } },
  },
  solutions: [
    {
      solves: 'tau',
      requires: ['Lind', 'R'],
      statement: true,
      compute: ({ scalar }) => divide(scalar('Lind'), scalar('R')),
      latex: (w) => `${w('tau')} = \\frac{${w('Lind')}}{${w('R')}}`,
      explanationKey: 'relation.firstOrder.rl.explain.tau',
    },
    {
      solves: 'Lind',
      requires: ['R', 'tau'],
      compute: ({ scalar }) => multiply(scalar('tau'), scalar('R')),
      latex: (w) => `${w('Lind')} = ${w('tau')} \\cdot ${w('R')}`,
      explanationKey: 'relation.firstOrder.rl.explain.Lind',
      steps: [{ use: 'tau(Lind,R)', explanationKey: 'relation.firstOrder.rl.step.Lind.1' }],
    },
    {
      solves: 'R',
      requires: ['Lind', 'tau'],
      compute: ({ scalar }) => divide(scalar('Lind'), scalar('tau')),
      latex: (w) => `${w('R')} = \\frac{${w('Lind')}}{${w('tau')}}`,
      explanationKey: 'relation.firstOrder.rl.explain.R',
      steps: [{ use: 'tau(Lind,R)', explanationKey: 'relation.firstOrder.rl.step.R.1' }],
    },
  ],
};

/**
 * The corner, from the time constant rather than from R and C. That is what keeps one formula
 * serving both circuits: an RC filter and an RL filter differ only in how τ is made, so
 * `f_c = 1/(2πRC)` and `f_c = R/(2πL)` are this one line after `τ = RC` or `τ = L/R`.
 */
export const cornerFrequency: Relation = {
  id: 'firstOrder.corner',
  nameKey: 'relation.firstOrder.corner.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.firstOrder.corner.note',
  variables: [TAU, CORNER],
  // From a resistor and a capacitor, so a problem is a filter somebody could build.
  practice: { sample: ['R', 'C'], alongside: [rcTimeConstant] },
  solutions: [
    {
      solves: 'fc',
      requires: ['tau'],
      statement: true,
      compute: ({ scalar }) => divide(ONE, scale(scalar('tau'), TWO_PI)),
      latex: (w) => `${w('fc')} = \\frac{1}{2\\pi \\cdot ${w('tau')}}`,
      explanationKey: 'relation.firstOrder.corner.explain.fc',
    },
    {
      solves: 'tau',
      requires: ['fc'],
      compute: ({ scalar }) => divide(ONE, scale(scalar('fc'), TWO_PI)),
      latex: (w) => `${w('tau')} = \\frac{1}{2\\pi \\cdot ${w('fc')}}`,
      explanationKey: 'relation.firstOrder.corner.explain.tau',
      steps: [{ use: 'fc(tau)', explanationKey: 'relation.firstOrder.corner.step.tau.1' }],
    },
  ],
};

// ---------------------------------------------------------------------------------------
// The step response
// ---------------------------------------------------------------------------------------

/**
 * `x(t) = x∞ + (x₀ − x∞)·e^(−t/τ)`, for whichever quantity cannot jump: a capacitor's voltage
 * or an inductor's current. One function writes the formula, so the capacitor and the inductor
 * are the same equation stated about two different things rather than two copies of it.
 *
 * It covers charging and discharging alike — charging is x₀ = 0, discharging is x∞ = 0 — which
 * is why the tool needs no separate case for either.
 */
function stepResponse(options: {
  readonly id: RelationId;
  readonly key: string;
  readonly initial: VariableSpec;
  readonly final: VariableSpec;
  readonly at: VariableSpec;
}): Relation {
  const { id, key } = options;
  const x0 = options.initial.id;
  const xInf = options.final.id;
  const xt = options.at.id;

  /** The step still to come, as a fraction of the whole step — what the exponential decays. */
  const remaining = (w: LatexRenderer): string =>
    `e^{-${w('t')} / ${w('tau')}} = \\frac{${w(xt)} - ${w(xInf)}}{${w(x0)} - ${w(xInf)}}`;
  const logarithm = (w: LatexRenderer): string =>
    `-\\frac{${w('t')}}{${w('tau')}} = \\ln\\left(\\frac{${w(xt)} - ${w(xInf)}}{${w(x0)} - ${w(xInf)}}\\right)`;

  /**
   * ln((x₀ − x∞)/(x − x∞)): how many time constants it takes to get from x₀ to x. Not a number
   * when x lies beyond x∞, and infinite when x is x∞ itself — the curve only ever approaches
   * it — and the non-physical-result rule says so rather than this inventing an answer.
   */
  const timeConstants = (scalar: (id: VariableId) => Quantity): number =>
    Math.log(
      toBaseValue(divide(subtract(scalar(x0), scalar(xInf)), subtract(scalar(xt), scalar(xInf)))),
    );

  const statement: Solution = {
    solves: xt,
    requires: [x0, xInf, 't', 'tau'],
    statement: true,
    compute: ({ scalar }) => {
      const decay = Math.exp(-toBaseValue(divide(scalar('t'), scalar('tau'))));
      return add(scalar(xInf), scale(subtract(scalar(x0), scalar(xInf)), decay));
    },
    latex: (w) =>
      `${w(xt)} = ${w(xInf)} + \\left(${w(x0)} - ${w(xInf)}\\right) \\cdot e^{-${w('t')} / ${w('tau')}}`,
    explanationKey: `${key}.explain.at`,
  };
  const start = solutionKey(statement);

  return {
    id,
    nameKey: `${key}.name`,
    courses: ['34600'],
    category: 'ac',
    noteKey: `${key}.note`,
    variables: [options.initial, options.final, TAU, TIME, options.at],
    practice: {
      /*
       * A charge from zero. Drawing the start from the rails too would make one problem in
       * every few a "step" from 5 V to 5 V, whose answer is that nothing happens. Discharge is
       * the same curve the other way up, and the tool shows both.
       */
      sample: [x0, xInf, 'tau', 't'],
      domains: {
        [x0]: {
          realistic: { kind: 'choices', values: [quantity(0, options.initial.unit)] },
        },
      },
    },
    solutions: [
      statement,
      {
        solves: 't',
        requires: [x0, xInf, xt, 'tau'],
        compute: ({ scalar }) => scale(scalar('tau'), timeConstants(scalar)),
        latex: (w) =>
          `${w('t')} = ${w('tau')} \\cdot \\ln\\left(\\frac{${w(x0)} - ${w(xInf)}}{${w(xt)} - ${w(xInf)}}\\right)`,
        explanationKey: `${key}.explain.t`,
        steps: [
          { use: start, explanationKey: `${key}.step.t.1` },
          { latex: remaining, explanationKey: `${key}.step.t.2` },
          { latex: logarithm, explanationKey: `${key}.step.t.3` },
        ],
      },
      {
        solves: 'tau',
        requires: [x0, xInf, xt, 't'],
        compute: ({ scalar }) => scale(scalar('t'), 1 / timeConstants(scalar)),
        latex: (w) =>
          `${w('tau')} = \\frac{${w('t')}}{\\ln\\left(\\frac{${w(x0)} - ${w(xInf)}}{${w(xt)} - ${w(xInf)}}\\right)}`,
        explanationKey: `${key}.explain.tau`,
        steps: [
          { use: start, explanationKey: `${key}.step.tau.1` },
          { latex: remaining, explanationKey: `${key}.step.tau.2` },
          { latex: logarithm, explanationKey: `${key}.step.tau.3` },
        ],
      },
    ],
  };
}

/** A capacitor's voltage cannot jump, so it is what an RC circuit's step response is about. */
export const capacitorStep: Relation = stepResponse({
  id: 'firstOrder.capacitorStep',
  key: 'relation.firstOrder.capacitorStep',
  initial: V_INITIAL,
  final: V_FINAL,
  at: V_AT_T,
});

/** An inductor's current cannot jump, so it is what an RL circuit's step response is about. */
export const inductorStep: Relation = stepResponse({
  id: 'firstOrder.inductorStep',
  key: 'relation.firstOrder.inductorStep',
  initial: I_INITIAL,
  final: I_FINAL,
  at: I_AT_T,
});
