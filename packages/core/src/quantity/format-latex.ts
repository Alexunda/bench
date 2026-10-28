import { type FormatOptions, formatQuantity } from './format.js';
import { MAX_PREFIX_EXPONENT } from './prefixes.js';
import type { Quantity } from './quantity.js';
import type { Unit } from './units.js';

/**
 * LaTeX rendering of quantities, for the derivation panel.
 *
 * This is still core's job, not the UI's: architecture rule 4 says no component formats a
 * number, and a number inside a formula is no exception. The web layer receives finished
 * LaTeX and hands it to KaTeX.
 */

/**
 * Symbols that are a LaTeX macro rather than upright text.
 *
 * `%` is here because it is LaTeX's comment character: `\mathrm{%}` silently swallows the
 * rest of the line and the formula never renders.
 */
const UNIT_MACROS: ReadonlyMap<string, string> = new Map([
  ['Ω', '\\Omega'],
  ['°C', '{}^{\\circ}\\mathrm{C}'],
  ['%', '\\%'],
  ['°', '{}^{\\circ}'],
]);

/** Written against the number with no space, as a degree of angle always is: `45°`, not `45 °`. */
const UNSPACED = new Set(['°']);

const PREFIX_MACROS: ReadonlyMap<string, string> = new Map([['µ', '\\mu']]);

/** `Ω` → `\Omega`, `V` → `\mathrm{V}`, dimensionless → empty. */
export function unitToLatex(unit: Unit): string {
  const macro = UNIT_MACROS.get(unit.symbol);
  if (macro !== undefined) return macro;
  return unit.symbol === '' ? '' : `\\mathrm{${unit.symbol}}`;
}

/** Merges `\mathrm{k}\mathrm{V}` into `\mathrm{kV}`, which is what a reader expects to see. */
function joinPrefixAndUnit(prefix: string, unitSymbol: string): string {
  if (prefix === '' && unitSymbol === '') return '';

  const prefixMacro = PREFIX_MACROS.get(prefix);
  const unitMacro = UNIT_MACROS.get(unitSymbol);

  if (prefixMacro === undefined && unitMacro === undefined) {
    return `\\mathrm{${prefix}${unitSymbol}}`;
  }

  const renderedPrefix = prefixMacro ?? (prefix === '' ? '' : `\\mathrm{${prefix}}`);
  const renderedUnit = unitMacro ?? (unitSymbol === '' ? '' : `\\mathrm{${unitSymbol}}`);
  return `${renderedPrefix}${renderedUnit}`;
}

/** `4700 Ω` → `4.70\,\mathrm{k}\Omega`. Non-finite values render as text, never as a crash. */
export function quantityToLatex(q: Quantity, options: FormatOptions = {}): string {
  const formatted = formatQuantity(q, options);

  if (!Number.isFinite(q.value)) {
    return `\\text{${formatted.text}}`;
  }

  const suffix = joinPrefixAndUnit(formatted.prefix, formatted.unitSymbol);

  // Outside the prefix range the formatter falls back to exponent notation, which in LaTeX
  // is written properly rather than as a literal `e30`.
  if (Math.abs(formatted.exponent) > MAX_PREFIX_EXPONENT) {
    const base = `${formatted.mantissa} \\times 10^{${formatted.exponent}}`;
    return suffix === '' ? base : `${base}\\,${suffix}`;
  }

  if (suffix === '') return formatted.mantissa;
  return UNSPACED.has(formatted.unitSymbol)
    ? `${formatted.mantissa}${suffix}`
    : `${formatted.mantissa}\\,${suffix}`;
}
