import { quantityToLatex } from '../quantity/format-latex.js';
import type { Quantity } from '../quantity/quantity.js';
import type { LatexRenderer, Relation, VariableId, VariableSpec } from './types.js';

/**
 * Builds the two renderers that turn one `latex` declaration into both the symbolic and the
 * substituted form. This is the whole mechanism behind "a formula is written down once".
 */

export type RenderMode = 'symbolic' | 'substituted';

const IDENTITY = (element: string): string => element;

export function makeRenderer(
  relation: Relation,
  solves: VariableId,
  values: ReadonlyMap<VariableId, Quantity>,
  lists: ReadonlyMap<VariableId, readonly Quantity[]>,
  mode: RenderMode,
): LatexRenderer {
  const specs = new Map<VariableId, VariableSpec>(relation.variables.map((v) => [v.id, v]));

  return (id, termTemplate = IDENTITY) => {
    const spec = specs.get(id);
    if (!spec) {
      throw new Error(`Relation "${relation.id}" renders "${id}", which it does not declare.`);
    }

    // The variable being solved for always stays symbolic — it is the unknown.
    const asSymbol = mode === 'symbolic' || id === solves;

    if (spec.arity === 'list') {
      const elements = lists.get(id);
      if (asSymbol || elements === undefined) {
        const base = spec.latexSymbol;
        return [
          termTemplate(`${base}_1`),
          termTemplate(`${base}_2`),
          '\\cdots',
          termTemplate(`${base}_n`),
        ].join(' + ');
      }
      return elements.map((element) => termTemplate(quantityToLatex(element))).join(' + ');
    }

    if (asSymbol) return termTemplate(spec.latexSymbol);

    const value = values.get(id);
    return termTemplate(value === undefined ? spec.latexSymbol : quantityToLatex(value));
  };
}
