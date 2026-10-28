import { describe, expect, it } from 'vitest';

import { type Quantity, quantity } from '../../quantity/quantity.js';
import {
  AMPERE,
  FARAD,
  HERTZ,
  OHM,
  PERCENT,
  SECOND,
  type Unit,
  VOLT,
  WATT,
} from '../../quantity/units.js';
import { expectClose } from '../../test-support/close.js';
import { solve } from '../solver.js';
import type { Relation } from '../types.js';
import { dividerUnloaded } from './divider.js';
import { ohmsLaw } from './ohm.js';
import { frequencyPeriod } from './period.js';
import { deltaToStar, starToDelta } from './star-delta.js';
import { theveninDivider, theveninLoad, theveninMillman } from './thevenin.js';
import {
  TIMER555_THRESHOLD,
  TIMER555_TRIGGER,
  timer555Astable,
  timer555Monostable,
} from './timer555.js';
import { capacitorStep } from './transient.js';
import { zenerShuntRegulator } from './zener.js';

/**
 * Phase 7a's fixed networks and bench classics against hand-worked values.
 */

type Given = Readonly<Record<string, readonly [number, Unit]>>;

function solved(relations: readonly Relation[], given: Given) {
  return solve({
    relations,
    given: Object.entries(given).map(([id, [value, unit]]) => ({
      id,
      value: quantity(value, unit),
    })),
  });
}

function value(outcome: ReturnType<typeof solved>, id: string): Quantity {
  const result = outcome.values.get(id);
  expect(result, `"${id}" was not solved`).toBeDefined();
  return result as Quantity;
}

const DIVIDER_TOPOLOGY = [dividerUnloaded, theveninDivider, theveninLoad, ohmsLaw];
const MILLMAN_TOPOLOGY = [theveninMillman, theveninLoad, ohmsLaw];

describe('Thévenin — divider with a series resistor', () => {
  /*
   * 12 V across two 10 kΩ legs, 1 kΩ to the terminals: V_th is the 6 V tap and R_th is
   * 10k ∥ 10k + 1k = 6 kΩ. Norton: 6 V / 6 kΩ = 1 mA.
   */
  const NETWORK = {
    Vin: [12, VOLT],
    R1: [10e3, OHM],
    R2: [10e3, OHM],
    R3: [1e3, OHM],
  } as const;

  it('reduces to its equivalent and its Norton form', () => {
    const outcome = solved(DIVIDER_TOPOLOGY, NETWORK);

    expectClose(value(outcome, 'Vth').value, 6, 1e-12);
    expectClose(value(outcome, 'Rth').value, 6e3, 1e-12);
    expectClose(value(outcome, 'IN').value, 1e-3, 1e-12);
  });

  it('takes V_th from the unloaded divider rather than restating it', () => {
    const outcome = solved(DIVIDER_TOPOLOGY, NETWORK);
    const relations = outcome.derivations.map((one) => `${one.relationId}:${one.solves}`);

    expect(relations).toContain('divider.unloaded:Vout');
    expect(relations).toContain('thevenin.divider:Vth');
  });

  // A matched load of 6 kΩ: 0.5 mA, 3 V across it, 1.5 mW — exactly V_th²/(4·R_th).
  it('delivers its maximum power to a matched load', () => {
    const outcome = solved(DIVIDER_TOPOLOGY, { ...NETWORK, R: [6e3, OHM] });

    expectClose(value(outcome, 'I').value, 0.5e-3, 1e-12);
    expectClose(value(outcome, 'V').value, 3, 1e-12);
    expectClose(value(outcome, 'P').value, 1.5e-3, 1e-12);
    expectClose(value(outcome, 'Pmax').value, 1.5e-3, 1e-12);
  });

  it('takes the load’s voltage and power from Ohm’s law, not from a second copy of it', () => {
    const outcome = solved(DIVIDER_TOPOLOGY, { ...NETWORK, R: [6e3, OHM] });
    const fromOhm = outcome.derivations.filter((one) => one.relationId === 'ohm.law');
    expect(fromOhm.map((one) => one.solves).sort()).toEqual(['P', 'V']);
  });

  it.each([2e3, 20e3])('delivers less than the maximum to a %d Ω load', (load) => {
    const outcome = solved(DIVIDER_TOPOLOGY, { ...NETWORK, R: [load, OHM] });
    expect(value(outcome, 'P').value).toBeLessThan(value(outcome, 'Pmax').value);
  });
});

describe('Thévenin — two sources into a shared resistor', () => {
  /*
   * 12 V behind 1 kΩ and 6 V behind 2 kΩ, into 2 kΩ. Shorted, the three are in parallel:
   * 1/(1/1k + 1/2k + 1/2k) = 500 Ω. Nodal: 2(V − 12) + (V − 6) + V = 0, so V = 7.5 V.
   */
  it('finds the node voltage by Millman’s theorem', () => {
    const outcome = solved(MILLMAN_TOPOLOGY, {
      V1: [12, VOLT],
      R1: [1e3, OHM],
      V2: [6, VOLT],
      R2: [2e3, OHM],
      R3: [2e3, OHM],
    });

    expectClose(value(outcome, 'Rth').value, 500, 1e-12);
    expectClose(value(outcome, 'Vth').value, 7.5, 1e-12);
  });

  it('handles a source below ground', () => {
    // 12 V and −12 V behind equal resistors cancel at the node.
    const outcome = solved(MILLMAN_TOPOLOGY, {
      V1: [12, VOLT],
      R1: [1e3, OHM],
      V2: [-12, VOLT],
      R2: [1e3, OHM],
      R3: [1e3, OHM],
    });
    expectClose(value(outcome, 'Vth').value, 0, 1e-12);
  });
});

describe('Thévenin from measurements', () => {
  // 9 V open circuit and 3 mA short circuit: 3 kΩ inside.
  it('finds R_th from the open-circuit voltage and the short-circuit current', () => {
    const outcome = solved([theveninLoad], { Vth: [9, VOLT], IN: [3e-3, AMPERE] });
    expectClose(value(outcome, 'Rth').value, 3e3, 1e-12);
  });

  it('turns a Norton source back into a Thévenin one', () => {
    const outcome = solved([theveninLoad], { IN: [3e-3, AMPERE], Rth: [3e3, OHM] });
    expectClose(value(outcome, 'Vth').value, 9, 1e-12);
  });
});

describe('star–delta', () => {
  it('turns three equal star resistors into a delta of three times the value', () => {
    const outcome = solved([starToDelta], {
      Ra: [10, OHM],
      Rb: [10, OHM],
      Rc: [10, OHM],
    });
    for (const id of ['Rab', 'Rbc', 'Rca']) expectClose(value(outcome, id).value, 30, 1e-12);
  });

  /*
   * 10, 20, 30 Ω star: the products sum to 200 + 600 + 300 = 1100, so R_ab = 1100/30,
   * R_bc = 1100/10 and R_ca = 1100/20 — each over the star resistor opposite.
   */
  it('divides by the opposite star resistor', () => {
    const outcome = solved([starToDelta], {
      Ra: [10, OHM],
      Rb: [20, OHM],
      Rc: [30, OHM],
    });
    expectClose(value(outcome, 'Rab').value, 1100 / 30, 1e-12);
    expectClose(value(outcome, 'Rbc').value, 110, 1e-12);
    expectClose(value(outcome, 'Rca').value, 55, 1e-12);
  });

  it('comes back to where it started', () => {
    const delta = solved([starToDelta], { Ra: [10, OHM], Rb: [20, OHM], Rc: [30, OHM] });
    const star = solved([deltaToStar], {
      Rab: [value(delta, 'Rab').value, OHM],
      Rbc: [value(delta, 'Rbc').value, OHM],
      Rca: [value(delta, 'Rca').value, OHM],
    });
    expectClose(value(star, 'Ra').value, 10, 1e-12);
    expectClose(value(star, 'Rb').value, 20, 1e-12);
    expectClose(value(star, 'Rc').value, 30, 1e-12);
  });

  it('agrees with itself when both sides are given', () => {
    const outcome = solve({
      relations: [starToDelta, deltaToStar],
      given: [
        { id: 'Ra', value: quantity(10, OHM) },
        { id: 'Rb', value: quantity(10, OHM) },
        { id: 'Rc', value: quantity(10, OHM) },
      ],
    });
    expect(outcome.conflicts).toEqual([]);
  });
});

describe('555 timer', () => {
  /*
   * R_A = 1 kΩ, R_B = 10 kΩ, C = 10 µF: t_H = ln2·11k·10µ = 76.25 ms and t_L = ln2·10k·10µ =
   * 69.31 ms, so T = 145.6 ms, f = 6.870 Hz and D = 11/21 = 52.4%. The datasheet's 1.44/((R_A +
   * 2R_B)C) gives 6.857 Hz, because 1.44 is 1/ln 2 rounded.
   */
  it('runs astable at the frequency and duty cycle its resistors set', () => {
    const outcome = solved([timer555Astable, frequencyPeriod], {
      RA: [1e3, OHM],
      RB: [10e3, OHM],
      C: [10e-6, FARAD],
    });

    expectClose(value(outcome, 'tH').value, Math.LN2 * 11e3 * 10e-6, 1e-12);
    expectClose(value(outcome, 'tL').value, Math.LN2 * 10e3 * 10e-6, 1e-12);
    expectClose(value(outcome, 'f').value, 1 / (Math.LN2 * 21e3 * 10e-6), 1e-12);
    expectClose(value(outcome, 'duty').value, (11 / 21) * 100, 1e-12);
    expect(value(outcome, 'duty').unit).toBe(PERCENT);
  });

  /*
   * Designing for 1 kHz at 60% with 10 nF: T = 1 ms, t_H = 0.6 ms, t_L = 0.4 ms, so
   * R_B = 0.4 ms/(ln2 · 10 nF) = 57.71 kΩ and R_A = 0.6 ms/(ln2 · 10 nF) − R_B = 28.85 kΩ.
   */
  it('works back from a frequency and a duty cycle to the two resistors', () => {
    const outcome = solved([timer555Astable, frequencyPeriod], {
      f: [1e3, HERTZ],
      duty: [60, PERCENT],
      C: [10e-9, FARAD],
    });

    expectClose(value(outcome, 'RB').value, 0.4e-3 / (Math.LN2 * 10e-9), 1e-12);
    expectClose(value(outcome, 'RA').value, 0.2e-3 / (Math.LN2 * 10e-9), 1e-9);
  });

  it('needs a negative R_A for a duty cycle under 50%, which is the circuit telling you no', () => {
    const outcome = solved([timer555Astable, frequencyPeriod], {
      f: [1e3, HERTZ],
      duty: [40, PERCENT],
      C: [10e-9, FARAD],
    });
    expect(value(outcome, 'RA').value).toBeLessThan(0);
  });

  /*
   * The logarithms are the step response between the comparator levels, not two constants
   * that happen to work: charging from ⅓ toward the supply crosses ⅔ after ln 2 time
   * constants, discharging from ⅔ toward nothing crosses ⅓ after ln 2, and charging from empty
   * crosses ⅔ after ln 3.
   */
  it.each([
    { from: TIMER555_TRIGGER.value, to: 1, cross: TIMER555_THRESHOLD.value, logarithm: Math.LN2 },
    { from: TIMER555_THRESHOLD.value, to: 0, cross: TIMER555_TRIGGER.value, logarithm: Math.LN2 },
    { from: 0, to: 1, cross: TIMER555_THRESHOLD.value, logarithm: Math.log(3) },
  ])(
    'crosses $cross of the supply after ln $logarithm time constants',
    ({ from, to, cross, logarithm }) => {
      const outcome = solved([capacitorStep], {
        V0: [from, VOLT],
        Vinf: [to, VOLT],
        Vt: [cross, VOLT],
        tau: [1, SECOND],
      });
      expectClose(value(outcome, 't').value, logarithm, 1e-12);
    },
  );

  // 100 kΩ and 10 µF: ln 3 · 1 s = 1.0986 s, where the datasheet's 1.1 gives 1.1 s.
  it('times a monostable pulse with ln 3, not 1.1', () => {
    const outcome = solved([timer555Monostable], { RA: [100e3, OHM], C: [10e-6, FARAD] });
    expectClose(value(outcome, 'tw').value, Math.log(3), 1e-12);
    expect(outcome.derivations[0]?.symbolicLatex).toBe('t_w = \\ln 3 \\cdot R_A \\cdot C');
  });

  it.each([
    { given: { tw: [Math.log(3), SECOND], C: [10e-6, FARAD] }, find: 'RA', expected: 100e3 },
    { given: { tw: [Math.log(3), SECOND], RA: [100e3, OHM] }, find: 'C', expected: 10e-6 },
  ] as const)('sizes the monostable’s $find for a pulse', ({ given, find, expected }) => {
    expectClose(value(solved([timer555Monostable], given), find).value, expected, 1e-12);
  });
});

describe('zener shunt regulator', () => {
  /*
   * 9–12 V in, 5.1 V zener, 5 mA minimum zener current, 0–20 mA load:
   *   R_s = (9 − 5.1)/(20m + 5m) = 156 Ω
   *   I_Z(max) = (12 − 5.1)/156 − 0 = 44.2 mA,  P_Z = 5.1 · 44.2 mA = 226 mW
   *   P_Rs = 6.9²/156 = 305 mW
   */
  const DESIGN = {
    VinMin: [9, VOLT],
    VinMax: [12, VOLT],
    Vz: [5.1, VOLT],
    IzMin: [5e-3, AMPERE],
    ILmax: [20e-3, AMPERE],
    ILmin: [0, AMPERE],
  } as const;

  it('sizes the series resistor for the worst case and the zener for the other one', () => {
    const outcome = solved([zenerShuntRegulator], DESIGN);

    expectClose(value(outcome, 'Rs').value, 156, 1e-12);
    expectClose(value(outcome, 'IzMax').value, 6.9 / 156, 1e-12);
    expectClose(value(outcome, 'Pz').value, (5.1 * 6.9) / 156, 1e-12);
    expectClose(value(outcome, 'Ps').value, (6.9 * 6.9) / 156, 1e-12);
    expect(value(outcome, 'Ps').unit).toBe(WATT);
  });

  // With the standard 150 Ω below it: (9 − 5.1)/150 − 5 mA = 21 mA of load it can carry.
  it('says what load a standard resistor actually supports', () => {
    const outcome = solved([zenerShuntRegulator], {
      VinMin: DESIGN.VinMin,
      VinMax: DESIGN.VinMax,
      Vz: DESIGN.Vz,
      IzMin: DESIGN.IzMin,
      ILmin: DESIGN.ILmin,
      Rs: [150, OHM],
    });
    expectClose(value(outcome, 'ILmax').value, 3.9 / 150 - 5e-3, 1e-12);
    expectClose(value(outcome, 'IzMax').value, 6.9 / 150, 1e-12);
  });
});
