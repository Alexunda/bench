import { convert, errorPercent } from '../quantity/arithmetic.js';
import { formatQuantityText } from '../quantity/format.js';
import { quantityToLatex } from '../quantity/format-latex.js';
import type { Quantity } from '../quantity/quantity.js';
import { makeRenderer } from './latex.js';
import { solutionKey, solutionSteps } from './solutions.js';
import type {
  Conflict,
  Derivation,
  DerivationInput,
  Relation,
  Solution,
  SolutionInputs,
  SolveInput,
  SolveOutcome,
  VariableId,
  VariableSpec,
} from './types.js';
import { evaluateRules, makeValidationContext } from './validation.js';

/**
 * The solver every calculator sits on.
 *
 * It is a fixpoint, not a search: repeatedly apply whichever hand-written rearrangement is
 * now applicable, until nothing new can be derived. That is enough because the relations
 * declare their rearrangements explicitly — there is no algebra to do at runtime.
 *
 * Ordering is deliberate and deterministic, because the derivation the user reads depends
 * on it, and because Phase 5 requires identical output for identical input. A solution whose
 * inputs were all supplied by the user is always preferred over one that leans on a derived
 * value, so the panel shows `R = V/I` rather than a chain through P.
 */

const DEFAULT_CONFLICT_TOLERANCE_PERCENT = 1;

/**
 * A value the caller knows the relations produce from what it gave them.
 *
 * `values.get` returns `Quantity | undefined`, because in general a solve may not reach every
 * variable. A simulator that hands `ledSeriesResistor` a supply, a forward voltage and a
 * resistor knows the current comes back — and the tempting `?? quantity(0, AMPERE)` would turn
 * a broken relation into a silent zero amps. This throws instead, because a relation failing
 * to solve for inputs it declares is a programming error, not a user one (ADR 0006).
 */
export function requireSolved(outcome: SolveOutcome, id: VariableId): Quantity {
  const value = outcome.values.get(id);
  if (value === undefined) {
    const missing = outcome.unsolved.includes(id)
      ? 'was left unsolved'
      : 'is not in these relations';
    throw new Error(`expected the solve to produce "${id}", but it ${missing}`);
  }
  return value;
}

interface Candidate {
  readonly relation: Relation;
  readonly solution: Solution;
  readonly rank: number;
}

function indexSpecs(relations: readonly Relation[]): ReadonlyMap<VariableId, VariableSpec> {
  const specs = new Map<VariableId, VariableSpec>();
  for (const relation of relations) {
    for (const spec of relation.variables) {
      if (!specs.has(spec.id)) specs.set(spec.id, spec);
    }
  }
  return specs;
}

export function solve(input: SolveInput): SolveOutcome {
  const specs = indexSpecs(input.relations);
  const values = new Map<VariableId, Quantity>();
  const lists = new Map<VariableId, readonly Quantity[]>();
  const origins = new Map<VariableId, 'given' | 'derived'>();
  const derivations: Derivation[] = [];

  for (const { id, value } of input.given) {
    if (Array.isArray(value)) {
      lists.set(id, value as readonly Quantity[]);
    } else {
      values.set(id, value as Quantity);
    }
    origins.set(id, 'given');
  }

  const known = (id: VariableId): boolean => values.has(id) || lists.has(id);

  const makeInputs = (): SolutionInputs => ({
    scalar: (id) => {
      const value = values.get(id);
      if (!value) throw new Error(`Solver asked for scalar "${id}", which is not known.`);
      return value;
    },
    list: (id) => {
      const value = lists.get(id);
      if (!value) throw new Error(`Solver asked for list "${id}", which is not known.`);
      return value;
    },
  });

  for (;;) {
    let best: Candidate | undefined;

    for (const relation of input.relations) {
      for (const solution of relation.solutions) {
        if (known(solution.solves)) continue;
        if (!solution.requires.every(known)) continue;

        const rank = solution.requires.every((id) => origins.get(id) === 'given') ? 0 : 1;
        if (best === undefined || rank < best.rank) {
          best = { relation, solution, rank };
        }
      }
    }

    if (best === undefined) break;

    const { relation, solution } = best;
    const spec = specs.get(solution.solves);
    if (!spec) {
      throw new Error(
        `Relation "${relation.id}" solves "${solution.solves}", which it does not declare.`,
      );
    }

    // convert() is also the dimension check: a rearrangement that produces the wrong
    // dimension throws here rather than returning a plausible wrong number.
    const result = convert(solution.compute(makeInputs()), spec.unit);

    const inputs: DerivationInput[] = [];
    for (const id of solution.requires) {
      const value = values.get(id);
      if (value) inputs.push({ id, value, origin: origins.get(id) ?? 'derived' });
    }

    const explanationParams: Record<string, string> = { result: formatQuantityText(result) };
    for (const { id, value } of inputs) explanationParams[id] = formatQuantityText(value);

    const symbolic = makeRenderer(relation, solution.solves, values, lists, 'symbolic');
    const substituted = makeRenderer(relation, solution.solves, values, lists, 'substituted');

    derivations.push({
      relationId: relation.id,
      solves: solution.solves,
      solutionKey: solutionKey(solution),
      result,
      symbolicLatex: solution.latex(symbolic),
      substitutedLatex: solution.latex(substituted),
      resultLatex: quantityToLatex(result),
      inputs,
      explanationKey: solution.explanationKey,
      explanationParams,
      // Symbolic, and rendered without reference to the values: the rearrangement happened
      // before any number was involved, which is how it is done on paper.
      steps: solutionSteps(relation, solution),
    });

    values.set(solution.solves, result);
    origins.set(solution.solves, 'derived');
  }

  const conflicts = findConflicts(input, specs, values, lists, origins, makeInputs);

  const unsolved: VariableId[] = [];
  for (const id of specs.keys()) {
    if (!known(id)) unsolved.push(id);
  }

  const warnings = evaluateRules(
    input.rules ?? [],
    makeValidationContext(values, lists, derivations),
  );

  return { values, lists, derivations, warnings, conflicts, unsolved };
}

/**
 * Over-determined input is common: someone types V, I and R. Preferring one silently would
 * be the worst possible answer, so every given value the relations can also derive is
 * recomputed and compared.
 *
 * When three mutually dependent values disagree, all three are reported. Nothing in the
 * input identifies which one was mistyped, and blaming the last one entered would be a
 * guess dressed up as an answer. One conflict per variable, never one per rearrangement.
 */
function findConflicts(
  input: SolveInput,
  specs: ReadonlyMap<VariableId, VariableSpec>,
  values: ReadonlyMap<VariableId, Quantity>,
  lists: ReadonlyMap<VariableId, readonly Quantity[]>,
  origins: ReadonlyMap<VariableId, 'given' | 'derived'>,
  makeInputs: () => SolutionInputs,
): readonly Conflict[] {
  const tolerance = input.conflictTolerancePercent ?? DEFAULT_CONFLICT_TOLERANCE_PERCENT;
  const conflicts: Conflict[] = [];
  const reported = new Set<VariableId>();

  for (const relation of input.relations) {
    for (const solution of relation.solutions) {
      if (origins.get(solution.solves) !== 'given') continue;
      if (reported.has(solution.solves)) continue;
      if (!solution.requires.every((id) => values.has(id) || lists.has(id))) continue;

      const spec = specs.get(solution.solves);
      const given = values.get(solution.solves);
      if (!spec || !given) continue;

      const derived = convert(solution.compute(makeInputs()), spec.unit);
      if (given.value === 0) continue;

      const error = errorPercent(derived.value, given.value);
      if (Math.abs(error) <= tolerance) continue;

      conflicts.push({
        id: solution.solves,
        given,
        derived,
        relationId: relation.id,
        errorPercent: error,
      });
      reported.add(solution.solves);
    }
  }

  return conflicts;
}
