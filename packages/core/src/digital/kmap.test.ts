import { describe, expect, it } from 'vitest';

import { implicantCovers, type Implicant } from './minimise.js';
import { grayCode, implicantRectangles, type KmapLayout, kmapLayout } from './kmap.js';

const ABCD = ['A', 'B', 'C', 'D'];

const differsInOneBit = (a: number, b: number): boolean => {
  const difference = a ^ b;
  return difference !== 0 && (difference & (difference - 1)) === 0;
};

/** Every cube over n variables: each variable is 0, 1 or eliminated. */
function everyImplicant(n: number): Implicant[] {
  const full = (1 << n) - 1;
  const cubes: Implicant[] = [];
  for (let mask = 0; mask <= full; mask++) {
    for (let value = 0; value <= full; value++) {
      if ((value & mask) === 0) cubes.push({ value, mask });
    }
  }
  return cubes;
}

const cellKey = (row: number, column: number): string => `${row},${column}`;

describe('Gray code', () => {
  it.each([
    { bits: 0, code: [0] },
    { bits: 1, code: [0, 1] },
    { bits: 2, code: [0, 1, 3, 2] },
    { bits: 3, code: [0, 1, 3, 2, 6, 7, 5, 4] },
  ])('of $bits bits is $code', ({ bits, code }) => {
    expect(grayCode(bits)).toEqual(code);
  });

  it.each([1, 2, 3, 4])('of %i bits changes one bit per step, wrapping included', (bits) => {
    const code = grayCode(bits);
    expect(new Set(code).size).toBe(1 << bits);
    code.forEach((value, i) => {
      expect(differsInOneBit(value, code[(i + 1) % code.length]!)).toBe(true);
    });
  });

  it.each([-1, 1.5, 17])('throws on %d bits', (bits) => {
    expect(() => grayCode(bits)).toThrow(RangeError);
  });
});

describe('K-map layout', () => {
  it.each([
    { n: 1, rows: [], columns: ['A'] },
    { n: 2, rows: ['A'], columns: ['B'] },
    { n: 3, rows: ['A'], columns: ['B', 'C'] },
    { n: 4, rows: ['A', 'B'], columns: ['C', 'D'] },
  ])(
    'puts $rows on the rows and $columns on the columns for $n variables',
    ({ n, rows, columns }) => {
      const layout = kmapLayout(ABCD.slice(0, n));
      expect(layout.variables).toEqual(ABCD.slice(0, n));
      expect(layout.rowVariables).toEqual(rows);
      expect(layout.columnVariables).toEqual(columns);
      expect(layout.rowCodes).toEqual(grayCode(rows.length));
      expect(layout.columnCodes).toEqual(grayCode(columns.length));
    },
  );

  it('places the four-variable map as the course draws it', () => {
    expect(kmapLayout(ABCD).cells).toEqual([
      [0, 1, 3, 2],
      [4, 5, 7, 6],
      [12, 13, 15, 14],
      [8, 9, 11, 10],
    ]);
    expect(kmapLayout(['A']).cells).toEqual([[0, 1]]);
    expect(kmapLayout(['A', 'B', 'C']).cells).toEqual([
      [0, 1, 3, 2],
      [4, 5, 7, 6],
    ]);
  });

  it.each([1, 2, 3, 4])(
    'with %i variables holds every row once, and neighbours differ in one variable',
    (n) => {
      const { cells } = kmapLayout(ABCD.slice(0, n));
      expect(cells.flat().sort((a, b) => a - b)).toEqual(
        Array.from({ length: 1 << n }, (_, row) => row),
      );
      const height = cells.length;
      const width = cells[0]!.length;
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          const here = cells[r]![c]!;
          if (width > 1) expect(differsInOneBit(here, cells[r]![(c + 1) % width]!)).toBe(true);
          if (height > 1) expect(differsInOneBit(here, cells[(r + 1) % height]![c]!)).toBe(true);
        }
      }
    },
  );

  it('throws on no variables or more than four', () => {
    expect(() => kmapLayout([])).toThrow(RangeError);
    expect(() => kmapLayout(['A', 'B', 'C', 'D', 'E'])).toThrow(RangeError);
  });
});

describe('implicant rectangles', () => {
  function coveredCells(layout: KmapLayout, implicant: Implicant): Set<string> {
    const cells = new Set<string>();
    layout.cells.forEach((row, r) =>
      row.forEach((index, c) => {
        if (implicantCovers(implicant, index)) cells.add(cellKey(r, c));
      }),
    );
    return cells;
  }

  it.each([1, 2, 3, 4])(
    'cover exactly the cells of every implicant of %i variables, without overlap',
    (n) => {
      const layout = kmapLayout(ABCD.slice(0, n));
      for (const implicant of everyImplicant(n)) {
        const rectangles = implicantRectangles(implicant, layout);
        expect(rectangles.length).toBeGreaterThanOrEqual(1);
        expect(rectangles.length).toBeLessThanOrEqual(4);

        const drawn: string[] = [];
        for (const { row, column, rows, columns } of rectangles) {
          expect(row + rows).toBeLessThanOrEqual(layout.rowCodes.length);
          expect(column + columns).toBeLessThanOrEqual(layout.columnCodes.length);
          for (let r = row; r < row + rows; r++) {
            for (let c = column; c < column + columns; c++) drawn.push(cellKey(r, c));
          }
        }
        const expected = coveredCells(layout, implicant);
        expect(drawn.length, `${implicant.value}/${implicant.mask} overlaps`).toBe(
          new Set(drawn).size,
        );
        expect(new Set(drawn)).toEqual(expected);
      }
    },
  );

  it('splits the four-corner group of four variables into four single cells', () => {
    // B'D': A and C eliminated, B = 0, D = 0.
    const corners = implicantRectangles({ value: 0b0000, mask: 0b1010 }, kmapLayout(ABCD));
    expect(corners).toEqual([
      { row: 0, column: 0, rows: 1, columns: 1 },
      { row: 0, column: 3, rows: 1, columns: 1 },
      { row: 3, column: 0, rows: 1, columns: 1 },
      { row: 3, column: 3, rows: 1, columns: 1 },
    ]);
  });

  it('splits a group that wraps the side edge of a three-variable map', () => {
    // C': the first and last columns.
    expect(implicantRectangles({ value: 0, mask: 0b110 }, kmapLayout(['A', 'B', 'C']))).toEqual([
      { row: 0, column: 0, rows: 2, columns: 1 },
      { row: 0, column: 3, rows: 2, columns: 1 },
    ]);
  });

  it('draws the whole map as one rectangle and a minterm as one cell', () => {
    const layout = kmapLayout(ABCD);
    expect(implicantRectangles({ value: 0, mask: 0b1111 }, layout)).toEqual([
      { row: 0, column: 0, rows: 4, columns: 4 },
    ]);
    expect(implicantRectangles({ value: 13, mask: 0 }, layout)).toEqual([
      { row: 2, column: 1, rows: 1, columns: 1 },
    ]);
  });

  it.each([
    { implicant: { value: 8, mask: 0 }, why: 'a value bit past the last variable' },
    { implicant: { value: 0, mask: 8 }, why: 'a mask bit past the last variable' },
    { implicant: { value: 1, mask: 1 }, why: 'a value bit that is also masked' },
    { implicant: { value: 0.5, mask: 0 }, why: 'a fractional value' },
    { implicant: { value: 0, mask: 0.5 }, why: 'a fractional mask' },
  ])('throws on $why', ({ implicant }) => {
    expect(() => implicantRectangles(implicant, kmapLayout(['A', 'B', 'C']))).toThrow(RangeError);
  });
});
