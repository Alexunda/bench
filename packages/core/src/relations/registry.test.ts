import { describe, expect, it } from 'vitest';

import { dimensionsEqual } from '../quantity/dimension.js';
import { makeRenderer } from './latex.js';
import { ALL_RELATIONS, relationById, relationsByCategory, relationsByCourse } from './registry.js';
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

  it.each(ALL_RELATIONS)('$id has a canonical solution that actually exists', (relation) => {
    const solvable = relation.solutions.map((solution) => solution.solves);
    expect(solvable).toContain(relation.canonicalSolution);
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
    expect(circuits.length).toBe(ALL_RELATIONS.length);
    expect(relationsByCourse('02138')).toEqual([]);
  });

  it('filters by category', () => {
    expect(relationsByCategory('network').map((relation) => relation.id)).toEqual([
      'network.series',
      'network.parallel',
    ]);
  });
});
