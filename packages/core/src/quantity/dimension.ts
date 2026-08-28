/**
 * Physical dimensions as exponent vectors over the SI base quantities that Bench needs.
 *
 * Only five of the seven SI base dimensions appear, because nothing in this project is
 * measured in moles or candela. The order is fixed and load-bearing: every helper below
 * indexes positionally.
 *
 * Dimensional analysis is what makes `V / A` yield Ω without a lookup table of every
 * pairing, and what makes `V + A` impossible to express by accident.
 */

export type Dimension = readonly [
  mass: number,
  length: number,
  time: number,
  current: number,
  temperature: number,
];

export const DIMENSIONLESS: Dimension = [0, 0, 0, 0, 0];

/** Stable string form, used as a Map key for reverse lookup and in error messages. */
export function dimensionKey(dimension: Dimension): string {
  return dimension.join(',');
}

export function dimensionsEqual(a: Dimension, b: Dimension): boolean {
  return a.every((exponent, index) => exponent === b[index]);
}

export function multiplyDimensions(a: Dimension, b: Dimension): Dimension {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3], a[4] + b[4]];
}

export function divideDimensions(a: Dimension, b: Dimension): Dimension {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3], a[4] - b[4]];
}

export function isDimensionless(dimension: Dimension): boolean {
  return dimensionsEqual(dimension, DIMENSIONLESS);
}

/** Human-readable form for error messages, e.g. `M·L^2·T^-3·I^-1` for volts. */
export function formatDimension(dimension: Dimension): string {
  const symbols = ['M', 'L', 'T', 'I', 'Θ'] as const;
  const parts = dimension
    .map((exponent, index) => {
      if (exponent === 0) return null;
      const symbol = symbols[index];
      return exponent === 1 ? symbol : `${symbol}^${exponent}`;
    })
    .filter((part): part is string => part !== null);

  return parts.length === 0 ? '1' : parts.join('·');
}
