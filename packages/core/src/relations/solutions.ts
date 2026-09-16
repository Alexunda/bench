import { makeRenderer } from './latex.js';
import type { DerivationStep, Relation, Solution, SolutionKey } from './types.js';

/**
 * Identity, statements and steps — the three things Phase 6 asks of a solution beyond
 * computing a number.
 */

const NO_VALUES = new Map<never, never>();

/**
 * `solves` and its sorted `requires`, as `P(I,R)`.
 *
 * Sorted, so reordering `requires` is not a different rearrangement; derived, so no relation
 * declares an id that a copy-paste could duplicate. Two solutions of one relation share a key
 * only by being the same rearrangement twice, which `registry.test.ts` rejects.
 */
export function solutionKey(solution: Solution): SolutionKey {
  return `${solution.solves}(${[...solution.requires].sort().join(',')})`;
}

export function findSolution(relation: Relation, key: SolutionKey): Solution | undefined {
  return relation.solutions.find((solution) => solutionKey(solution) === key);
}

/** The relation's defining equations, in declaration order: what the formula sheet prints. */
export function statementsOf(relation: Relation): readonly Solution[] {
  return relation.solutions.filter((solution) => solution.statement === true);
}

export function isStatement(solution: Solution): boolean {
  return solution.statement === true;
}

/**
 * The rearrangement that gets from a statement to this solution, rendered symbolically.
 *
 * No values are needed, which is the point: the formula sheet and the practice feedback ask
 * for the same steps the derivation panel shows, without a solve having happened.
 */
export function solutionSteps(relation: Relation, solution: Solution): readonly DerivationStep[] {
  const write = makeRenderer(relation, solution.solves, NO_VALUES, NO_VALUES, 'symbolic');

  return (solution.steps ?? []).map((step) => {
    if ('use' in step) {
      const referenced = findSolution(relation, step.use);
      if (!referenced) {
        throw new Error(
          `Relation "${relation.id}" has a step using "${step.use}", which it does not solve.`,
        );
      }
      return { latex: referenced.latex(write), explanationKey: step.explanationKey };
    }
    return { latex: step.latex(write), explanationKey: step.explanationKey };
  });
}
