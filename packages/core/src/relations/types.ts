import type { Quantity } from '../quantity/quantity.js';
import type { Unit } from '../quantity/units.js';

/**
 * PROPOSAL — Phase 2 type signatures. No implementation yet.
 *
 * These shapes are load-bearing: every later phase consumes them. Phase 3 renders
 * derivations, Phase 4 adds tools that are nothing but relations plus a manifest, Phase 6
 * generates the formula sheet and the practice questions from this same metadata, and
 * Phase 7 must be able to add a whole new domain without changing anything in this file.
 *
 * The brief is explicit that this is NOT a symbolic algebra system. Rearrangements are
 * written by hand, one per solvable unknown, and tested against hand-calculated values.
 */

export type VariableId = string;
export type RelationId = string;
export type CourseId = '34600' | '02138' | '02002' | '30010';

/**
 * `simulation` holds the tools that run rather than solve. They are a different kind of
 * thing from a calculator and the rail is how you find them, so they get their own group
 * rather than being scattered through `power` and `digital`.
 */
export type RelationCategory =
  'dc' | 'power' | 'network' | 'thermal' | 'semiconductor' | 'ac' | 'digital' | 'simulation';

// ---------------------------------------------------------------------------------------
// Variables
// ---------------------------------------------------------------------------------------

/**
 * Range a variable may physically take, and the range the Phase 6 quiz generator samples.
 * Both uses want the same numbers, so there is one definition rather than two.
 */
export interface VariableDomain {
  readonly min?: Quantity;
  readonly max?: Quantity;
  /** Resistors span decades, so their practice values must be sampled logarithmically. */
  readonly sampleScale: 'linear' | 'log';
  /** False for variables that make a poor exam question, such as an ambient temperature. */
  readonly askable: boolean;
}

export interface VariableSpec {
  readonly id: VariableId;
  /** LaTeX symbol as it appears in the formula, e.g. `V`, `R_1`, `V_{out}`. */
  readonly latexSymbol: string;
  /** Locale key for the spelled-out name. Core never holds display text. */
  readonly labelKey: string;
  /** The unit this variable is expressed in. The solver dimension-checks every result. */
  readonly unit: Unit;
  /**
   * `list` variables hold many quantities — the resistors in a network — and can never be
   * solved FOR, only read. That keeps the solver a scalar fixpoint rather than a search.
   */
  readonly arity: 'scalar' | 'list';
  /** True when the value is a real part, which is what triggers the E-series suggestion. */
  readonly isComponentValue: boolean;
  readonly domain: VariableDomain;
}

// ---------------------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------------------

/**
 * Renders one variable into LaTeX.
 *
 * This is the mechanism that stops a formula being written twice. Each solution declares
 * its LaTeX once, as a function of this renderer. Call it with a renderer that returns
 * symbols and you get `R = \frac{V}{I}`; call it with one that returns formatted values and
 * you get `R = \frac{5.00\,\mathrm{V}}{2.00\,\mathrm{A}}`. Same source, two outputs, and the
 * formula sheet in Phase 6 is a third consumer of the identical string.
 */
export type LatexRenderer = (
  id: VariableId,
  /**
   * Wraps each element of a `list` variable. Ignored for scalars. Series needs no wrapper;
   * parallel passes `(e) => \\frac{1}{e}` so the substitution lands inside the summand
   * rather than around the whole sum. Terms are always joined with ` + `.
   */
  termTemplate?: (element: string) => string,
) => string;

/** Accessors rather than a record, so a missing variable is a type error, not `undefined`. */
export interface SolutionInputs {
  readonly scalar: (id: VariableId) => Quantity;
  readonly list: (id: VariableId) => readonly Quantity[];
}

/** One hand-written rearrangement: which unknown it yields, and from what. */
export interface Solution {
  readonly solves: VariableId;
  readonly requires: readonly VariableId[];
  /** Pure. Receives only the variables named in `requires`. */
  readonly compute: (inputs: SolutionInputs) => Quantity;
  readonly latex: (write: LatexRenderer) => string;
  /** Locale key for the one-sentence plain-language explanation. */
  readonly explanationKey: string;
  /** Full rearrangement, expanded by the Phase 6 step-by-step toggle. */
  readonly steps?: readonly StepTemplate[];
}

export interface StepTemplate {
  readonly latex: (write: LatexRenderer) => string;
  readonly explanationKey: string;
}

export interface Relation {
  readonly id: RelationId;
  readonly nameKey: string;
  /** Drives per-course filtering across the app and in the generated formula sheet. */
  readonly courses: readonly CourseId[];
  readonly category: RelationCategory;
  readonly variables: readonly VariableSpec[];
  readonly solutions: readonly Solution[];
  /** Which solution the formula sheet prints as this relation's canonical statement. */
  readonly canonicalSolution: VariableId;
}

// ---------------------------------------------------------------------------------------
// Derivations
// ---------------------------------------------------------------------------------------

/** Where a value came from, so the UI can show provenance and the quiz can grade fairly. */
export interface DerivationInput {
  readonly id: VariableId;
  readonly value: Quantity;
  readonly origin: 'given' | 'derived';
}

export interface DerivationStep {
  readonly latex: string;
  readonly explanationKey: string;
}

/**
 * The full account of one computed value. The UI renders this; it never constructs one.
 */
export interface Derivation {
  readonly relationId: RelationId;
  readonly solves: VariableId;
  readonly result: Quantity;
  /** `R = \frac{V}{I}` */
  readonly symbolicLatex: string;
  /** `R = \frac{5.00\,\mathrm{V}}{2.00\,\mathrm{A}}` */
  readonly substitutedLatex: string;
  /** `2.50\,\Omega` — formatted by core, because no component formats a number. */
  readonly resultLatex: string;
  readonly inputs: readonly DerivationInput[];
  readonly explanationKey: string;
  /** Pre-formatted interpolation values for the explanation string. */
  readonly explanationParams: Readonly<Record<string, string>>;
  /** Empty unless the relation declared `steps`. */
  readonly steps: readonly DerivationStep[];
}

// ---------------------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------------------

export type Severity = 'info' | 'caution' | 'danger';

export interface ValidationContext {
  readonly value: (id: VariableId) => Quantity | undefined;
  readonly list: (id: VariableId) => readonly Quantity[] | undefined;
  readonly has: (id: VariableId) => boolean;
  readonly derivations: readonly Derivation[];
}

/** What a rule returns. The engine fills in `ruleId` and the defaulted fields. */
export interface WarningDraft {
  readonly params: Readonly<Record<string, string>>;
  readonly variables: readonly VariableId[];
  /** Overrides the rule default, for a rule with degrees of severity. */
  readonly severity?: Severity;
  /** Overrides the rule default, for a rule with several distinct outcomes. */
  readonly messageKey?: string;
}

export interface Warning {
  readonly ruleId: string;
  readonly severity: Severity;
  readonly messageKey: string;
  readonly params: Readonly<Record<string, string>>;
  readonly variables: readonly VariableId[];
}

export interface ValidationRule {
  readonly id: string;
  readonly severity: Severity;
  readonly messageKey: string;
  /** Zero or more warnings. Pure, and must tolerate a partially-solved context. */
  readonly evaluate: (context: ValidationContext) => readonly WarningDraft[];
}

// ---------------------------------------------------------------------------------------
// Solving
// ---------------------------------------------------------------------------------------

export interface GivenValue {
  readonly id: VariableId;
  readonly value: Quantity | readonly Quantity[];
}

export interface SolveInput {
  readonly relations: readonly Relation[];
  readonly given: readonly GivenValue[];
  readonly rules?: readonly ValidationRule[];
  /**
   * How far a user-supplied value may differ from the derived one before it is reported as
   * a conflict. Default 1%: tight enough to catch a real contradiction, loose enough that
   * entering a rounded 217 Ω alongside 5 V and 23 mA is not flagged.
   */
  readonly conflictTolerancePercent?: number;
}

/**
 * A value supplied by the user that disagrees with what the relations derive for it.
 * Over-determined input is common — someone types V, I and R — and silently ignoring the
 * contradiction would be the worst possible answer.
 */
export interface Conflict {
  readonly id: VariableId;
  readonly given: Quantity;
  readonly derived: Quantity;
  readonly relationId: RelationId;
  readonly errorPercent: number;
}

export interface SolveOutcome {
  readonly values: ReadonlyMap<VariableId, Quantity>;
  readonly lists: ReadonlyMap<VariableId, readonly Quantity[]>;
  /** In the order they were derived, so the UI can show the chain of reasoning. */
  readonly derivations: readonly Derivation[];
  readonly warnings: readonly Warning[];
  readonly conflicts: readonly Conflict[];
  /** Variables that remained unknown, so a tool can say what else it needs. */
  readonly unsolved: readonly VariableId[];
}
