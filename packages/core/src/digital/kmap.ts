import { MAX_VARIABLES } from './boolean.js';
import type { Implicant } from './minimise.js';

/**
 * Karnaugh-map geometry: where each truth-table row sits, and which rectangles a group draws as.
 *
 * The map is only arithmetic on row indices. Keeping it here, rather than in the component,
 * means the cell a student clicks and the group the minimiser reports are guaranteed to agree.
 */

/**
 * The reflected binary Gray code: neighbours differ in one bit, and so do the ends. That is the
 * whole trick of a K-map — adjacent cells differ in one variable, edges included.
 */
export function grayCode(bitCount: number): readonly number[] {
  if (!Number.isInteger(bitCount) || bitCount < 0 || bitCount > 16) {
    throw new RangeError(`A Gray code of ${bitCount} bits is not supported (0..16).`);
  }
  return Array.from({ length: 1 << bitCount }, (_, i) => i ^ (i >> 1));
}

export interface KmapLayout {
  readonly variables: readonly string[];
  /** n=1: [], n=2: [A], n=3: [A], n=4: [A,B]. */
  readonly rowVariables: readonly string[];
  /** n=1: [A], n=2: [B], n=3: [B,C], n=4: [C,D]. */
  readonly columnVariables: readonly string[];
  /** Gray order over the row variables. */
  readonly rowCodes: readonly number[];
  readonly columnCodes: readonly number[];
  /** cells[r][c] = row index into outputs. */
  readonly cells: readonly (readonly number[])[];
}

/**
 * The leading variables label the rows, the rest the columns, with the columns taking the extra
 * one when n is odd — the 2×4 map of three variables, as the course draws it.
 */
export function kmapLayout(variables: readonly string[]): KmapLayout {
  const n = variables.length;
  if (n < 1 || n > MAX_VARIABLES) {
    throw new RangeError(`A K-map takes 1 to ${MAX_VARIABLES} variables, not ${n}.`);
  }
  const rowBits = n >> 1;
  const columnBits = n - rowBits;
  const rowCodes = grayCode(rowBits);
  const columnCodes = grayCode(columnBits);
  return {
    variables: [...variables],
    rowVariables: variables.slice(0, rowBits),
    columnVariables: variables.slice(rowBits),
    rowCodes,
    columnCodes,
    cells: rowCodes.map((rowCode) =>
      columnCodes.map((columnCode) => (rowCode << columnBits) | columnCode),
    ),
  };
}

export interface KmapRectangle {
  readonly row: number;
  readonly column: number;
  readonly rows: number;
  readonly columns: number;
}

/** The positions along one axis whose code agrees with the cube on that axis's bits. */
function positions(codes: readonly number[], value: number, mask: number): readonly number[] {
  return codes.flatMap((code, i) => ((code & ~mask) === value ? [i] : []));
}

interface Run {
  start: number;
  length: number;
}

/** Consecutive positions become one run; a set that wraps the edge becomes two. */
function runs(sorted: readonly number[]): readonly Run[] {
  const result: Run[] = [];
  for (const position of sorted) {
    const last = result[result.length - 1];
    if (last !== undefined && last.start + last.length === position) last.length++;
    else result.push({ start: position, length: 1 });
  }
  return result;
}

/**
 * The cells an implicant covers, as 1–4 non-wrapping rectangles. A cube is a product of a row
 * set and a column set, and in Gray order each set is one cyclic interval; an interval that
 * wraps an edge is split there, so the four-corner group of four variables is four 1×1 boxes.
 */
export function implicantRectangles(
  implicant: Implicant,
  layout: KmapLayout,
): readonly KmapRectangle[] {
  const n = layout.variables.length;
  const outside = ~((1 << n) - 1);
  const { value, mask } = implicant;
  if (
    !Number.isInteger(value) ||
    !Number.isInteger(mask) ||
    ((value | mask) & outside) !== 0 ||
    (value & mask) !== 0
  ) {
    throw new RangeError(`{ value: ${value}, mask: ${mask} } is not a cube over ${n} variables.`);
  }

  const columnBits = layout.columnVariables.length;
  const columnField = (1 << columnBits) - 1;
  const rowRuns = runs(positions(layout.rowCodes, value >> columnBits, mask >> columnBits));
  const columnRuns = runs(positions(layout.columnCodes, value & columnField, mask & columnField));
  return rowRuns.flatMap((rowRun) =>
    columnRuns.map((columnRun) => ({
      row: rowRun.start,
      column: columnRun.start,
      rows: rowRun.length,
      columns: columnRun.length,
    })),
  );
}
