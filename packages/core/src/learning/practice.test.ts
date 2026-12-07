import { describe, expect, it } from 'vitest';

import { seriesDecade } from '../eseries/series.js';
import { convert, multiply } from '../quantity/arithmetic.js';
import { type Quantity, quantity, toBaseValue } from '../quantity/quantity.js';
import { DEGREE_CELSIUS, OHM, RATIO, VOLT } from '../quantity/units.js';
import { defineVariable } from '../relations/library/variables.js';
import { ALL_RELATIONS, relationById } from '../relations/registry.js';
import { solve } from '../relations/solver.js';
import type { GivenValue, Relation, VariableDomain, VariableSpec } from '../relations/types.js';
import { expectClose } from '../test-support/close.js';
import {
  answerTolerance,
  checkAnswer,
  generateProblem,
  type PracticeGiven,
  practiceDomain,
  practiceRelations,
} from './practice.js';

/**
 * The generator's whole job is producing problems that could exist and can be answered from
 * what they show. These tests are mostly about those two claims, over many seeds, because a
 * bad draw is a rare event by construction and a single golden would never see one.
 */

const SEEDS = Array.from({ length: 400 }, (_, index) => index + 1);

/** A given holds one value or a list of them. Both are read the same way. */
const isList = (value: Quantity | readonly Quantity[]): value is readonly Quantity[] =>
  Array.isArray(value);

function valuesOf(given: PracticeGiven): readonly Quantity[] {
  return isList(given.value) ? given.value : [given.value];
}

function specsOf(relation: Relation): Map<string, VariableSpec> {
  const specs = new Map<string, VariableSpec>();
  for (const one of [relation, ...(relation.practice.alongside ?? [])]) {
    for (const spec of one.variables) if (!specs.has(spec.id)) specs.set(spec.id, spec);
  }
  return specs;
}

/** A value in the middle of a domain. Enough for the structural checks below, which are
 *  about which variables follow from which, not about realism. */
function midValue(spec: VariableSpec, domain: VariableDomain): Quantity {
  if (domain.realistic?.kind === 'choices') {
    return convert(domain.realistic.values[0] as Quantity, spec.unit);
  }
  const low = convert(domain.min as Quantity, spec.unit).value;
  const high = convert(domain.max as Quantity, spec.unit).value;
  const middle = domain.sampleScale === 'log' && low > 0 ? Math.sqrt(low * high) : (low + high) / 2;
  return quantity(middle, spec.unit);
}

function sampleGivens(relation: Relation): GivenValue[] {
  const specs = specsOf(relation);
  return relation.practice.sample.map((id) => {
    const spec = specs.get(id) as VariableSpec;
    const value = midValue(spec, practiceDomain(relation, spec));
    return spec.arity === 'list' ? { id, value: [value, value] } : { id, value };
  });
}

describe('sample sets', () => {
  it.each(ALL_RELATIONS)('$id can be solved from what it samples', (relation) => {
    const relations = [relation, ...(relation.practice.alongside ?? [])];
    const outcome = solve({ relations, given: sampleGivens(relation) });

    for (const spec of relation.variables) {
      if (spec.arity === 'list' || !practiceDomain(relation, spec).askable) continue;
      expect(
        outcome.values.has(spec.id),
        `${relation.id} cannot reach "${spec.id}" from its sample set`,
      ).toBe(true);
    }
  });

  it.each(ALL_RELATIONS)('$id samples nothing it could have derived instead', (relation) => {
    const relations = [relation, ...(relation.practice.alongside ?? [])];
    const given = sampleGivens(relation);

    for (const omitted of given) {
      const outcome = solve({ relations, given: given.filter((one) => one !== omitted) });
      // If the rest of the sample set already determines this one, drawing it independently
      // would contradict the relation — an over-determined problem with two right answers.
      expect(
        outcome.values.has(omitted.id) || outcome.lists.has(omitted.id),
        `${relation.id} samples "${omitted.id}", which its other samples already fix`,
      ).toBe(false);
    }
  });
});

describe('generated problems', () => {
  it('is deterministic: one seed is one problem', () => {
    const first = generateProblem({ seed: 4711 });
    const second = generateProblem({ seed: 4711 });

    expect(second.relationId).toBe(first.relationId);
    expect(second.target.id).toBe(first.target.id);
    expect(second.given.map((one) => one.text)).toEqual(first.given.map((one) => one.text));
    expect(second.expected.value).toBe(first.expected.value);
  });

  it('draws different problems from different seeds', () => {
    const shapes = new Set(
      SEEDS.slice(0, 50).map((seed) => {
        const problem = generateProblem({ seed });
        return `${problem.relationId}:${problem.target.id}:${problem.expected.value}`;
      }),
    );
    expect(shapes.size).toBeGreaterThan(40);
  });

  it.each(SEEDS)('seed %i is answerable from exactly what it states', (seed) => {
    const problem = generateProblem({ seed });
    const relation = relationById(problem.relationId) as Relation;
    const relations = [relation, ...(relation.practice.alongside ?? [])];

    const outcome = solve({ relations, given: problem.given });
    const recomputed = outcome.values.get(problem.target.id);

    expect(recomputed, `seed ${seed} cannot be solved from its own givens`).toBeDefined();
    // The claim that matters: work the problem from the numbers it prints, and the answer is
    // marked correct. Nothing depends on a digit the student was not shown.
    expect(
      checkAnswer(problem, recomputed as Quantity).correct,
      `seed ${seed}: solving from the stated givens is marked wrong`,
    ).toBe(true);
    expect(problem.given.length).toBeGreaterThan(0);
    expect(Number.isFinite(problem.expected.value)).toBe(true);
  });

  it.each(SEEDS)('seed %i stays inside every domain it declares', (seed) => {
    const problem = generateProblem({ seed });
    const relation = relationById(problem.relationId) as Relation;
    const specs = specsOf(relation);

    const shown = [
      { id: problem.target.id, value: problem.expected },
      ...problem.given.flatMap((given) =>
        valuesOf(given).map((value) => ({ id: given.id, value })),
      ),
    ];

    for (const { id, value } of shown) {
      const spec = specs.get(id);
      if (!spec) continue;
      const domain = practiceDomain(relation, spec);
      const amount = toBaseValue(value);

      if (domain.min) expect(amount).toBeGreaterThanOrEqual(toBaseValue(domain.min) * (1 - 1e-6));
      if (domain.max) expect(amount).toBeLessThanOrEqual(toBaseValue(domain.max) * (1 + 1e-6));
    }
  });

  it('never asks for a supply below an LED’s forward voltage', () => {
    // The failure independent sampling would produce constantly: a negative series resistor.
    const led = relationById('led.seriesResistor') as Relation;
    for (const seed of SEEDS) {
      const problem = generateProblem({ seed, relations: [led] });
      const values = new Map<string, Quantity>();
      for (const one of problem.given) {
        if (!isList(one.value)) values.set(one.id, one.value);
      }
      const supply = values.get('Vs');
      const forward = values.get('Vf');
      if (supply && forward) expect(toBaseValue(supply)).toBeGreaterThan(toBaseValue(forward));
      if (problem.target.id === 'Rs') expect(problem.expected.value).toBeGreaterThan(0);
    }
  });

  it('asks about resistors somebody could buy', () => {
    const decade = seriesDecade('E12');
    const isStandard = (value: number) => {
      const normalised = value / 10 ** Math.floor(Math.log10(value));
      return decade.some((entry) => Math.abs(entry - normalised) < 1e-9);
    };

    const divider = relationById('divider.unloaded') as Relation;
    for (const seed of SEEDS.slice(0, 100)) {
      const problem = generateProblem({ seed, relations: [divider] });
      for (const given of problem.given) {
        if (given.id !== 'R1' && given.id !== 'R2') continue;
        const value = given.value as Quantity;
        expect(isStandard(value.value), `${value.value} Ω is not an E12 value`).toBe(true);
      }
    }
  });

  it('respects the depth asked for', () => {
    const loaded = relationById('divider.loaded') as Relation;

    for (const seed of SEEDS.slice(0, 40)) {
      expect(generateProblem({ seed, depth: 'single' }).depth).toBe(1);
      expect(generateProblem({ seed, relations: [loaded], depth: 'chain' }).depth).toBeGreaterThan(
        1,
      );
    }
  });

  it('shows its work, through every relation the answer passes', () => {
    const conductor = relationById('conductor.sizing') as Relation;
    const problem = generateProblem({ seed: 12, relations: [conductor], depth: 'chain' });

    expect(problem.derivations.length).toBeGreaterThan(1);
    expect(problem.relationIds).toContain('conductor.sizing');
    // The drop is Ohm's law, and the worked answer says so rather than hiding the step.
    expect(problem.relationIds).toContain('ohm.law');
  });

  it('has nothing to ask about a course with no relations', () => {
    expect(practiceRelations({ course: '02002' })).toEqual([]);
    expect(() => generateProblem({ seed: 1, course: '02002' })).toThrow(RangeError);
  });

  it('asks 02138 about its own relations and nothing else', () => {
    const digital = new Set(practiceRelations({ course: '02138' }).map((relation) => relation.id));
    expect(digital.size).toBe(5);
    for (const seed of SEEDS) {
      const problem = generateProblem({ seed, course: '02138' });
      for (const id of problem.relationIds) {
        // `f = 1/T` is 34600's, and a timing problem that asks for the fastest clock passes
        // through it — the one relation two courses share.
        if (id !== 'periodic.frequency') expect(digital.has(id), id).toBe(true);
      }
    }
  });
});

describe('checking an answer', () => {
  const problem = generateProblem({ seed: 99 });

  it('accepts the exact value', () => {
    expect(checkAnswer(problem, problem.expected).correct).toBe(true);
  });

  it.each([
    { off: 0.5, correct: true, why: 'rounded to three figures' },
    { off: 0.99, correct: true, why: 'just inside the tolerance' },
    { off: 1.5, correct: false, why: 'a slip, not a rounding' },
    { off: -5, correct: false, why: 'wrong in the other direction' },
  ])('is $correct for an answer $off% out ($why)', ({ off, correct }) => {
    const answer = quantity(problem.expected.value * (1 + off / 100), problem.expected.unit);
    expect(checkAnswer(problem, answer).correct).toBe(correct);
  });

  it('rejects the right number in the wrong dimension', () => {
    const answer = quantity(problem.expected.value, problem.expected.unit === OHM ? VOLT : OHM);
    const check = checkAnswer(problem, answer);

    expect(check.correct).toBe(false);
    expect(check.errorPercent).toBeNaN();
  });

  /*
   * The reason °C carries a fixed tolerance. A relative comparison happens in kelvin, where
   * 71 °C is within 1% of 75 °C — so a four-degree error would have been marked correct.
   */
  it('marks a junction temperature on its own scale, not on the kelvin one', () => {
    const junction = (relationById('thermal.resistorRise') as Relation).variables.find(
      (variable) => variable.id === 'Tj',
    ) as VariableSpec;
    const expected = quantity(75, DEGREE_CELSIUS);
    const tolerance = answerTolerance(junction, expected);

    expectClose(toBaseValue(tolerance), 0.5, 1e-12);

    const thermal: typeof problem = { ...problem, target: junction, expected, tolerance };
    expect(checkAnswer(thermal, quantity(74.8, DEGREE_CELSIUS)).correct).toBe(true);
    expect(checkAnswer(thermal, quantity(71, DEGREE_CELSIUS)).correct).toBe(false);
  });

  it('widens a fixed tolerance when a relative one is larger', () => {
    const rise = (relationById('thermal.resistorRise') as Relation).variables.find(
      (variable) => variable.id === 'deltaT',
    ) as VariableSpec;

    // 1% of 150 K is 1.5 K, which is more than the 0.5 K floor the variable declares.
    expectClose(toBaseValue(answerTolerance(rise, quantity(150, rise.unit))), 1.5, 1e-12);
    expectClose(toBaseValue(answerTolerance(rise, quantity(10, rise.unit))), 0.5, 1e-12);
  });
});

/**
 * Relations the registry does not have: a linear draw, which every current relation avoids
 * by sampling choices or a log scale, and the two ways generation can legitimately fail.
 */
describe('the paths the nine relations do not take', () => {
  const GAIN = defineVariable('gain', 'g', RATIO, {
    domain: { min: quantity(2, RATIO), max: quantity(8, RATIO), sampleScale: 'linear' },
  });
  const OUTPUT = defineVariable('out', 'o', VOLT, {
    domain: { min: quantity(1, VOLT), max: quantity(48, VOLT) },
  });
  const INPUT = defineVariable('in', 'i', VOLT, {
    domain: { min: quantity(1, VOLT), max: quantity(24, VOLT), sampleScale: 'linear' },
  });

  const amplifier: Relation = {
    id: 'test.amplifier',
    nameKey: 'x',
    noteKey: 'x',
    courses: ['34600'],
    category: 'dc',
    variables: [INPUT, GAIN, OUTPUT],
    practice: { sample: ['in', 'gain'] },
    solutions: [
      {
        solves: 'out',
        requires: ['in', 'gain'],
        statement: true,
        compute: ({ scalar }) => multiply(scalar('in'), scalar('gain')),
        latex: (w) => `${w('out')} = ${w('in')} \\cdot ${w('gain')}`,
        explanationKey: 'x',
      },
    ],
  };

  it('draws a linear variable and rounds it to something a meter would read', () => {
    const problem = generateProblem({ seed: 7, relations: [amplifier] });
    const drawn = problem.given.map((given) => (given.value as Quantity).value);

    expect(problem.target.id).toBe('out');
    for (const value of drawn) {
      expect(Number(value.toPrecision(2))).toBe(value);
    }
  });

  it('gives up rather than inventing a question nobody can be asked', () => {
    // Nothing here is askable, so no draw can ever produce a question.
    const unaskable: Relation = {
      ...amplifier,
      id: 'test.unaskable',
      variables: [INPUT, GAIN, { ...OUTPUT, domain: { ...OUTPUT.domain, askable: false } }],
    };

    expect(() => generateProblem({ seed: 1, relations: [unaskable] })).toThrow(/No problem/);
  });

  it('refuses to mark an offset-unit answer that declares no fixed tolerance', () => {
    const naive = defineVariable('Tnaive', 'T', DEGREE_CELSIUS, {
      domain: { min: quantity(0, DEGREE_CELSIUS), max: quantity(100, DEGREE_CELSIUS) },
    });

    expect(() => answerTolerance(naive, quantity(75, DEGREE_CELSIUS))).toThrow(/fixed tolerance/);
  });
});
