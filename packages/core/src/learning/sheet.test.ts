import { describe, expect, it } from 'vitest';

import { quantity } from '../quantity/quantity.js';
import { AMPERE, VOLT } from '../quantity/units.js';
import { ALL_RELATIONS, relationById } from '../relations/registry.js';
import { isStatement } from '../relations/solutions.js';
import { solve } from '../relations/solver.js';
import { formulaSheet, sheetEntry } from './sheet.js';

/**
 * The formula sheet is generated, so these tests are mostly about it staying generated: no
 * entry may contain a formula that the relation registry does not already hold.
 */

describe('sheet entries', () => {
  it.each(ALL_RELATIONS)('$id prints at least one statement with a legend', (relation) => {
    const entry = sheetEntry(relation);

    expect(entry.statements.length).toBeGreaterThan(0);
    expect(entry.variables.length).toBeGreaterThan(0);

    for (const statement of entry.statements) {
      expect(statement.latex).not.toContain('undefined');
      expect(statement.steps).toEqual([]);
    }
    for (const rearrangement of entry.rearrangements) {
      expect(rearrangement.steps.length).toBeGreaterThan(0);
    }
  });

  it.each(ALL_RELATIONS)('$id legends every symbol its statements use', (relation) => {
    const entry = sheetEntry(relation);
    const legend = new Set(entry.variables.map((variable) => variable.id));

    for (const solution of relation.solutions) {
      if (!isStatement(solution)) continue;
      for (const id of [solution.solves, ...solution.requires]) {
        expect(legend, `${relation.id} prints "${id}" without saying what it is`).toContain(id);
      }
    }
  });

  it('prints the whole power set for Ohm’s law, not one canonical form', () => {
    const entry = sheetEntry(relationById('ohm.law')!);

    expect(entry.statements.map((statement) => statement.latex)).toEqual([
      'V = I \\cdot R',
      'P = V \\cdot I',
      'P = \\left(I\\right)^{2} \\cdot R',
      'P = \\frac{\\left(V\\right)^{2}}{R}',
    ]);
  });

  it('prints the parallel lower leg of a loaded divider — the line trap 5 is about', () => {
    const entry = sheetEntry(relationById('divider.loaded')!);

    expect(entry.statements.map((statement) => statement.solves)).toEqual([
      'R2eff',
      'VoutLoaded',
      'loadingError',
    ]);
  });

  it('leaves the datasheet-only variables out of the legend', () => {
    // Prating is declared so the derating rule can read it. It is in no equation.
    const entry = sheetEntry(relationById('ohm.law')!);
    expect(entry.variables.map((variable) => variable.id)).toEqual(['V', 'I', 'R', 'P']);
  });

  it('carries the unit of every symbol, rendered for maths', () => {
    const entry = sheetEntry(relationById('ohm.law')!);
    const current = entry.variables.find((variable) => variable.id === 'I');

    expect(current?.unitSymbol).toBe('A');
    expect(current?.unitLatex).toBe('\\mathrm{A}');
  });
});

describe('one definition, three consumers', () => {
  it('prints exactly the LaTeX a solve produces for the same rearrangement', () => {
    const outcome = solve({
      relations: [relationById('ohm.law')!],
      given: [
        { id: 'V', value: quantity(12, VOLT) },
        { id: 'I', value: quantity(0.5, AMPERE) },
      ],
    });

    const entry = sheetEntry(relationById('ohm.law')!);
    for (const derivation of outcome.derivations) {
      const printed = [...entry.statements, ...entry.rearrangements].find(
        (formula) => formula.key === derivation.solutionKey,
      );
      expect(printed, `the sheet does not print ${derivation.solutionKey}`).toBeDefined();
      expect(printed?.latex).toBe(derivation.symbolicLatex);
      expect(printed?.steps).toEqual(derivation.steps);
    }
  });
});

describe('the sheet as a whole', () => {
  it('groups by category and covers every relation', () => {
    const sheet = formulaSheet();
    const entries = sheet.sections.flatMap((section) => section.entries);

    expect(sheet.relationCount).toBe(ALL_RELATIONS.length);
    expect(entries.map((entry) => entry.relationId)).toEqual(
      ALL_RELATIONS.map((relation) => relation.id),
    );
    expect(sheet.sections.map((section) => section.category)).toEqual([
      'dc',
      'thermal',
      'semiconductor',
      'network',
      'power',
      'ac',
      'digital',
    ]);
  });

  it('filters by course', () => {
    const circuits = formulaSheet({ course: '34600' });
    const digital = formulaSheet({ course: '02138' });

    expect(circuits.relationCount + digital.relationCount).toBe(ALL_RELATIONS.length);
    expect(circuits.sections.map((section) => section.category)).not.toContain('digital');
    expect(digital.sections.map((section) => section.category)).toEqual(['digital']);
    expect(digital.relationCount).toBe(5);
  });

  it('is empty rather than broken for a course with no relations yet', () => {
    const sheet = formulaSheet({ course: '02002' });

    expect(sheet.sections).toEqual([]);
    expect(sheet.relationCount).toBe(0);
  });
});
