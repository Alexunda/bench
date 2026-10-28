import { add, divide, multiply, power, scale } from '../../quantity/arithmetic.js';
import { quantity } from '../../quantity/quantity.js';
import { RATIO, WATT } from '../../quantity/units.js';
import type { Relation } from '../types.js';
import { dividerUnloaded } from './divider.js';
import { ohmsLaw } from './ohm.js';
import {
  I_LOAD_OHM,
  I_NORTON,
  P_LOAD_OHM,
  P_MAX,
  R1,
  R1_SOURCE,
  R2,
  R2_SOURCE,
  R3,
  R3_SHARED,
  R_LOAD_OHM,
  R_THEVENIN,
  V_LOAD_OHM,
  V_SOURCE_1,
  V_SOURCE_2,
  V_THEVENIN,
  VOUT,
} from './variables.js';

/**
 * Thévenin and Norton equivalents of two small fixed networks, and what a load does to them.
 *
 * Fixed topologies, deliberately: trap 1 rules out a general solver, and these two are the
 * networks a first-year exam actually asks about. Each topology states only how its V_th and
 * R_th come about. Everything after that — the Norton conversion, a load, the most power it can
 * take — is one relation shared by both, because an equivalent circuit is the same thing
 * whichever network it came from.
 */

const ONE = quantity(1, RATIO);

/**
 * A divider with a resistor between its tap and the terminals.
 *
 * With nothing connected no current flows in R₃, so the terminals sit at the unloaded tap —
 * which is why V_th is the unloaded divider's own `V_out` rather than its formula restated.
 * Looking back in with the source shorted, R₁ and R₂ are in parallel, in series with R₃.
 */
export const theveninDivider: Relation = {
  id: 'thevenin.divider',
  nameKey: 'relation.thevenin.divider.name',
  courses: ['34600'],
  category: 'network',
  noteKey: 'relation.thevenin.divider.note',
  variables: [VOUT, R1, R2, R3, V_THEVENIN, R_THEVENIN],
  practice: { sample: ['Vin', 'R1', 'R2', 'R3'], alongside: [dividerUnloaded] },
  solutions: [
    {
      solves: 'Vth',
      requires: ['Vout'],
      statement: true,
      compute: ({ scalar }) => scalar('Vout'),
      latex: (w) => `${w('Vth')} = ${w('Vout')}`,
      explanationKey: 'relation.thevenin.divider.explain.Vth',
    },
    {
      solves: 'Rth',
      requires: ['R1', 'R2', 'R3'],
      statement: true,
      compute: ({ scalar }) =>
        add(
          divide(multiply(scalar('R1'), scalar('R2')), add(scalar('R1'), scalar('R2'))),
          scalar('R3'),
        ),
      latex: (w) =>
        `${w('Rth')} = \\frac{${w('R1')} \\cdot ${w('R2')}}{${w('R1')} + ${w('R2')}} + ${w('R3')}`,
      explanationKey: 'relation.thevenin.divider.explain.Rth',
    },
  ],
};

/**
 * Two sources, each behind its own resistor, into a shared resistor — Millman's theorem.
 *
 * Shorting the sources leaves all three resistors in parallel. The open-circuit voltage is each
 * source's short-circuit current, summed, times that same parallel resistance — the Norton
 * picture of each source, added at the node.
 */
export const theveninMillman: Relation = {
  id: 'thevenin.millman',
  nameKey: 'relation.thevenin.millman.name',
  courses: ['34600'],
  category: 'network',
  noteKey: 'relation.thevenin.millman.note',
  variables: [V_SOURCE_1, R1_SOURCE, V_SOURCE_2, R2_SOURCE, R3_SHARED, V_THEVENIN, R_THEVENIN],
  practice: { sample: ['V1', 'R1', 'V2', 'R2', 'R3'] },
  solutions: [
    {
      solves: 'Rth',
      requires: ['R1', 'R2', 'R3'],
      statement: true,
      compute: ({ scalar }) =>
        divide(
          ONE,
          add(add(divide(ONE, scalar('R1')), divide(ONE, scalar('R2'))), divide(ONE, scalar('R3'))),
        ),
      latex: (w) =>
        `${w('Rth')} = \\frac{1}{\\frac{1}{${w('R1')}} + \\frac{1}{${w('R2')}} + \\frac{1}{${w('R3')}}}`,
      explanationKey: 'relation.thevenin.millman.explain.Rth',
    },
    {
      solves: 'Vth',
      requires: ['V1', 'R1', 'V2', 'R2', 'Rth'],
      statement: true,
      compute: ({ scalar }) =>
        multiply(
          add(divide(scalar('V1'), scalar('R1')), divide(scalar('V2'), scalar('R2'))),
          scalar('Rth'),
        ),
      latex: (w) =>
        `${w('Vth')} = \\left(\\frac{${w('V1')}}{${w('R1')}} + \\frac{${w('V2')}}{${w('R2')}}\\right) \\cdot ${w('Rth')}`,
      explanationKey: 'relation.thevenin.millman.explain.Vth',
    },
  ],
};

/**
 * The equivalent itself: its Norton form, a load across it, and the most power it can deliver.
 *
 * The load is Ohm's law's own `R`, `I`, `V` and `P`, written R_L, I_L, V_L and P_L, so the
 * load's voltage and power come from `ohmsLaw` — the tool includes it, and so does a practice
 * problem — rather than from `V_L = I_L·R_L` written out here a second time.
 */
export const theveninLoad: Relation = {
  id: 'thevenin.load',
  nameKey: 'relation.thevenin.load.name',
  courses: ['34600'],
  category: 'network',
  noteKey: 'relation.thevenin.load.note',
  variables: [
    V_THEVENIN,
    R_THEVENIN,
    I_NORTON,
    R_LOAD_OHM,
    I_LOAD_OHM,
    V_LOAD_OHM,
    P_LOAD_OHM,
    P_MAX,
  ],
  practice: {
    sample: ['Vth', 'Rth', 'R'],
    alongside: [ohmsLaw],
    // A Thévenin source is a signal or a sensor as often as a supply: microwatts are fair game.
    domains: { P: { min: quantity(1e-6, WATT), max: quantity(100, WATT) } },
  },
  solutions: [
    {
      solves: 'IN',
      requires: ['Vth', 'Rth'],
      statement: true,
      compute: ({ scalar }) => divide(scalar('Vth'), scalar('Rth')),
      latex: (w) => `${w('IN')} = \\frac{${w('Vth')}}{${w('Rth')}}`,
      explanationKey: 'relation.thevenin.load.explain.IN',
    },
    {
      solves: 'I',
      requires: ['Vth', 'Rth', 'R'],
      statement: true,
      compute: ({ scalar }) => divide(scalar('Vth'), add(scalar('Rth'), scalar('R'))),
      latex: (w) => `${w('I')} = \\frac{${w('Vth')}}{${w('Rth')} + ${w('R')}}`,
      explanationKey: 'relation.thevenin.load.explain.I',
    },
    {
      solves: 'Pmax',
      requires: ['Vth', 'Rth'],
      statement: true,
      compute: ({ scalar }) => divide(power(scalar('Vth'), 2), scale(scalar('Rth'), 4)),
      latex: (w) => `${w('Pmax')} = \\frac{\\left(${w('Vth')}\\right)^{2}}{4 \\cdot ${w('Rth')}}`,
      explanationKey: 'relation.thevenin.load.explain.Pmax',
    },
    {
      // Measure the open-circuit voltage, then the short-circuit current: the bench method.
      solves: 'Rth',
      requires: ['Vth', 'IN'],
      compute: ({ scalar }) => divide(scalar('Vth'), scalar('IN')),
      latex: (w) => `${w('Rth')} = \\frac{${w('Vth')}}{${w('IN')}}`,
      explanationKey: 'relation.thevenin.load.explain.Rth',
      steps: [{ use: 'IN(Rth,Vth)', explanationKey: 'relation.thevenin.load.step.Rth.1' }],
    },
    {
      solves: 'Vth',
      requires: ['IN', 'Rth'],
      compute: ({ scalar }) => multiply(scalar('IN'), scalar('Rth')),
      latex: (w) => `${w('Vth')} = ${w('IN')} \\cdot ${w('Rth')}`,
      explanationKey: 'relation.thevenin.load.explain.Vth',
      steps: [{ use: 'IN(Rth,Vth)', explanationKey: 'relation.thevenin.load.step.Vth.1' }],
    },
  ],
};
