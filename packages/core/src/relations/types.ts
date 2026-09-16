import type { ESeriesName } from '../eseries/series.js';
import type { Quantity } from '../quantity/quantity.js';
import type { Unit } from '../quantity/units.js';

/**
 * The shapes every phase consumes. Phase 3 renders derivations, Phase 4 adds tools that are
 * nothing but relations plus a manifest, Phase 6 generates the formula sheet, the
 * step-by-step expansion and the practice questions from this same metadata, and Phase 7
 * must be able to add a whole new domain without changing anything in this file.
 *
 * The brief is explicit that this is NOT a symbolic algebra system. Rearrangements are
 * written by hand, one per solvable unknown, and tested against hand-calculated values.
 * Phase 6 changed that in one respect only: a rearrangement now also carries the steps that
 * get from a statement to it, still hand-written and still never computed (ADR 0016).
 */

export type VariableId = string;
export type RelationId = string;
export type CourseId = '34600' | '02138' | '02002' | '30010';

/**
 * `simulation` holds the tools that run rather than solve, and `study` the ones that are
 * about the formulas rather than an answer — the sheet and the practice mode. Both are a
 * different kind of thing from a calculator, and the rail is how you find them, so they get
 * their own groups rather than being scattered through `power` and `digital`.
 */
export type RelationCategory =
  | 'dc'
  | 'power'
  | 'network'
  | 'thermal'
  | 'semiconductor'
  | 'ac'
  | 'digital'
  | 'simulation'
  | 'study';

// ---------------------------------------------------------------------------------------
// Variables
// ---------------------------------------------------------------------------------------

/**
 * Range a variable may physically take, and the range the practice generator samples.
 * Both uses want the same numbers, so there is one definition rather than two.
 */
export interface VariableDomain {
  readonly min?: Quantity;
  readonly max?: Quantity;
  /** Resistors span decades, so their practice values must be sampled logarithmically. */
  readonly sampleScale: 'linear' | 'log';
  /** False for variables that make a poor exam question, such as an ambient temperature. */
  readonly askable: boolean;
  /**
   * Rounds a sampled value to one a datasheet would print. The brief asks for *realistic*
   * practice values, and 47 213 Ω is not a resistor anybody owns. Default: two significant
   * figures, which is right for a current or a thermal resistance and wrong for nothing.
   */
  readonly realistic?: RealisticValues;
  /**
   * Fixed tolerance for checking an answer, instead of the default 1% relative.
   *
   * Required on an offset unit (ADR 0005): a relative comparison happens in kelvin, where 1%
   * of a 75 °C junction is ±3.5 K — an answer of 71 °C would pass.
   */
  readonly tolerance?: Quantity;
}

export type RealisticValues =
  /** Resistors come off a reel of standard values, so practice ones should too. */
  | { readonly kind: 'eseries'; readonly series: ESeriesName }
  | { readonly kind: 'figures'; readonly significantFigures: number }
  /** Supply rails, conductor materials, the cross-sections a cable is actually sold in. */
  | { readonly kind: 'choices'; readonly values: readonly Quantity[] };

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
  /**
   * One of the relation's defining equations: what the formula sheet prints, and the only
   * place another solution's steps may start from. Every relation declares at least one.
   *
   * A relation is not one equation. Ohm's law states `V = I·R` and `P = V·I`; the loaded
   * divider states the parallel lower leg, the tap and the error against the unloaded
   * formula. A single canonical solution could say none of that (ADR 0016).
   */
  readonly statement?: boolean;
  /**
   * The rearrangement, line by line, expanded by the step-by-step toggle. Required on every
   * solution that is not a statement.
   *
   * Rendered symbolically: algebra is done on symbols, and the substitution happens once at
   * the end. The derivation appends the solved form, the substituted form and the result
   * itself, so these hold only the lines in between.
   */
  readonly steps?: readonly StepTemplate[];
}

/**
 * One line of a rearrangement, and one sentence for what is done to reach the *next* line —
 * the way a textbook writes the operation in the margin beside the equation it applies to.
 * The last step therefore explains the move onto the solved form itself.
 *
 * `use` names another solution of the same relation instead of restating its LaTeX, so
 * `R = P/I²` can start at `P = I²·R` without that equation existing twice in the repo.
 */
export type StepTemplate =
  | { readonly latex: (write: LatexRenderer) => string; readonly explanationKey: string }
  | { readonly use: SolutionKey; readonly explanationKey: string };

/**
 * A solution's identity: `solves` and its sorted `requires`, as `P(I,R)`.
 *
 * Derived rather than declared, because an id typed out 42 times is an id that eventually
 * gets copy-pasted wrong. Two solutions of one relation cannot share a key without being the
 * same rearrangement, and `solutionKey` is what the practice log records.
 */
export type SolutionKey = string;

export interface Relation {
  readonly id: RelationId;
  readonly nameKey: string;
  /** Drives per-course filtering across the app and in the generated formula sheet. */
  readonly courses: readonly CourseId[];
  readonly category: RelationCategory;
  readonly variables: readonly VariableSpec[];
  readonly solutions: readonly Solution[];
  /**
   * Locale key for the conditions under which the statements hold, printed beneath them on
   * the formula sheet. Required, because applying a formula outside its validity is the
   * mistake the sheet exists to prevent — trap 5 is exactly that mistake.
   */
  readonly noteKey: string;
  /** How a practice problem is built from this relation. */
  readonly practice: PracticeSpec;
}

/**
 * What the practice generator needs beyond the relation itself.
 *
 * Sampling every variable independently from its domain produces problems that cannot exist:
 * a supply below an LED's forward voltage, a tap above its own supply, a junction colder than
 * the air around it. So a problem is built the way a circuit is: pick the free inputs, let the
 * relations derive the rest, and reject the draw if anything lands outside its domain
 * (ADR 0017).
 */
export interface PracticeSpec {
  /**
   * The free inputs, in the sense a designer would mean: a supply rail and a standard
   * resistor, not a tap voltage. Everything else is derived from them, which is what keeps
   * the derived values realistic too.
   */
  readonly sample: readonly VariableId[];
  /**
   * Relations that complete a problem this one cannot finish alone — the unloaded divider's
   * `Vout`, which the loading error is measured against; Ohm's law, which turns a conductor's
   * resistance into a drop.
   */
  readonly alongside?: readonly Relation[];
  /**
   * Where a shared variable's realistic range differs here. `R` is 1 Ω to 1 MΩ in Ohm's law,
   * and 20 m of 1.5 mm² copper is 0.23 Ω: the same variable, deliberately reused, in a
   * different physical situation.
   */
  readonly domains?: Readonly<Record<VariableId, Partial<VariableDomain>>>;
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

/** One rendered line of a rearrangement. Symbolic: the numbers arrive at the end. */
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
  /**
   * Which rearrangement produced it. The practice log records this, so "I keep getting
   * `R = P/I²` wrong" is answerable, and it is how a reader of the derivation finds the
   * solution's `requires` — `inputs` below holds only the scalars.
   */
  readonly solutionKey: SolutionKey;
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
  /**
   * The rearrangement from a statement to `symbolicLatex`, which the step-by-step toggle
   * shows above it. Empty for a statement, which is where a rearrangement starts rather
   * than something to rearrange.
   */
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
