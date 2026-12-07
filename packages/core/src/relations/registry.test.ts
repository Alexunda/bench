import { describe, expect, it } from 'vitest';

import { dimensionsEqual } from '../quantity/dimension.js';
import { isOffsetUnit } from '../quantity/units.js';
import { makeRenderer } from './latex.js';
import { ALL_RELATIONS, relationById, relationsByCategory, relationsByCourse } from './registry.js';
import {
  findSolution,
  isStatement,
  solutionKey,
  solutionSteps,
  statementsOf,
} from './solutions.js';
import type { VariableId, VariableSpec } from './types.js';

/**
 * Integrity checks over the whole registry.
 *
 * These are the tests that make "adding a relation is one file" safe: a malformed relation
 * fails here rather than at render time in Phase 3, or silently in the Phase 6 formula sheet.
 */

describe('registry integrity', () => {
  it('has unique relation ids', () => {
    const ids = ALL_RELATIONS.map((relation) => relation.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(ALL_RELATIONS)('$id declares every variable its solutions reference', (relation) => {
    const declared = new Set(relation.variables.map((variable) => variable.id));

    for (const solution of relation.solutions) {
      expect(declared, `${relation.id} solves undeclared "${solution.solves}"`).toContain(
        solution.solves,
      );
      for (const required of solution.requires) {
        expect(declared, `${relation.id} requires undeclared "${required}"`).toContain(required);
      }
    }
  });

  it.each(ALL_RELATIONS)('$id never requires the variable it solves', (relation) => {
    for (const solution of relation.solutions) {
      expect(solution.requires).not.toContain(solution.solves);
    }
  });

  it.each(ALL_RELATIONS)('$id never solves for a list variable', (relation) => {
    const lists = new Set(
      relation.variables
        .filter((variable) => variable.arity === 'list')
        .map((variable) => variable.id),
    );

    for (const solution of relation.solutions) {
      expect(lists, `${relation.id} tries to solve list "${solution.solves}"`).not.toContain(
        solution.solves,
      );
    }
  });

  it.each(ALL_RELATIONS)('$id states at least one defining equation', (relation) => {
    expect(statementsOf(relation).length).toBeGreaterThan(0);
  });

  it.each(ALL_RELATIONS)('$id gives every solution a distinct key', (relation) => {
    const keys = relation.solutions.map(solutionKey);
    expect(new Set(keys).size, `${relation.id} declares the same rearrangement twice`).toBe(
      keys.length,
    );
  });

  /*
   * The step-by-step toggle is only honest if every rearrangement can be expanded. A
   * statement needs no steps — it is where an expansion starts.
   */
  it.each(ALL_RELATIONS)('$id expands every rearrangement into steps', (relation) => {
    for (const solution of relation.solutions) {
      if (isStatement(solution)) continue;
      expect(
        solution.steps?.length ?? 0,
        `${relation.id}: ${solutionKey(solution)} has no steps`,
      ).toBeGreaterThan(0);
    }
  });

  it.each(ALL_RELATIONS)('$id starts every expansion from a statement', (relation) => {
    for (const solution of relation.solutions) {
      const first = solution.steps?.[0];
      if (!first) continue;

      expect('use' in first, `${relation.id}: ${solutionKey(solution)} starts mid-air`).toBe(true);
      if (!('use' in first)) continue;

      const start = findSolution(relation, first.use);
      expect(start, `${relation.id}: no solution "${first.use}"`).toBeDefined();
      expect(start && isStatement(start), `${relation.id}: "${first.use}" is not a statement`).toBe(
        true,
      );
    }
  });

  it.each(ALL_RELATIONS)('$id resolves every step it reuses, and renders them', (relation) => {
    for (const solution of relation.solutions) {
      // Throws on an unresolved `use`; a step that rendered nothing would be a blank line.
      for (const step of solutionSteps(relation, solution)) {
        expect(step.latex.length).toBeGreaterThan(0);
        expect(step.latex, `${relation.id} left a placeholder in a step`).not.toContain(
          'undefined',
        );
      }
    }
  });

  it.each(ALL_RELATIONS)('$id gives every step a distinct explanation key', (relation) => {
    const keys = relation.solutions.flatMap((solution) =>
      (solution.steps ?? []).map((step) => step.explanationKey),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it.each(ALL_RELATIONS)(
    '$id samples variables that exist somewhere in the problem',
    (relation) => {
      const declared = new Set<VariableId>(relation.variables.map((variable) => variable.id));
      for (const companion of relation.practice.alongside ?? []) {
        for (const variable of companion.variables) declared.add(variable.id);
      }

      expect(relation.practice.sample.length).toBeGreaterThan(0);
      for (const id of relation.practice.sample) {
        expect(declared, `${relation.id} samples "${id}", which nothing declares`).toContain(id);
      }
      for (const id of Object.keys(relation.practice.domains ?? {})) {
        expect(declared, `${relation.id} narrows "${id}", which nothing declares`).toContain(id);
      }
    },
  );

  /*
   * Whether a sample set is complete and not over-determined is a question for the solver,
   * so `practice.test.ts` asks it there. What can be checked here is that every variable an
   * answer could be has a tolerance that means something: a relative comparison on °C happens
   * in kelvin, where 75 °C and 71 °C are within 1% of each other (ADR 0005).
   */
  it.each(ALL_RELATIONS)('$id gives every offset-unit variable a fixed tolerance', (relation) => {
    for (const variable of relation.variables) {
      if (!isOffsetUnit(variable.unit)) continue;
      expect(
        variable.domain.tolerance,
        `${relation.id}: "${variable.id}" is in ${variable.unit.symbol} with no fixed tolerance`,
      ).toBeDefined();
    }
  });

  it.each(ALL_RELATIONS)('$id is tagged with at least one course', (relation) => {
    expect(relation.courses.length).toBeGreaterThan(0);
  });

  it.each(ALL_RELATIONS)(
    '$id renders every solution in both modes without throwing',
    (relation) => {
      for (const solution of relation.solutions) {
        const symbolic = makeRenderer(relation, solution.solves, new Map(), new Map(), 'symbolic');
        const substituted = makeRenderer(
          relation,
          solution.solves,
          new Map(),
          new Map(),
          'substituted',
        );

        const symbolicLatex = solution.latex(symbolic);
        expect(symbolicLatex.length).toBeGreaterThan(0);
        expect(symbolicLatex, `${relation.id} left a placeholder in its LaTeX`).not.toContain(
          'undefined',
        );
        expect(solution.latex(substituted).length).toBeGreaterThan(0);
      }
    },
  );

  it.each(ALL_RELATIONS)('$id gives every solution a distinct explanation key', (relation) => {
    const keys = relation.solutions.map(
      (solution) => `${solution.solves}:${solution.explanationKey}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('uses each variable id with one consistent dimension across every relation', () => {
    const seen = new Map<VariableId, VariableSpec>();

    for (const relation of ALL_RELATIONS) {
      for (const variable of relation.variables) {
        const previous = seen.get(variable.id);
        if (!previous) {
          seen.set(variable.id, variable);
          continue;
        }
        expect(
          dimensionsEqual(previous.unit.dimension, variable.unit.dimension),
          `"${variable.id}" is ${previous.unit.symbol} in one relation and ${variable.unit.symbol} in another`,
        ).toBe(true);
      }
    }
  });

  it('shares P between Ohm’s law and the thermal model, so dissipation has one definition', () => {
    const withP = ALL_RELATIONS.filter((relation) =>
      relation.variables.some((variable) => variable.id === 'P'),
    ).map((relation) => relation.id);

    expect(withP).toContain('ohm.law');
    expect(withP).toContain('thermal.resistorRise');
  });
});

describe('registry lookups', () => {
  it('finds a relation by id', () => {
    expect(relationById('ohm.law')?.nameKey).toBe('relation.ohm.name');
    expect(relationById('does.not.exist')).toBeUndefined();
  });

  it('filters by course, which is what drives per-course filtering across the app', () => {
    const circuits = relationsByCourse('34600');
    const digital = relationsByCourse('02138');
    // Every relation belongs to exactly one of the two courses Bench serves so far.
    expect(circuits.length + digital.length).toBe(ALL_RELATIONS.length);
    expect(digital.map((relation) => relation.id)).toEqual([
      'logic.noiseMargin',
      'logic.fanOut',
      'timing.criticalPath',
      'timing.synchronous',
      'timing.ripple',
    ]);
    expect(circuits.some((relation) => relation.courses.includes('02138'))).toBe(false);
    expect(relationsByCourse('02002')).toEqual([]);
  });

  it('filters by category', () => {
    expect(relationsByCategory('network').map((relation) => relation.id)).toEqual([
      'network.series',
      'network.parallel',
      'network.starToDelta',
      'network.deltaToStar',
      'thevenin.divider',
      'thevenin.millman',
      'thevenin.load',
    ]);
  });
});
