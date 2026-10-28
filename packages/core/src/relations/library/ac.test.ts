import { describe, expect, it } from 'vitest';

import { type Quantity, quantity, toBaseValue } from '../../quantity/quantity.js';
import {
  AMPERE,
  DEGREE,
  FARAD,
  HENRY,
  HERTZ,
  OHM,
  RATIO,
  SECOND,
  type Unit,
  VOLT,
} from '../../quantity/units.js';
import { relax } from '../../sim/first-order.js';
import { expectClose } from '../../test-support/close.js';
import { solve } from '../solver.js';
import type { Relation } from '../types.js';
import { highPassFilter, lowPassFilter } from './filter.js';
import { frequencyPeriod } from './period.js';
import { capacitiveReactance, inductiveReactance } from './reactance.js';
import {
  capacitorStep,
  cornerFrequency,
  inductorStep,
  rcTimeConstant,
  rlTimeConstant,
} from './transient.js';
import { sineWave, squareWave, triangularWave, waveformPeakToPeak } from './waveform.js';

/**
 * Phase 7a's AC relations against textbook values. Every expected number here is worked by hand
 * in the comment beside it, so a wrong relation fails against arithmetic rather than against a
 * second copy of itself.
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

describe('reactance', () => {
  // 100 nF at 1 kHz: 1/(2π · 1000 · 1e-7) = 1591.55 Ω. 10 mH at 1 kHz: 2π · 1000 · 0.01 = 62.83 Ω.
  it('gives a capacitor’s and an inductor’s reactance at a frequency', () => {
    const outcome = solved([capacitiveReactance, inductiveReactance], {
      f: [1e3, HERTZ],
      C: [100e-9, FARAD],
      Lind: [10e-3, HENRY],
    });

    expectClose(value(outcome, 'XC').value, 1591.549430918953, 1e-12);
    expectClose(value(outcome, 'XL').value, 62.83185307179586, 1e-12);
    expect(value(outcome, 'XC').unit).toBe(OHM);
  });

  it.each([
    {
      relation: capacitiveReactance,
      given: { f: [1e3, HERTZ], XC: [1591.549430918953, OHM] },
      find: 'C',
      expected: 100e-9,
    },
    {
      relation: capacitiveReactance,
      given: { C: [100e-9, FARAD], XC: [1591.549430918953, OHM] },
      find: 'f',
      expected: 1e3,
    },
    {
      relation: inductiveReactance,
      given: { f: [1e3, HERTZ], XL: [62.83185307179586, OHM] },
      find: 'Lind',
      expected: 10e-3,
    },
    {
      relation: inductiveReactance,
      given: { Lind: [10e-3, HENRY], XL: [62.83185307179586, OHM] },
      find: 'f',
      expected: 1e3,
    },
  ] as const)('works back to $find', ({ relation, given, find, expected }) => {
    expectClose(value(solved([relation], given), find).value, expected, 1e-12);
  });

  it('writes 2πf rather than ω, so the frequency shown is the frequency typed', () => {
    const outcome = solved([capacitiveReactance], { f: [1e3, HERTZ], C: [100e-9, FARAD] });
    expect(outcome.derivations[0]?.symbolicLatex).toBe('X_C = \\frac{1}{2\\pi \\cdot f \\cdot C}');
  });
});

describe('time constants and the corner', () => {
  // 10 kΩ and 1 µF: τ = 10 ms, so f_c = 1/(2π · 0.01) = 15.915 Hz.
  it('takes an RC corner through its time constant', () => {
    const outcome = solved([rcTimeConstant, cornerFrequency], {
      R: [10e3, OHM],
      C: [1e-6, FARAD],
    });

    expectClose(value(outcome, 'tau').value, 0.01, 1e-12);
    expectClose(value(outcome, 'fc').value, 15.915494309189533, 1e-12);
    expect(outcome.derivations.map((one) => one.solutionKey)).toEqual(['tau(C,R)', 'fc(tau)']);
  });

  // 10 mH over 100 Ω: τ = 100 µs, f_c = R/(2πL) = 1591.5 Hz — the same corner line, no second formula.
  it('takes an RL corner through the same corner relation', () => {
    const outcome = solved([rlTimeConstant, cornerFrequency], {
      Lind: [10e-3, HENRY],
      R: [100, OHM],
    });

    expectClose(value(outcome, 'tau').value, 100e-6, 1e-12);
    expectClose(value(outcome, 'fc').value, 100 / (2 * Math.PI * 10e-3), 1e-12);
  });

  it.each([
    {
      relations: [rcTimeConstant],
      given: { tau: [0.01, SECOND], C: [1e-6, FARAD] },
      find: 'R',
      expected: 10e3,
    },
    {
      relations: [rcTimeConstant],
      given: { tau: [0.01, SECOND], R: [10e3, OHM] },
      find: 'C',
      expected: 1e-6,
    },
    {
      relations: [rlTimeConstant],
      given: { tau: [100e-6, SECOND], R: [100, OHM] },
      find: 'Lind',
      expected: 10e-3,
    },
    {
      relations: [rlTimeConstant],
      given: { tau: [100e-6, SECOND], Lind: [10e-3, HENRY] },
      find: 'R',
      expected: 100,
    },
    {
      relations: [cornerFrequency],
      given: { fc: [15.915494309189533, HERTZ] },
      find: 'tau',
      expected: 0.01,
    },
  ] as const)('works back to $find', ({ relations, given, find, expected }) => {
    expectClose(value(solved(relations, given), find).value, expected, 1e-12);
  });
});

describe('the step response', () => {
  // Charging from 0 to 5 V: after one τ the capacitor is at 5·(1 − e⁻¹) = 3.1606 V — the 63.2%.
  it.each([
    { multiples: 1, expected: 5 * (1 - Math.exp(-1)), why: 'one τ: 63.2%' },
    { multiples: 3, expected: 5 * (1 - Math.exp(-3)), why: 'three τ: 95.0%' },
    {
      multiples: 5,
      expected: 5 * (1 - Math.exp(-5)),
      why: 'five τ: 99.3%, conventionally settled',
    },
  ])('charges to $expected V after $multiples τ ($why)', ({ multiples, expected }) => {
    const outcome = solved([capacitorStep], {
      V0: [0, VOLT],
      Vinf: [5, VOLT],
      tau: [1e-3, SECOND],
      t: [multiples * 1e-3, SECOND],
    });
    expectClose(value(outcome, 'Vt').value, expected, 1e-12);
  });

  // Discharging 5 V to nothing: after 2τ, 5·e⁻² = 0.6767 V. The same equation, the other way up.
  it('discharges with the same equation', () => {
    const outcome = solved([capacitorStep], {
      V0: [5, VOLT],
      Vinf: [0, VOLT],
      tau: [1e-3, SECOND],
      t: [2e-3, SECOND],
    });
    expectClose(value(outcome, 'Vt').value, 5 * Math.exp(-2), 1e-12);
  });

  it('finds how long it takes to reach a voltage, and the time constant from one point', () => {
    const at = 5 * (1 - Math.exp(-2));
    const time = solved([capacitorStep], {
      V0: [0, VOLT],
      Vinf: [5, VOLT],
      tau: [1e-3, SECOND],
      Vt: [at, VOLT],
    });
    expectClose(value(time, 't').value, 2e-3, 1e-9);

    const tau = solved([capacitorStep], {
      V0: [0, VOLT],
      Vinf: [5, VOLT],
      t: [2e-3, SECOND],
      Vt: [at, VOLT],
    });
    expectClose(value(tau, 'tau').value, 1e-3, 1e-9);
  });

  it('is an inductor’s current the same way, from the same formula', () => {
    // 100 mA final through a winding with τ = 100 µs, after 100 µs: 0.1·(1 − e⁻¹) = 63.2 mA.
    const outcome = solved([inductorStep], {
      I0: [0, AMPERE],
      Iinf: [0.1, AMPERE],
      tau: [100e-6, SECOND],
      t: [100e-6, SECOND],
    });
    expectClose(value(outcome, 'It').value, 0.1 * (1 - Math.exp(-1)), 1e-12);
    expect(outcome.derivations[0]?.symbolicLatex).toBe(
      'i_L(t) = I_{\\infty} + \\left(I_0 - I_{\\infty}\\right) \\cdot e^{-t / \\tau}',
    );
  });

  it('never reaches its final value, so there is no finite time to get there', () => {
    const outcome = solved([capacitorStep], {
      V0: [0, VOLT],
      Vinf: [5, VOLT],
      tau: [1e-3, SECOND],
      Vt: [5, VOLT],
    });
    // ln of a ratio with a zero denominator: not a time, which the non-physical rule reports.
    expect(Number.isFinite(toBaseValue(value(outcome, 't')))).toBe(false);
  });

  it('has no time at all for a voltage beyond where it is heading', () => {
    const outcome = solved([capacitorStep], {
      V0: [0, VOLT],
      Vinf: [5, VOLT],
      tau: [1e-3, SECOND],
      Vt: [6, VOLT],
    });
    expect(value(outcome, 't').value).toBeNaN();
  });

  /*
   * The one formula that exists twice, on purpose: `relax` is the kernel's hot-path copy of
   * this exact curve (ADR 0019, ADR 0021). If either changes, this fails.
   */
  it.each([
    { from: 0, to: 5, tau: 1e-3, t: 0.7e-3 },
    { from: 3.3, to: 0, tau: 7e-9, t: 2e-9 },
    { from: -2, to: 12, tau: 0.5, t: 1.3 },
  ])('agrees with the kernel’s relax() from $from toward $to', ({ from, to, tau, t }) => {
    const outcome = solved([capacitorStep], {
      V0: [from, VOLT],
      Vinf: [to, VOLT],
      tau: [tau, SECOND],
      t: [t, SECOND],
    });
    expectClose(value(outcome, 'Vt').value, relax(from, to, tau, t), 1e-12);
  });
});

describe('first-order filters', () => {
  // At the corner both filters pass 1/√2 of the amplitude — the −3 dB point — 45° apart in phase.
  it.each([
    { relation: lowPassFilter, phase: -45 },
    { relation: highPassFilter, phase: 45 },
  ])('$relation.id passes 1/√2 at the corner, shifted $phase°', ({ relation, phase }) => {
    const outcome = solved([relation], { f: [1e3, HERTZ], fc: [1e3, HERTZ] });

    expectClose(value(outcome, 'gain').value, Math.SQRT1_2, 1e-12);
    expectClose(value(outcome, 'phase').value, phase, 1e-12);
    expect(value(outcome, 'phase').unit).toBe(DEGREE);
  });

  // A decade past the corner: |H| = 1/√101 = 0.0995 and φ = ±(90° − 5.71°) = ±84.29°.
  it('falls a decade per decade past the corner', () => {
    const low = solved([lowPassFilter], { f: [10e3, HERTZ], fc: [1e3, HERTZ] });
    const high = solved([highPassFilter], { f: [100, HERTZ], fc: [1e3, HERTZ] });

    expectClose(value(low, 'gain').value, 1 / Math.sqrt(101), 1e-12);
    expectClose(value(low, 'phase').value, (-Math.atan(10) * 180) / Math.PI, 1e-12);
    expectClose(value(high, 'gain').value, 1 / Math.sqrt(101), 1e-12);
    expectClose(value(high, 'phase').value, (Math.atan(10) * 180) / Math.PI, 1e-12);
  });

  it.each([
    { relation: lowPassFilter, gain: 0.5, expected: 1e3 * Math.sqrt(3) },
    { relation: highPassFilter, gain: 0.5, expected: 1e3 / Math.sqrt(3) },
  ])('$relation.id finds where the gain is one half', ({ relation, gain, expected }) => {
    const outcome = solved([relation], { fc: [1e3, HERTZ], gain: [gain, RATIO] });
    expectClose(value(outcome, 'f').value, expected, 1e-12);
  });

  it('has no frequency at which a passive filter gains', () => {
    const outcome = solved([lowPassFilter], { fc: [1e3, HERTZ], gain: [1.2, RATIO] });
    expect(value(outcome, 'f').value).toBeNaN();
  });

  it('chains from R and C to the gain, through the time constant and the corner', () => {
    const outcome = solved([rcTimeConstant, cornerFrequency, lowPassFilter], {
      R: [10e3, OHM],
      C: [1e-6, FARAD],
      f: [1e3, HERTZ],
    });
    // f/f_c = 2π·10 = 62.83, so |H| = 1/√(1 + 62.83²) = 0.01591.
    expectClose(value(outcome, 'gain').value, 1 / Math.sqrt(1 + (20 * Math.PI) ** 2), 1e-12);
  });
});

describe('waveforms', () => {
  // A 10 V peak: sine 7.071 V rms and 6.366 V average; square 10 and 10; triangle 5.774 and 5.
  it.each([
    { relation: sineWave, rms: 10 / Math.SQRT2, average: 20 / Math.PI },
    { relation: squareWave, rms: 10, average: 10 },
    { relation: triangularWave, rms: 10 / Math.sqrt(3), average: 5 },
  ])('$relation.id: rms and rectified average of a 10 V peak', ({ relation, rms, average }) => {
    const outcome = solved([waveformPeakToPeak, relation], { Vp: [10, VOLT] });

    expectClose(value(outcome, 'Vpp').value, 20, 1e-12);
    expectClose(value(outcome, 'Vrms').value, rms, 1e-12);
    expectClose(value(outcome, 'Vavg').value, average, 1e-12);
  });

  it('turns 230 V mains back into its 325 V peak', () => {
    const outcome = solved([waveformPeakToPeak, sineWave], { Vrms: [230, VOLT] });
    expectClose(value(outcome, 'Vp').value, 230 * Math.SQRT2, 1e-12);
    expectClose(value(outcome, 'Vpp').value, 460 * Math.SQRT2, 1e-12);
  });

  it.each([sineWave, squareWave, triangularWave])(
    '$id works back to the peak from the average as well',
    (relation) => {
      const forward = solved([relation], { Vp: [10, VOLT] });
      const back = solved([relation], { Vavg: [value(forward, 'Vavg').value, VOLT] });
      expectClose(value(back, 'Vp').value, 10, 1e-12);
    },
  );
});

describe('frequency and period', () => {
  it('turns 1 kHz into 1 ms and back', () => {
    expectClose(value(solved([frequencyPeriod], { f: [1e3, HERTZ] }), 'T').value, 1e-3, 1e-12);
    expectClose(value(solved([frequencyPeriod], { T: [1e-3, SECOND] }), 'f').value, 1e3, 1e-12);
  });
});
