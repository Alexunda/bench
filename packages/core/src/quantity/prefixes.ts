/**
 * SI prefixes, shared by the parser and the formatter so the two can never disagree.
 *
 * Case is significant and unforgiving: `M` is mega and `m` is milli, a factor of 10^9 apart.
 * `µ` (U+00B5 micro sign), `μ` (U+03BC Greek mu) and `u` all mean micro, because datasheets,
 * keyboards and copy-paste each produce a different one.
 */

export interface SiPrefix {
  readonly symbol: string;
  readonly exponent: number;
}

/**
 * Prefixes the formatter emits, descending. The range is deliberately yocto..yotta:
 * the 2022 additions are excluded because `R` (ronna) collides with resistor notation and
 * nothing in electronics reaches 10^27 anyway. Values outside this range fall back to
 * exponent notation rather than growing the table.
 */
export const SI_PREFIXES: readonly SiPrefix[] = [
  { symbol: 'Y', exponent: 24 },
  { symbol: 'Z', exponent: 21 },
  { symbol: 'E', exponent: 18 },
  { symbol: 'P', exponent: 15 },
  { symbol: 'T', exponent: 12 },
  { symbol: 'G', exponent: 9 },
  { symbol: 'M', exponent: 6 },
  { symbol: 'k', exponent: 3 },
  { symbol: '', exponent: 0 },
  { symbol: 'm', exponent: -3 },
  { symbol: 'µ', exponent: -6 },
  { symbol: 'n', exponent: -9 },
  { symbol: 'p', exponent: -12 },
  { symbol: 'f', exponent: -15 },
  { symbol: 'a', exponent: -18 },
  { symbol: 'z', exponent: -21 },
  { symbol: 'y', exponent: -24 },
];

/** Largest and smallest exponents the formatter will express as a prefix. */
export const MAX_PREFIX_EXPONENT = 24;
export const MIN_PREFIX_EXPONENT = -24;

/**
 * Prefixes the parser accepts, including spelling variants the formatter never emits.
 *
 * `R` is absent here on purpose. In the SI table `R` is ronna (10^27), but in electronics
 * `R` is the decimal point in resistor notation — `4R7` is 4.7 Ω, not 4.7 × 10^27 Ω.
 * R-notation wins, because this is an electronics tool. See ADR 0004.
 */
export const PARSE_PREFIXES: ReadonlyMap<string, number> = new Map([
  ['Y', 24],
  ['Z', 21],
  ['E', 18],
  ['P', 15],
  ['T', 12],
  ['G', 9],
  ['M', 6],
  ['k', 3],
  ['m', -3],
  ['µ', -6],
  ['μ', -6],
  ['u', -6],
  ['n', -9],
  ['p', -12],
  ['f', -15],
  ['a', -18],
  ['z', -21],
  ['y', -24],
]);
