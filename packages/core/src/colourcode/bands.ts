/**
 * IEC 60062 resistor colour code.
 *
 * This is a lookup, not a formula, so it is deliberately not a `Relation`: there is nothing
 * to rearrange and nothing to solve in any direction. It lives in core anyway, because the
 * band table is domain knowledge and the UI's job is to draw stripes, not to know that a
 * violet multiplier means ten million.
 *
 * `hex` is here because the band colours are the one place in Bench where a colour IS the
 * data — see ADR 0010, which is why the interface itself is achromatic.
 */

export type BandColour =
  | 'black'
  | 'brown'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'violet'
  | 'grey'
  | 'white'
  | 'gold'
  | 'silver'
  | 'none';

export interface BandColourSpec {
  readonly id: BandColour;
  /** The printed colour, for drawing the band. */
  readonly hex: string;
  /** Present when the colour can be a significant digit. */
  readonly digit?: number;
  /** Present when the colour can be a multiplier. */
  readonly multiplier?: number;
  /** Present when the colour can be a tolerance band. */
  readonly tolerancePercent?: number;
}

export const BAND_COLOURS: readonly BandColourSpec[] = [
  { id: 'black', hex: '#1A1A1A', digit: 0, multiplier: 1 },
  { id: 'brown', hex: '#8B5A2B', digit: 1, multiplier: 10, tolerancePercent: 1 },
  { id: 'red', hex: '#C1272D', digit: 2, multiplier: 100, tolerancePercent: 2 },
  { id: 'orange', hex: '#E07B26', digit: 3, multiplier: 1e3 },
  { id: 'yellow', hex: '#EFC93B', digit: 4, multiplier: 1e4 },
  { id: 'green', hex: '#3F8F44', digit: 5, multiplier: 1e5, tolerancePercent: 0.5 },
  { id: 'blue', hex: '#2D6CB5', digit: 6, multiplier: 1e6, tolerancePercent: 0.25 },
  { id: 'violet', hex: '#7A4E9E', digit: 7, multiplier: 1e7, tolerancePercent: 0.1 },
  { id: 'grey', hex: '#8A8A8A', digit: 8, multiplier: 1e8, tolerancePercent: 0.05 },
  { id: 'white', hex: '#F2F2F2', digit: 9, multiplier: 1e9 },
  { id: 'gold', hex: '#C9A227', multiplier: 0.1, tolerancePercent: 5 },
  { id: 'silver', hex: '#B8B8C0', multiplier: 0.01, tolerancePercent: 10 },
  { id: 'none', hex: 'transparent', tolerancePercent: 20 },
];

const BY_ID = new Map<BandColour, BandColourSpec>(BAND_COLOURS.map((spec) => [spec.id, spec]));

export function bandColour(id: BandColour): BandColourSpec {
  const spec = BY_ID.get(id);
  if (!spec) throw new RangeError(`"${id}" is not a resistor band colour.`);
  return spec;
}

export const DIGIT_COLOURS: readonly BandColourSpec[] = BAND_COLOURS.filter(
  (spec) => spec.digit !== undefined,
);
export const MULTIPLIER_COLOURS: readonly BandColourSpec[] = BAND_COLOURS.filter(
  (spec) => spec.multiplier !== undefined,
);
export const TOLERANCE_COLOURS: readonly BandColourSpec[] = BAND_COLOURS.filter(
  (spec) => spec.tolerancePercent !== undefined,
);
