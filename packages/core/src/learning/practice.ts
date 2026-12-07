import { nearestStandardValues } from '../eseries/lookup.js';
import { convert, subtract } from '../quantity/arithmetic.js';
import { dimensionKey, dimensionsEqual } from '../quantity/dimension.js';
import { formatQuantityText } from '../quantity/format.js';
import { type Quantity, quantity, toBaseValue } from '../quantity/quantity.js';
import { isOffsetUnit, type Unit } from '../quantity/units.js';
import { ALL_RELATIONS } from '../relations/registry.js';
import { findSolution, solutionKey } from '../relations/solutions.js';
import { solve } from '../relations/solver.js';
import type {
  CourseId,
  Derivation,
  GivenValue,
  RealisticValues,
  Relation,
  RelationId,
  SolutionKey,
  SolveOutcome,
  VariableDomain,
  VariableId,
  VariableSpec,
} from '../relations/types.js';
import { createRng, type Rng } from '../sim/rng.js';

/**
 * The practice generator.
 *
 * A problem is built the way a circuit is, not the way a form is filled in: draw the free
 * inputs a designer would choose, let the relations derive everything else, and throw the
 * draw away if any value lands somewhere it could not physically be. Drawing each variable
 * independently would ask about a 3 V supply driving a 3.2 V LED (ADR 0017).
 *
 * The values the student reads are the values the answer is computed from. Each given is
 * formatted and parsed back before the expected answer is solved, so working from what is on
 * screen gives the answer that is marked correct, to the last digit shown.
 */

/** The same 1% the solver calls a conflict: tight enough to catch an error, loose enough for
 *  an answer rounded to three figures. */
export const ANSWER_TOLERANCE_PERCENT = 1;

/** Significant figures a problem states its givens to. */
export const GIVEN_FIGURES = 3;

/**
 * How far rounding the givens to `GIVEN_FIGURES` may move the answer before the problem is
 * discarded. A divider whose tap sits just below its supply is arithmetically valid and
 * pedagogically useless: the answer would depend on digits the student was never shown.
 */
const CONDITION_LIMIT_PERCENT = 0.5;

/**
 * Draws are made per relation rather than per attempt, because relations do not reject at the
 * same rate: a series network never fails a draw and an LED circuit often does. Retrying the
 * whole choice would quietly turn practice into a networks quiz.
 */
const MAX_RELATION_CHOICES = 12;
const MAX_DRAWS_PER_RELATION = 60;
const LIST_MINIMUM = 2;
const LIST_MAXIMUM = 4;
const BOUND_SLACK = 1 + 1e-9;

/** Two significant figures is what a meter reads and a datasheet prints. */
const DEFAULT_REALISTIC: RealisticValues = { kind: 'figures', significantFigures: 2 };

export type PracticeDepth = 'single' | 'chain' | 'any';

export interface PracticeOptions {
  /** The same seed always produces the same problem, so a link to one is a link to it. */
  readonly seed: number;
  readonly course?: CourseId;
  /** Defaults to every relation, or every relation of `course`. */
  readonly relations?: readonly Relation[];
  /** `single` is one rearrangement; `chain` needs several. */
  readonly depth?: PracticeDepth;
}

export interface PracticeGiven extends GivenValue {
  /** Exactly as the problem states it — and exactly what the expected answer came from. */
  readonly text: string;
}

export interface PracticeProblem {
  readonly seed: number;
  /** The relation being practised; `relationIds` is everything the answer passes through. */
  readonly relationId: RelationId;
  readonly relationIds: readonly RelationId[];
  /** The single rearrangement, when the problem is one step. */
  readonly solutionKey: SolutionKey | undefined;
  readonly target: VariableSpec;
  readonly given: readonly PracticeGiven[];
  readonly expected: Quantity;
  /** Absolute: what `checkAnswer` allows either side of `expected`. */
  readonly tolerance: Quantity;
  /** How many rearrangements the answer takes. */
  readonly depth: number;
  /** The worked answer, for after the attempt. */
  readonly derivations: readonly Derivation[];
}

export interface PracticeCheck {
  readonly correct: boolean;
  /** Signed, in the unit the answer is measured in — kelvin for a °C answer (ADR 0005). */
  readonly difference: Quantity;
  /** Signed, on the variable's own scale. Zero when the expected value is zero. */
  readonly errorPercent: number;
}

// ---------------------------------------------------------------------------------------
// Domains and drawing
// ---------------------------------------------------------------------------------------

/** A variable's domain as this relation means it: `R` is milliohms in a cable (ADR 0017). */
export function practiceDomain(relation: Relation, spec: VariableSpec): VariableDomain {
  const override = relation.practice.domains?.[spec.id];
  return override ? { ...spec.domain, ...override } : spec.domain;
}

function boundIn(bound: Quantity | undefined, unit: Unit, id: VariableId): number {
  if (!bound) throw new Error(`"${id}" is sampled but has no bound to sample between.`);
  return convert(bound, unit).value;
}

function drawValue(rng: Rng, spec: VariableSpec, domain: VariableDomain): Quantity {
  const realistic = domain.realistic ?? DEFAULT_REALISTIC;

  if (realistic.kind === 'choices') {
    return convert(pick(rng, realistic.values), spec.unit);
  }

  const low = boundIn(domain.min, spec.unit, spec.id);
  const high = boundIn(domain.max, spec.unit, spec.id);
  const raw =
    domain.sampleScale === 'log' && low > 0
      ? Math.exp(rng.between(Math.log(low), Math.log(high)))
      : rng.between(low, high);

  if (realistic.kind === 'eseries') {
    return quantity(nearestStandardValues(raw, realistic.series).closest.value, spec.unit);
  }
  return quantity(Number(raw.toPrecision(realistic.significantFigures)), spec.unit);
}

/** The domain, narrowed to the decade either side of a value it already produced. */
function withinDecadeOf(anchor: Quantity, domain: VariableDomain, unit: Unit): VariableDomain {
  const low = anchor.value / 10;
  const high = anchor.value * 10;
  const floor = domain.min ? Math.max(low, convert(domain.min, unit).value) : low;
  const ceiling = domain.max ? Math.min(high, convert(domain.max, unit).value) : high;

  return { ...domain, min: quantity(floor, unit), max: quantity(Math.max(floor, ceiling), unit) };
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

function withinDomain(value: Quantity, domain: VariableDomain, unit: Unit): boolean {
  const amount = toBaseValue(value);
  if (!Number.isFinite(amount)) return false;

  // Compared in base units, so a bound written in mm² and a value in m² still agree.
  if (domain.min && amount < toBaseValue(convert(domain.min, unit)) * slackBelow(domain.min)) {
    return false;
  }
  if (domain.max && amount > toBaseValue(convert(domain.max, unit)) * slackAbove(domain.max)) {
    return false;
  }
  return true;
}

/** Slack either way, so a bound of exactly 1 Ω is not missed by a floating-point whisker. */
function slackBelow(bound: Quantity): number {
  return toBaseValue(bound) >= 0 ? 1 / BOUND_SLACK : BOUND_SLACK;
}
function slackAbove(bound: Quantity): number {
  return toBaseValue(bound) >= 0 ? BOUND_SLACK : 1 / BOUND_SLACK;
}

// ---------------------------------------------------------------------------------------
// Worlds
// ---------------------------------------------------------------------------------------

interface World {
  readonly relations: readonly Relation[];
  readonly specs: ReadonlyMap<VariableId, VariableSpec>;
  readonly sampled: readonly VariableId[];
  readonly outcome: SolveOutcome;
}

function relationsFor(relation: Relation): readonly Relation[] {
  return [relation, ...(relation.practice.alongside ?? [])];
}

/**
 * One consistent set of values, or nothing.
 *
 * "Nothing" is the common case and not a failure: a 24 V rail across a 1 Ω resistor is 576 W,
 * which is a real calculation and not a question anybody should be asked. The caller draws
 * again.
 */
function drawWorld(rng: Rng, relation: Relation): World | undefined {
  const relations = relationsFor(relation);
  const specs = indexSpecs(relations);
  const given: GivenValue[] = [];

  /*
   * The parts of one circuit are within a decade of each other. Drawn independently across
   * the whole range, a "divider" comes out as 39 Ω under 330 kΩ, whose tap sits at the supply
   * to three figures — arithmetically a divider, pedagogically not one. The anchor is per
   * dimension, so it constrains resistors against resistors and never a voltage against them.
   */
  const anchors = new Map<string, Quantity>();

  for (const id of relation.practice.sample) {
    const spec = specs.get(id);
    if (!spec) throw new Error(`"${relation.id}" samples "${id}", which nothing declares.`);

    const key = dimensionKey(spec.unit.dimension);
    const anchor = anchors.get(key);
    const declared = practiceDomain(relation, spec);
    const domain = anchor ? withinDecadeOf(anchor, declared, spec.unit) : declared;

    if (spec.arity === 'list') {
      const count = LIST_MINIMUM + Math.floor(rng.next() * (LIST_MAXIMUM - LIST_MINIMUM + 1));
      const first = drawValue(rng, spec, domain);
      /*
       * The rest of the network stays within a decade of the first resistor. Drawn across the
       * whole range instead, a parallel pair is 330 kΩ beside 5.6 Ω, whose answer is "the
       * small one" and teaches nothing about conductances adding.
       */
      const near = withinDecadeOf(first, domain, spec.unit);
      const values = [
        first,
        ...Array.from({ length: count - 1 }, () => drawValue(rng, spec, near)),
      ];
      anchors.set(key, first);
      given.push({ id, value: values });
      continue;
    }

    const value = drawValue(rng, spec, domain);
    anchors.set(key, value);
    given.push({ id, value });
  }

  const outcome = solve({ relations, given });

  // Everything this relation is about has to be physically sensible. A companion's own
  // variables do not: the wire dissipates more watts than a resistor ever would, and no
  // question here is about that.
  for (const spec of relation.variables) {
    const domain = practiceDomain(relation, spec);
    const value = outcome.values.get(spec.id);
    if (value && !withinDomain(value, domain, spec.unit)) return undefined;

    for (const element of outcome.lists.get(spec.id) ?? []) {
      if (!withinDomain(element, domain, spec.unit)) return undefined;
    }
  }

  return { relations, specs, sampled: relation.practice.sample, outcome };
}

// ---------------------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------------------

interface Candidate {
  readonly target: VariableSpec;
  readonly solutionKey: SolutionKey | undefined;
  readonly givenIds: readonly VariableId[];
  readonly depth: number;
}

function known(world: World, id: VariableId): boolean {
  return world.outcome.values.has(id) || world.outcome.lists.has(id);
}

/**
 * What the answer depends on: the sampled values it needs, and how many rearrangements it
 * takes to reach. A solution's `requires` is the authority rather than the derivation's
 * `inputs`, because a list variable never appears in `inputs`.
 */
function dependencies(
  world: World,
  target: VariableId,
): { readonly givenIds: readonly VariableId[]; readonly derivations: readonly Derivation[] } {
  const byVariable = new Map(world.outcome.derivations.map((one) => [one.solves, one]));
  const relationById = new Map(world.relations.map((one) => [one.id, one]));

  const usedDerivations = new Set<Derivation>();
  const givenIds = new Set<VariableId>();
  const seen = new Set<VariableId>();
  const queue: VariableId[] = [target];

  while (queue.length > 0) {
    const id = queue.shift() as VariableId;
    if (seen.has(id)) continue;
    seen.add(id);

    const derivation = byVariable.get(id);
    if (!derivation) {
      givenIds.add(id);
      continue;
    }

    usedDerivations.add(derivation);
    const relation = relationById.get(derivation.relationId);
    const solution = relation ? findSolution(relation, derivation.solutionKey) : undefined;
    for (const required of solution?.requires ?? []) queue.push(required);
  }

  return {
    // Declaration order, so a problem lists its givens the way the relation does rather than
    // in whatever order the walk happened to reach them.
    givenIds: [...world.specs.keys()].filter((id) => givenIds.has(id)),
    derivations: world.outcome.derivations.filter((one) => usedDerivations.has(one)),
  };
}

function questionsFor(relation: Relation, world: World, depth: PracticeDepth): Candidate[] {
  const candidates: Candidate[] = [];

  for (const solution of relation.solutions) {
    const spec = world.specs.get(solution.solves);
    if (!spec || !practiceDomain(relation, spec).askable) continue;
    if (!solution.requires.every((id) => known(world, id))) continue;
    if (!known(world, solution.solves)) continue;

    candidates.push({
      target: spec,
      solutionKey: solutionKey(solution),
      givenIds: solution.requires,
      depth: 1,
    });
  }

  for (const spec of relation.variables) {
    if (spec.arity === 'list' || !practiceDomain(relation, spec).askable) continue;
    if (!world.outcome.values.has(spec.id)) continue;

    const { givenIds, derivations } = dependencies(world, spec.id);
    if (derivations.length < 2) continue;
    candidates.push({ target: spec, solutionKey: undefined, givenIds, depth: derivations.length });
  }

  if (depth === 'single') return candidates.filter((candidate) => candidate.depth === 1);
  if (depth === 'chain') return candidates.filter((candidate) => candidate.depth > 1);
  return candidates;
}

// ---------------------------------------------------------------------------------------
// Building a problem
// ---------------------------------------------------------------------------------------

/**
 * The value as the problem states it: rounded to the figures it is printed with.
 *
 * The rounding is done to the number rather than to the string, but it is the same rounding —
 * the formatter scales by a power of a thousand, which does not move a significant figure. So
 * what the student reads and what the answer is solved from cannot disagree, and a problem is
 * never unanswerable because a digit was hidden.
 */
function asStated(value: Quantity, spec: VariableSpec): { value: Quantity; text: string } {
  const own = convert(value, spec.unit);
  const rounded = quantity(Number(own.value.toPrecision(GIVEN_FIGURES)), spec.unit);
  return {
    value: rounded,
    text: formatQuantityText(rounded, { significantFigures: GIVEN_FIGURES }),
  };
}

function relativeShift(after: Quantity, before: Quantity): number {
  const original = toBaseValue(before);
  if (original === 0) return Math.abs(toBaseValue(after)) > 0 ? Number.POSITIVE_INFINITY : 0;
  return Math.abs((toBaseValue(after) - original) / original) * 100;
}

function buildProblem(
  relation: Relation,
  world: World,
  candidate: Candidate,
  seed: number,
): PracticeProblem | undefined {
  const given: PracticeGiven[] = [];

  for (const id of candidate.givenIds) {
    const spec = world.specs.get(id);
    if (!spec) return undefined;

    const list = world.outcome.lists.get(id);
    if (list) {
      const stated = list.map((element) => asStated(element, spec));
      given.push({
        id,
        value: stated.map((one) => one.value),
        text: stated.map((one) => one.text).join(', '),
      });
      continue;
    }

    const value = world.outcome.values.get(id);
    if (!value) return undefined;
    const stated = asStated(value, spec);
    given.push({ id, value: stated.value, text: stated.text });
  }

  const outcome = solve({ relations: world.relations, given });
  const expected = outcome.values.get(candidate.target.id);
  const ideal = world.outcome.values.get(candidate.target.id);
  if (!expected || !ideal || !Number.isFinite(expected.value)) return undefined;

  // An answer that moved when the givens were rounded is an answer the student cannot reach
  // from what they were shown.
  if (relativeShift(expected, ideal) > CONDITION_LIMIT_PERCENT) return undefined;

  const stated = asStated(expected, candidate.target);

  /*
   * Rounding can also carry a value across a domain's edge: 470 nF and a reactance stated as
   * 33.9 kΩ give 9.99 Hz, under a 10 Hz floor the world itself respected. What is printed has to
   * be as sensible as what was drawn, so a problem that says otherwise is drawn again (found in
   * 7b, when adding relations moved which problem a seed draws).
   */
  const own = new Map(relation.variables.map((spec) => [spec.id, spec]));
  const shown: readonly (readonly [VariableId, Quantity])[] = [
    [candidate.target.id, stated.value],
    ...given.flatMap((one) =>
      (Array.isArray(one.value) ? one.value : [one.value]).map(
        (value) => [one.id, value as Quantity] as const,
      ),
    ),
  ];
  for (const [id, value] of shown) {
    const spec = own.get(id);
    if (spec && !withinDomain(value, practiceDomain(relation, spec), spec.unit)) return undefined;
  }

  const chain = dependencies({ ...world, outcome }, candidate.target.id).derivations;

  return {
    seed,
    relationId: relation.id,
    relationIds: [...new Set(chain.map((one) => one.relationId))],
    solutionKey: candidate.solutionKey,
    target: candidate.target,
    given,
    expected: stated.value,
    tolerance: answerTolerance(candidate.target, stated.value),
    depth: candidate.depth,
    derivations: chain,
  };
}

/** Uniform choice from a non-empty list. `next()` is [0, 1), so the clamp is belt and braces. */
function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.min(items.length - 1, Math.floor(rng.next() * items.length))] as T;
}

export function practiceRelations(
  options: { readonly course?: CourseId; readonly relations?: readonly Relation[] } = {},
): readonly Relation[] {
  const source = options.relations ?? ALL_RELATIONS;
  return options.course
    ? source.filter((relation) => relation.courses.includes(options.course as CourseId))
    : source;
}

/**
 * A problem from a seed. Deterministic: the same seed is the same problem, which is what
 * makes one shareable and a wrong answer revisitable.
 */
export function generateProblem(options: PracticeOptions): PracticeProblem {
  const relations = practiceRelations(options);
  if (relations.length === 0) {
    throw new RangeError('No relations to practise. A course with no relations has no questions.');
  }

  const rng = createRng(options.seed);
  const depth = options.depth ?? 'any';

  for (let choice = 0; choice < MAX_RELATION_CHOICES; choice += 1) {
    const relation = pick(rng, relations);

    for (let draw = 0; draw < MAX_DRAWS_PER_RELATION; draw += 1) {
      const world = drawWorld(rng, relation);
      if (!world) continue;

      const candidates = questionsFor(relation, world, depth);
      if (candidates.length === 0) continue;

      const problem = buildProblem(relation, world, pick(rng, candidates), options.seed);
      if (problem) return problem;
    }
  }

  throw new Error(
    `No problem could be drawn for seed ${options.seed} after ${MAX_RELATION_CHOICES} relations.`,
  );
}

/**
 * How close an answer has to be.
 *
 * Relative by default. On an offset scale it cannot be: a relative comparison measures from
 * absolute zero, where 1% of a 75 °C junction is 3.5 K and an answer of 71 °C would pass
 * (ADR 0005). Those variables declare a fixed tolerance instead.
 */
export function answerTolerance(spec: VariableSpec, expected: Quantity): Quantity {
  const declared = spec.domain.tolerance;

  if (isOffsetUnit(spec.unit)) {
    if (!declared) {
      throw new Error(`"${spec.id}" is in ${spec.unit.symbol} and declares no fixed tolerance.`);
    }
    return declared;
  }

  const relative = quantity(
    Math.abs(expected.value) * (ANSWER_TOLERANCE_PERCENT / 100),
    expected.unit,
  );
  if (!declared) return relative;

  const fixed = convert(declared, expected.unit);
  return Math.abs(toBaseValue(fixed)) > Math.abs(toBaseValue(relative)) ? fixed : relative;
}

/** Marks an answer. A wrong unit is wrong, not an error. */
export function checkAnswer(problem: PracticeProblem, answer: Quantity): PracticeCheck {
  const { expected, tolerance } = problem;

  if (!dimensionsEqual(answer.unit.dimension, expected.unit.dimension)) {
    return { correct: false, difference: answer, errorPercent: Number.NaN };
  }

  const difference = subtract(convert(answer, expected.unit), expected);
  const allowed = Math.abs(toBaseValue(convert(tolerance, difference.unit)));
  const errorPercent = expected.value === 0 ? 0 : (difference.value / expected.value) * 100;

  return {
    correct: Math.abs(toBaseValue(difference)) <= allowed * BOUND_SLACK,
    difference,
    errorPercent,
  };
}
