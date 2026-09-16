import { describe, expect, it } from 'vitest';

import { quantity } from '../quantity/quantity.js';
import { VOLT } from '../quantity/units.js';
import { defineVariable } from './library/variables.js';
import { relationById } from './registry.js';
import {
  findSolution,
  isStatement,
  solutionKey,
  solutionSteps,
  statementsOf,
} from './solutions.js';
import type { Relation } from './types.js';

/**
 * A solution's identity, and the expansion that starts from a statement. The registry-wide
 * checks live in `registry.test.ts`; these are the pieces on their own.
 */

const A = defineVariable('a', 'a', VOLT, { domain: { min: quantity(1, VOLT) } });
const B = defineVariable('b', 'b', VOLT, { domain: { min: quantity(1, VOLT) } });

/** A relation whose only rearrangement reuses a solution that does not exist. */
const broken: Relation = {
  id: 'test.broken',
  nameKey: 'x',
  noteKey: 'x',
  courses: ['34600'],
  category: 'dc',
  variables: [A, B],
  practice: { sample: ['a'] },
  solutions: [
    {
      solves: 'b',
      requires: ['a'],
      statement: true,
      compute: ({ scalar }) => scalar('a'),
      latex: (w) => `${w('b')} = ${w('a')}`,
      explanationKey: 'x',
    },
    {
      solves: 'a',
      requires: ['b'],
      compute: ({ scalar }) => scalar('b'),
      latex: (w) => `${w('a')} = ${w('b')}`,
      explanationKey: 'y',
      steps: [{ use: 'b(nothing)', explanationKey: 'z' }],
    },
  ],
};

describe('solutionKey', () => {
  it('sorts the requirements, so reordering them is not a different rearrangement', () => {
    const ohm = relationById('ohm.law') as Relation;
    const keys = ohm.solutions.map(solutionKey);

    expect(keys).toContain('R(I,V)');
    expect(keys).toContain('P(I,R)');
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('finds a solution by key, and reports a miss', () => {
    const ohm = relationById('ohm.law') as Relation;

    expect(findSolution(ohm, 'R(I,V)')?.solves).toBe('R');
    expect(findSolution(ohm, 'R(nothing)')).toBeUndefined();
  });
});

describe('statements', () => {
  it('are the equations the sheet prints, and they need no expansion', () => {
    const led = relationById('led.seriesResistor') as Relation;
    const statements = statementsOf(led);

    expect(statements.map(solutionKey)).toEqual(['Rs(If,Vf,Vs)', 'Ps(If,Vf,Vs)']);
    for (const statement of statements) {
      expect(isStatement(statement)).toBe(true);
      expect(solutionSteps(led, statement)).toEqual([]);
    }
  });

  it('are where an expansion starts', () => {
    const led = relationById('led.seriesResistor') as Relation;
    const current = findSolution(led, 'If(Rs,Vf,Vs)') as Relation['solutions'][number];
    const steps = solutionSteps(led, current);

    // The first line is the statement itself, rendered from the statement's own declaration.
    expect(steps[0]?.latex).toBe('R_s = \\frac{V_s - V_f}{I_f}');
    expect(steps[1]?.latex).toBe('I_f \\cdot R_s = V_s - V_f');
  });
});

describe('a step that reuses a solution that is not there', () => {
  it('throws rather than rendering a blank line', () => {
    const solution = broken.solutions[1] as Relation['solutions'][number];
    expect(() => solutionSteps(broken, solution)).toThrow(/b\(nothing\)/);
  });
});
