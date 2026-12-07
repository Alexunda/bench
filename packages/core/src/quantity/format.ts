import { MAX_PREFIX_EXPONENT, MIN_PREFIX_EXPONENT, SI_PREFIXES } from './prefixes.js';
import type { Quantity } from './quantity.js';
import { COUNT } from './units.js';

/**
 * Engineering-notation output. Architecture rule 4: no component formats a number itself.
 *
 * Engineering notation means the exponent is always a multiple of three, so values land on
 * an SI prefix a reader recognises — 4.70 kΩ, never 4.7e3 Ω and never 47.0 × 10^2 Ω.
 *
 * `FormattedQuantity` is returned in parts as well as joined text, because the design
 * direction requires digits to align across a column of readouts. A component cannot do
 * that from a single string without parsing it back apart.
 */

export interface FormatOptions {
  /** Default 3. */
  readonly significantFigures?: number;
  /** Include the unit symbol in `text`. Default true. */
  readonly includeUnit?: boolean;
  /** Placeholder for non-finite values. Default `'—'`. */
  readonly nonFinitePlaceholder?: string;
}

export interface FormattedQuantity {
  /** Everything joined, e.g. `4.70 kΩ`. */
  readonly text: string;
  /** Digits only, e.g. `4.70`. Render in tabular figures. */
  readonly mantissa: string;
  /** SI prefix, e.g. `k`. Empty when none applies. */
  readonly prefix: string;
  /** Unit symbol, e.g. `Ω`. Empty for dimensionless. */
  readonly unitSymbol: string;
  /** Power of ten the mantissa was scaled by: a multiple of 3, or the true exponent when
   * the value is outside the prefix range and falls back to exponent notation. */
  readonly exponent: number;
}

const PREFIX_BY_EXPONENT: ReadonlyMap<number, string> = new Map(
  SI_PREFIXES.map((prefix) => [prefix.exponent, prefix.symbol]),
);

/**
 * Fixed-point rendering at a given number of significant figures, never exponential.
 * `toPrecision` would give `1.50e+3` for 1500 at 3 figures, which is not a readout.
 */
function toFixedSignificant(value: number, significantFigures: number): string {
  if (value === 0) return (0).toFixed(Math.max(0, significantFigures - 1));

  const magnitude = Math.floor(Math.log10(Math.abs(value)));
  const decimals = Math.max(0, significantFigures - 1 - magnitude);
  return value.toFixed(decimals);
}

function join(mantissa: string, prefix: string, unitSymbol: string, includeUnit: boolean): string {
  const suffix = `${prefix}${includeUnit ? unitSymbol : ''}`;
  return suffix === '' ? mantissa : `${mantissa} ${suffix}`;
}

export function formatQuantity(q: Quantity, options: FormatOptions = {}): FormattedQuantity {
  const significantFigures = options.significantFigures ?? 3;
  const includeUnit = options.includeUnit ?? true;
  const placeholder = options.nonFinitePlaceholder ?? '—';
  const unitSymbol = q.unit.symbol;

  if (!Number.isFinite(q.value)) {
    return { text: placeholder, mantissa: placeholder, prefix: '', unitSymbol, exponent: 0 };
  }

  // A count is whole, and every digit of it is significant: three figures of a fan-out of 4321
  // would be a different number of gates. One that is not whole is not a count, and is shown
  // as the ratio it is rather than rounded into one (ADR 0022).
  if (q.unit.id === COUNT.id && Number.isInteger(q.value)) {
    const mantissa = q.value.toFixed(0);
    return { text: mantissa, mantissa, prefix: '', unitSymbol, exponent: 0 };
  }

  // A ratio is never "500 m", and a temperature is never "25 m°C".
  if (!q.unit.allowsSiPrefix) {
    const rounded = Number(q.value.toPrecision(significantFigures));
    const mantissa = toFixedSignificant(rounded, significantFigures);
    return {
      text: join(mantissa, '', unitSymbol, includeUnit),
      mantissa,
      prefix: '',
      unitSymbol,
      exponent: 0,
    };
  }

  if (q.value === 0) {
    const mantissa = toFixedSignificant(0, significantFigures);
    return {
      text: join(mantissa, '', unitSymbol, includeUnit),
      mantissa,
      prefix: '',
      unitSymbol,
      exponent: 0,
    };
  }

  const magnitude = Math.floor(Math.log10(Math.abs(q.value)));
  let exponent = Math.floor(magnitude / 3) * 3;
  let scaled = Number((q.value / 10 ** exponent).toPrecision(significantFigures));

  // Rounding can push the mantissa over a decade — 999.9 Ω at 3 figures is 1.00 kΩ, not
  // "1000 Ω". Re-derive from the rounded value rather than the original.
  if (Math.abs(scaled) >= 1000) {
    exponent += 3;
    scaled /= 1000;
  }

  if (exponent > MAX_PREFIX_EXPONENT || exponent < MIN_PREFIX_EXPONENT) {
    // Outside the prefix table there is no recognisable name, so fall back to scientific
    // notation rather than inventing one.
    const [mantissa = '', exponentText = '0'] = q.value
      .toExponential(significantFigures - 1)
      .split('e');
    const text = `${mantissa}e${exponentText.replace('+', '')}`;
    return {
      text: includeUnit && unitSymbol !== '' ? `${text} ${unitSymbol}` : text,
      mantissa,
      prefix: '',
      unitSymbol,
      exponent: Number(exponentText),
    };
  }

  const prefix = PREFIX_BY_EXPONENT.get(exponent) ?? '';
  const mantissa = toFixedSignificant(scaled, significantFigures);

  return {
    text: join(mantissa, prefix, unitSymbol, includeUnit),
    mantissa,
    prefix,
    unitSymbol,
    exponent,
  };
}

/** Convenience wrapper returning only `text`. */
export function formatQuantityText(q: Quantity, options: FormatOptions = {}): string {
  return formatQuantity(q, options).text;
}
