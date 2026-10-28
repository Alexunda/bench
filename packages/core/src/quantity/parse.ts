import { dimensionsEqual } from './dimension.js';
import { PARSE_PREFIXES } from './prefixes.js';
import { type Quantity, quantity } from './quantity.js';
import {
  AMPERE,
  AMPERE_HOUR,
  COULOMB,
  DEGREE,
  DEGREE_CELSIUS,
  FARAD,
  HENRY,
  HERTZ,
  HOUR,
  JOULE,
  KELVIN,
  KELVIN_PER_WATT,
  OHM,
  PERCENT,
  RATIO,
  SECOND,
  SQUARE_METRE,
  SQUARE_MILLIMETRE,
  type Unit,
  VOLT,
  WATT,
  WATT_HOUR,
} from './units.js';

/**
 * Engineering-notation input parsing.
 *
 * The field must accept what an engineer actually types, not what a form expects:
 * `4k7`, `2u2`, `220n`, `1M5`, `3.3k`, `10 mA`, `0.001`, `1e-3`, `1R2`, `47R`, `R47`,
 * and comma decimals, because a Danish keyboard produces `,`.
 *
 * Bad input is normal here, so this returns a result rather than throwing.
 */

export type ParseErrorCode =
  | 'empty'
  | 'unparseable'
  | 'unknown-unit'
  | 'multiple-decimal-separators'
  | 'not-finite'
  | 'unit-mismatch';

export interface ParseError {
  readonly code: ParseErrorCode;
  readonly input: string;
  /** Locale key for the user-facing message. Components must not use `detail` as copy. */
  readonly messageKey: string;
  /** Developer-facing detail, English, never rendered to the user. */
  readonly detail: string;
}

export type ParseResult =
  | { readonly ok: true; readonly quantity: Quantity }
  | { readonly ok: false; readonly error: ParseError };

export interface ParseOptions {
  /**
   * Unit assumed when the input carries none — the field already knows it wants ohms.
   * Also the unit that enables bare R-notation and bare prefixes.
   */
  readonly defaultUnit?: Unit;
  /** When set, a parsed unit of a different dimension is rejected as `unit-mismatch`. */
  readonly expectedUnit?: Unit;
}

const MESSAGE_KEYS: Record<ParseErrorCode, string> = {
  empty: 'parse.empty',
  unparseable: 'parse.unparseable',
  'unknown-unit': 'parse.unknownUnit',
  'multiple-decimal-separators': 'parse.multipleDecimalSeparators',
  'not-finite': 'parse.notFinite',
  'unit-mismatch': 'parse.unitMismatch',
};

function fail(code: ParseErrorCode, input: string, detail: string): ParseResult {
  return { ok: false, error: { code, input, messageKey: MESSAGE_KEYS[code], detail } };
}

/** Exact symbols. Single letters are case-sensitive: `m` is milli, `M` is mega. */
const UNITS_BY_SYMBOL: ReadonlyMap<string, Unit> = new Map([
  ['V', VOLT],
  ['A', AMPERE],
  ['Ω', OHM],
  ['R', OHM],
  ['W', WATT],
  ['F', FARAD],
  ['H', HENRY],
  ['Hz', HERTZ],
  ['s', SECOND],
  ['C', COULOMB],
  ['K', KELVIN],
  ['°C', DEGREE_CELSIUS],
  ['K/W', KELVIN_PER_WATT],
  ['J', JOULE],
  ['Ah', AMPERE_HOUR],
  ['Wh', WATT_HOUR],
  ['h', HOUR],
  ['mm²', SQUARE_MILLIMETRE],
  ['m²', SQUARE_METRE],
  // A percentage is a number somebody types: a drop budget, a duty cycle, an answer in the
  // practice mode. It is unambiguous — no prefix, no collision with another symbol.
  ['%', PERCENT],
  // A phase angle. `°C` is matched whole before this is tried, so the two never collide.
  ['°', DEGREE],
]);

/*
 * `m` is deliberately absent: it has meant the milli prefix since Phase 1, and `500m` in a
 * current field must stay 500 mA. A length field supplies METRE as its `defaultUnit`, so a
 * bare number still lands in metres.
 */

/** Spelled-out forms. Only applied to multi-character text, so `f` stays femto. */
const UNIT_ALIASES: ReadonlyMap<string, Unit> = new Map([
  ['ohm', OHM],
  ['ohms', OHM],
  ['hz', HERTZ],
  ['sec', SECOND],
  ['degc', DEGREE_CELSIUS],
  ['°c', DEGREE_CELSIUS],
  ['celsius', DEGREE_CELSIUS],
  ['deg', DEGREE],
]);

function lookupUnit(text: string): Unit | undefined {
  const exact = UNITS_BY_SYMBOL.get(text);
  if (exact) return exact;
  return text.length > 1 ? UNIT_ALIASES.get(text.toLowerCase()) : undefined;
}

/**
 * Whitespace variants that arrive from datasheets and copy-paste, plus the two characters
 * that have a visually identical but differently-encoded twin.
 */
function normalise(raw: string): string {
  return (
    raw
      // NBSP, the en/em quad family, narrow NBSP, medium mathematical space, ideographic space.
      .replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
      // U+2212 MINUS SIGN, which is what a PDF or a spreadsheet pastes instead of a hyphen.
      .replace(/\u2212/g, '-')
      // U+2126 OHM SIGN is deprecated in favour of U+03A9 GREEK CAPITAL LETTER OMEGA, but
      // both still arrive from datasheets and they render identically.
      .replace(/\u2126/g, '\u03A9')
      .trim()
  );
}

/**
 * Separators legal in infix (RKM) notation, where the letter stands in for the decimal
 * point: `4k7`. `e`/`E` are excluded so exponent notation always wins, and uppercase `K`
 * is accepted as kilo here only — standalone `K` is kelvin.
 */
function infixExponent(separator: string): number | undefined {
  if (separator === 'e' || separator === 'E') return undefined;
  if (separator === 'K') return 3;
  return PARSE_PREFIXES.get(separator);
}

const INFIX = /^(\d*)([A-Za-zµμ])(\d+)(.*)$/;
const STANDARD = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*(.*)$/;
// The solidus is allowed only so compound symbols like `K/W` reach the unit table;
// a stray one still fails, because the digits either side are not letters.
const LETTERS_ONLY = /^[A-Za-zµμΩ°%/·²]*$/;
const DANGLING_EXPONENT = /^[eE][+-]?$/;

interface Magnitude {
  readonly mantissa: number;
  readonly tail: string;
}

export function parseQuantity(input: string, options: ParseOptions = {}): ParseResult {
  const normalised = normalise(input);
  if (normalised === '') {
    return fail('empty', input, 'no input');
  }

  // Percent binds to the whole value, and forces a dimensionless result regardless of
  // what unit the field would otherwise assume.
  const isPercent = normalised.endsWith('%');
  const withoutPercent = (isPercent ? normalised.slice(0, -1) : normalised).trim();
  if (withoutPercent === '') {
    return fail('unparseable', input, 'percent sign with no number');
  }

  // A comma is always a decimal separator here, never a thousands separator, so a second
  // separator of either kind is ambiguous rather than merely redundant.
  if ((withoutPercent.match(/[.,]/g) ?? []).length > 1) {
    return fail(
      'multiple-decimal-separators',
      input,
      `more than one decimal separator in "${withoutPercent}"`,
    );
  }

  const dotted = withoutPercent.replace(/,/g, '.');
  const signMatch = /^([+-])?(.*)$/.exec(dotted);
  const sign = signMatch?.[1] === '-' ? -1 : 1;
  const body = signMatch?.[2] ?? '';

  const parsed = parseInfix(body) ?? parseStandard(body);
  if (parsed === undefined) {
    return fail('unparseable', input, `cannot read a number from "${body}"`);
  }
  if (typeof parsed === 'string') {
    return fail('unparseable', input, parsed);
  }

  const resolved = resolveTail(parsed.tail, isPercent, options.defaultUnit);
  if (typeof resolved === 'string') {
    return fail(
      resolved === 'unparseable-tail' ? 'unparseable' : 'unknown-unit',
      input,
      `unrecognised unit "${parsed.tail}"`,
    );
  }

  const value = sign * parsed.mantissa * 10 ** resolved.exponent * (isPercent ? 0.01 : 1);
  if (!Number.isFinite(value)) {
    return fail('not-finite', input, `"${input}" is out of range`);
  }

  if (
    options.expectedUnit &&
    !dimensionsEqual(resolved.unit.dimension, options.expectedUnit.dimension)
  ) {
    return fail(
      'unit-mismatch',
      input,
      `expected a quantity in ${options.expectedUnit.symbol}, got ${resolved.unit.symbol}`,
    );
  }

  return { ok: true, quantity: quantity(value, resolved.unit) };
}

/** `4k7`, `1R2`, `R47`. Returns undefined when the shape does not apply at all. */
function parseInfix(body: string): Magnitude | string | undefined {
  const match = INFIX.exec(body);
  if (!match) return undefined;

  const [, whole = '', separator = '', fraction = '', tail = ''] = match;

  if (separator === 'R') {
    // R is both the separator and the implied unit, so a second unit is contradictory.
    if (tail !== '') return 'R-notation cannot carry another unit';
    return { mantissa: Number(`${whole === '' ? '0' : whole}.${fraction}`), tail: 'R' };
  }

  const exponent = infixExponent(separator);
  if (exponent === undefined) return undefined;
  if (whole === '') return undefined;

  if (tail !== '' && lookupUnit(tail) === undefined) {
    return `"${tail}" is not a unit, so "${body}" has two prefixes`;
  }

  return { mantissa: Number(`${whole}.${fraction}`) * 10 ** exponent, tail };
}

/** `3.3k`, `10 mA`, `1e-3`, `220n`, `5`. */
function parseStandard(body: string): Magnitude | string | undefined {
  const match = STANDARD.exec(body);
  if (!match) return undefined;

  const [, digits = '', exponentPart, tail = ''] = match;

  if (DANGLING_EXPONENT.test(tail)) {
    return `"${body}" ends in an exponent marker with no exponent`;
  }
  if (!LETTERS_ONLY.test(tail)) {
    return `"${tail}" is not a unit`;
  }

  const mantissa = Number(digits) * (exponentPart ? 10 ** Number(exponentPart.slice(1)) : 1);
  return { mantissa, tail };
}

interface ResolvedUnit {
  readonly unit: Unit;
  readonly exponent: number;
}

/**
 * Splits a trailing letter run into an optional SI prefix and a unit. The whole run is
 * tried as a unit first, so `Hz` is hertz rather than hecto-something and `mH` is not.
 */
function resolveTail(
  tail: string,
  isPercent: boolean,
  defaultUnit: Unit | undefined,
): ResolvedUnit | string {
  const fallback = isPercent ? RATIO : (defaultUnit ?? RATIO);

  if (tail === '') return { unit: fallback, exponent: 0 };

  const whole = lookupUnit(tail);
  if (whole) return { unit: whole, exponent: 0 };

  const first = tail.slice(0, 1);
  const prefixExponent = PARSE_PREFIXES.get(first);
  if (prefixExponent === undefined) return 'unknown-unit';

  const remainder = tail.slice(1);
  if (remainder === '') return { unit: fallback, exponent: prefixExponent };

  const unit = lookupUnit(remainder);
  if (!unit) return 'unknown-unit';

  return { unit, exponent: prefixExponent };
}
