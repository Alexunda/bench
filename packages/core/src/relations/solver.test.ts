import { describe, expect, it } from 'vitest';

import { quantity } from '../quantity/quantity.js';
import { AMPERE, OHM, type Unit, VOLT, WATT } from '../quantity/units.js';
import { expectClose } from '../test-support/close.js';
import { ohmsLaw } from './library/ohm.js';
import { requireSolved, solve } from './solver.js';
import type { VariableId } from './types.js';

/**
 * The golden set. 12 V across 24 Ω draws 500 mA and dissipates 6 W — every one of these is
 * exact, so each of the twelve rearrangements can be checked by hand:
 *   12 / 0.5 = 24    12 × 0.5 = 6     0.5² × 24 = 6    12² / 24 = 6
 *   √(6 × 24) = 12   √(6 / 24) = 0.5  6 / 0.5² = 24    6 / 0.5 = 12
 */
const GOLDEN: Record<VariableId, { value: number; unit: Unit }> = {
  V: { value: 12, unit: VOLT },
  I: { value: 0.5, unit: AMPERE },
  R: { value: 24, unit: OHM },
  P: { value: 6, unit: WATT },
};

const PAIRS: readonly (readonly [VariableId, VariableId])[] = [
  ['V', 'I'],
  ['V', 'R'],
  ['V', 'P'],
  ['I', 'R'],
  ['I', 'P'],
  ['R', 'P'],
];

function given(...ids: readonly VariableId[]) {
  return ids.map((id) => ({ id, value: quantity(GOLDEN[id]!.value, GOLDEN[id]!.unit) }));
}

describe('the V/I/R/P power set', () => {
  it.each(PAIRS)('given %s and %s, derives the other two', (first, second) => {
    const outcome = solve({ relations: [ohmsLaw], given: given(first, second) });

    for (const id of ['V', 'I', 'R', 'P'] as const) {
      const solved = outcome.values.get(id);
      expect(solved, `${id} should be known`).toBeDefined();
      expectClose(solved!.value, GOLDEN[id]!.value, 1e-12);
      expect(solved!.unit.symbol).toBe(GOLDEN[id]!.unit.symbol);
    }

    expect(outcome.unsolved).toEqual([]);
    expect(outcome.conflicts).toEqual([]);
  });

  it.each(PAIRS)(
    'derives both unknowns directly from %s and %s, never via a chain',
    (first, second) => {
      const outcome = solve({ relations: [ohmsLaw], given: given(first, second) });

      expect(outcome.derivations).toHaveLength(2);
      for (const derivation of outcome.derivations) {
        // Every input to every derivation is one the user actually supplied.
        expect(derivation.inputs.map((input) => input.origin)).toEqual(['given', 'given']);
        expect(new Set(derivation.inputs.map((input) => input.id))).toEqual(
          new Set([first, second]),
        );
      }
    },
  );

  it('is deterministic: the same input yields the same derivations in the same order', () => {
    const run = () =>
      solve({ relations: [ohmsLaw], given: given('V', 'I') }).derivations.map(
        (d) => `${d.solves}:${d.symbolicLatex}`,
      );

    expect(run()).toEqual(run());
    expect(run()).toEqual(['R:R = \\frac{V}{I}', 'P:P = V \\cdot I']);
  });
});

describe('derivation content', () => {
  it('renders the symbolic and substituted forms from one declaration', () => {
    const outcome = solve({ relations: [ohmsLaw], given: given('V', 'I') });
    const resistance = outcome.derivations.find((d) => d.solves === 'R');

    expect(resistance).toMatchObject({
      relationId: 'ohm.law',
      solves: 'R',
      symbolicLatex: 'R = \\frac{V}{I}',
      substitutedLatex: 'R = \\frac{12.0\\,\\mathrm{V}}{500\\,\\mathrm{mA}}',
      resultLatex: '24.0\\,\\Omega',
      explanationKey: 'relation.ohm.explain.R.fromVI',
    });
  });

  it('keeps the solved variable symbolic in the substituted form', () => {
    const outcome = solve({ relations: [ohmsLaw], given: given('I', 'R') });
    const voltage = outcome.derivations.find((d) => d.solves === 'V');

    expect(voltage!.substitutedLatex).toBe('V = 500\\,\\mathrm{mA} \\cdot 24.0\\,\\Omega');
  });

  it('parenthesises a squared term so the exponent does not bind to the unit alone', () => {
    const outcome = solve({ relations: [ohmsLaw], given: given('I', 'R') });
    const powerDerivation = outcome.derivations.find((d) => d.solves === 'P');

    expect(powerDerivation!.substitutedLatex).toBe(
      'P = \\left(500\\,\\mathrm{mA}\\right)^{2} \\cdot 24.0\\,\\Omega',
    );
  });

  it('supplies pre-formatted explanation parameters, so the UI formats nothing', () => {
    const outcome = solve({ relations: [ohmsLaw], given: given('V', 'I') });
    const resistance = outcome.derivations.find((d) => d.solves === 'R');

    expect(resistance!.explanationParams).toEqual({ V: '12.0 V', I: '500 mA', result: '24.0 Ω' });
  });

  it('takes the square root route when only P and R are given', () => {
    const outcome = solve({ relations: [ohmsLaw], given: given('P', 'R') });
    const voltage = outcome.derivations.find((d) => d.solves === 'V');

    expect(voltage!.symbolicLatex).toBe('V = \\sqrt{P \\cdot R}');
    expectClose(voltage!.result.value, 12, 1e-12);
  });
});

describe('partial and over-determined input', () => {
  it('reports what it could not reach rather than guessing', () => {
    const outcome = solve({ relations: [ohmsLaw], given: given('V') });

    expect(outcome.derivations).toEqual([]);
    expect([...outcome.unsolved].sort()).toEqual(['I', 'P', 'R']);
  });

  it('accepts a consistent third value without complaint', () => {
    const outcome = solve({ relations: [ohmsLaw], given: given('V', 'I', 'R') });
    expect(outcome.conflicts).toEqual([]);
  });

  it('flags a third value that contradicts the other two', () => {
    const outcome = solve({
      relations: [ohmsLaw],
      given: [
        { id: 'V', value: quantity(12, VOLT) },
        { id: 'I', value: quantity(0.5, AMPERE) },
        { id: 'R', value: quantity(100, OHM) },
      ],
    });

    // All three disagree with each other, and nothing identifies which entry is the wrong
    // one, so all three are flagged rather than one being silently blamed.
    expect(outcome.conflicts.map((conflict) => conflict.id).sort()).toEqual(['I', 'R', 'V']);

    const resistance = outcome.conflicts.find((conflict) => conflict.id === 'R');
    expect(resistance).toMatchObject({ relationId: 'ohm.law' });
    expectClose(resistance!.given.value, 100);
    expectClose(resistance!.derived.value, 24);
    expectClose(resistance!.errorPercent, -76, 1e-9);
  });

  it('tolerates a rounded entry rather than crying conflict over the last digit', () => {
    // 5 V and 23 mA give 217.39 Ω; someone typing the rounded 217 Ω is not contradicting it.
    const outcome = solve({
      relations: [ohmsLaw],
      given: [
        { id: 'V', value: quantity(5, VOLT) },
        { id: 'I', value: quantity(0.023, AMPERE) },
        { id: 'R', value: quantity(217, OHM) },
      ],
    });

    expect(outcome.conflicts).toEqual([]);
  });

  it('honours a tighter tolerance when a tool wants one', () => {
    const outcome = solve({
      relations: [ohmsLaw],
      given: [
        { id: 'V', value: quantity(5, VOLT) },
        { id: 'I', value: quantity(0.023, AMPERE) },
        { id: 'R', value: quantity(217, OHM) },
      ],
      conflictTolerancePercent: 0.1,
    });

    expect(outcome.conflicts.map((conflict) => conflict.id).sort()).toEqual(['I', 'R', 'V']);
  });
});

describe('requireSolved', () => {
  it('hands back a value the relations did produce', () => {
    const outcome = solve({
      relations: [ohmsLaw],
      given: [
        { id: 'V', value: quantity(12, VOLT) },
        { id: 'R', value: quantity(24, OHM) },
      ],
    });
    expectClose(requireSolved(outcome, 'I').value, 0.5);
  });

  it('throws rather than inventing a zero for a value they could not reach', () => {
    const outcome = solve({
      relations: [ohmsLaw],
      given: [{ id: 'V', value: quantity(12, VOLT) }],
    });
    expect(() => requireSolved(outcome, 'I')).toThrow(/left unsolved/);
  });

  it('says so when the variable is not in the relations at all', () => {
    const outcome = solve({ relations: [ohmsLaw], given: [] });
    expect(() => requireSolved(outcome, 'Vf')).toThrow(/not in these relations/);
  });
});
