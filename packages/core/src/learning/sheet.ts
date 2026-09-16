import { unitToLatex } from '../quantity/format-latex.js';
import { makeRenderer } from '../relations/latex.js';
import { ALL_RELATIONS } from '../relations/registry.js';
import { isStatement, solutionKey, solutionSteps } from '../relations/solutions.js';
import type {
  CourseId,
  DerivationStep,
  Relation,
  RelationCategory,
  RelationId,
  Solution,
  SolutionKey,
  VariableId,
} from '../relations/types.js';

/**
 * The formula sheet, generated from the relation registry.
 *
 * Trap 3, answered structurally: this is a third consumer of the same `latex` declarations
 * the derivation panel and the practice mode read, not a second copy of them. Adding a
 * relation adds a sheet entry and nothing else has to happen.
 *
 * Everything here is data. The UI decides what a printed page looks like; core decides what
 * is true.
 */

const NO_VALUES = new Map<never, never>();

export interface SheetFormula {
  readonly key: SolutionKey;
  readonly solves: VariableId;
  /** Symbolic LaTeX, exactly what the derivation panel would show for this rearrangement. */
  readonly latex: string;
  readonly explanationKey: string;
  /** Empty for a statement; the rearrangement, line by line, for everything else. */
  readonly steps: readonly DerivationStep[];
}

/** One row of the legend under a relation's formulas. */
export interface SheetVariable {
  readonly id: VariableId;
  readonly latexSymbol: string;
  readonly labelKey: string;
  readonly unitSymbol: string;
  readonly unitLatex: string;
}

export interface SheetEntry {
  readonly relationId: RelationId;
  readonly nameKey: string;
  readonly noteKey: string;
  readonly courses: readonly CourseId[];
  readonly category: RelationCategory;
  /** The defining equations. */
  readonly statements: readonly SheetFormula[];
  /** Every other way of writing them, for a sheet that wants the rearrangements too. */
  readonly rearrangements: readonly SheetFormula[];
  /** Symbols appearing in the statements, in the order they first appear. */
  readonly variables: readonly SheetVariable[];
}

export interface SheetSection {
  readonly category: RelationCategory;
  readonly entries: readonly SheetEntry[];
}

export interface FormulaSheet {
  readonly course: CourseId | undefined;
  readonly sections: readonly SheetSection[];
  readonly relationCount: number;
}

function formula(relation: Relation, solution: Solution): SheetFormula {
  const write = makeRenderer(relation, solution.solves, NO_VALUES, NO_VALUES, 'symbolic');

  return {
    key: solutionKey(solution),
    solves: solution.solves,
    latex: solution.latex(write),
    explanationKey: solution.explanationKey,
    steps: solutionSteps(relation, solution),
  };
}

export function sheetEntry(relation: Relation): SheetEntry {
  const statements: SheetFormula[] = [];
  const rearrangements: SheetFormula[] = [];

  for (const solution of relation.solutions) {
    (isStatement(solution) ? statements : rearrangements).push(formula(relation, solution));
  }

  // The legend covers what the statements use. A package rating or an absolute maximum is
  // declared by the relation for a validation rule to read, and belongs to no equation.
  const mentioned: VariableId[] = [];
  for (const solution of relation.solutions) {
    if (!isStatement(solution)) continue;
    for (const id of [solution.solves, ...solution.requires]) {
      if (!mentioned.includes(id)) mentioned.push(id);
    }
  }

  const specs = new Map(relation.variables.map((variable) => [variable.id, variable]));
  const variables: SheetVariable[] = mentioned.flatMap((id) => {
    const spec = specs.get(id);
    if (!spec) return [];
    return [
      {
        id,
        latexSymbol: spec.latexSymbol,
        labelKey: spec.labelKey,
        unitSymbol: spec.unit.symbol,
        unitLatex: unitToLatex(spec.unit),
      },
    ];
  });

  return {
    relationId: relation.id,
    nameKey: relation.nameKey,
    noteKey: relation.noteKey,
    courses: relation.courses,
    category: relation.category,
    statements,
    rearrangements,
    variables,
  };
}

/**
 * Every relation for a course, grouped by category in registry order.
 *
 * A course with no relations yet returns no sections rather than an error: 02138's formulas
 * arrive with the digital domain in Phase 7, and an empty sheet is the honest answer until
 * they do.
 */
export function formulaSheet(
  options: { readonly course?: CourseId; readonly relations?: readonly Relation[] } = {},
): FormulaSheet {
  const source = options.relations ?? ALL_RELATIONS;
  const relations = options.course
    ? source.filter((relation) => relation.courses.includes(options.course as CourseId))
    : source;

  const grouped = new Map<RelationCategory, SheetEntry[]>();
  for (const relation of relations) {
    const entries = grouped.get(relation.category) ?? [];
    entries.push(sheetEntry(relation));
    grouped.set(relation.category, entries);
  }

  const sections = [...grouped].map(([category, entries]) => ({ category, entries }));
  return { course: options.course, sections, relationCount: relations.length };
}
