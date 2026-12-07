import { describe, expect, it } from 'vitest';

import { createRng } from '../sim/rng.js';
import {
  type BooleanFunction,
  type Expression,
  expressionText,
  fromMinterms,
  mintermsOf,
  truthTableOf,
  type TruthValue,
} from './boolean.js';
import {
  type Implicant,
  implicantCovers,
  minimalProduct,
  minimalSum,
  primeImplicants,
  productLiterals,
  productOfSums,
  sumLiterals,
  sumOfProducts,
} from './minimise.js';

const ABC = ['A', 'B', 'C'];
const ABCD = ['A', 'B', 'C', 'D'];

const popcount = (bits: number): number => bits.toString(2).replaceAll('0', '').length;
const literalCount = (terms: readonly Implicant[], n: number): number =>
  terms.reduce((sum, term) => sum + n - popcount(term.mask), 0);
const keyOf = (implicant: Implicant): string => `${implicant.value}/${implicant.mask}`;

/** Every outputs vector over n variables with values drawn from `values`, in counting order. */
function everyFunction(variables: readonly string[], values: readonly TruthValue[]) {
  const rows = 1 << variables.length;
  const functions: BooleanFunction[] = [];
  for (let code = 0; code < values.length ** rows; code++) {
    let rest = code;
    const outputs = Array.from({ length: rows }, () => {
      const value = values[rest % values.length]!;
      rest = Math.floor(rest / values.length);
      return value;
    });
    functions.push({ variables, outputs });
  }
  return functions;
}

/** A seeded sample of 4-variable functions, roughly 40% ones, 40% zeros, 20% don't-cares. */
function sampleFunctions(seed: number, count: number): BooleanFunction[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => ({
    variables: ABCD,
    outputs: Array.from({ length: 16 }, (): TruthValue => {
      const roll = rng.next();
      return roll < 0.4 ? 1 : roll < 0.8 ? 0 : 'x';
    }),
  }));
}

const ALL_THREE = everyFunction(ABC, [0, 1]);
const ALL_THREE_WITH_DONT_CARES = everyFunction(ABC, [0, 1, 'x']);
const SAMPLE_FOUR = sampleFunctions(2138, 1500);

/** True when the expression matches f on every row f cares about. */
function agreesOnCareRows(f: BooleanFunction, expression: Expression): boolean {
  const computed = truthTableOf(expression, f.variables).outputs;
  return f.outputs.every((value, row) => value === 'x' || computed[row] === value);
}

/** The prime implicants by definition, from all 3^n cubes, to check Quine–McCluskey against. */
function primesByDefinition(f: BooleanFunction): readonly Implicant[] {
  const n = f.variables.length;
  const full = (1 << n) - 1;
  const isImplicant = (cube: Implicant): boolean =>
    f.outputs.every((value, row) => value !== 0 || !implicantCovers(cube, row));
  const cubes: Implicant[] = [];
  for (let mask = 0; mask <= full; mask++) {
    for (let value = 0; value <= full; value++) {
      if ((value & mask) === 0) cubes.push({ value, mask });
    }
  }
  return cubes.filter(
    (cube) =>
      isImplicant(cube) &&
      mintermsOf(f).some((row) => implicantCovers(cube, row)) &&
      Array.from({ length: n }, (_, k) => 1 << k).every(
        (bit) =>
          (cube.mask & bit) !== 0 ||
          !isImplicant({ value: cube.value & ~bit, mask: cube.mask | bit }),
      ),
  );
}

/** Every subset of `size` primes, as a callback, so nothing is materialised. */
function forEachSubset(
  primes: readonly Implicant[],
  size: number,
  visit: (subset: readonly Implicant[]) => void,
): void {
  const chosen: Implicant[] = [];
  const recurse = (start: number): void => {
    if (chosen.length === size) {
      visit(chosen);
      return;
    }
    for (let i = start; i <= primes.length - (size - chosen.length); i++) {
      chosen.push(primes[i]!);
      recurse(i + 1);
      chosen.pop();
    }
  };
  recurse(0);
}

/**
 * The fewest terms of any cover, and the fewest literals among covers of that size, by trying
 * every subset of primes of the two sizes that matter: no subset one smaller may cover, and no
 * subset of the same size may use fewer literals. Restricting to primes loses nothing, because
 * growing a term to a prime never adds a term or a literal.
 */
function checkMinimal(f: BooleanFunction, terms: readonly Implicant[]): void {
  const n = f.variables.length;
  const ones = mintermsOf(f);
  const primes = primeImplicants(f);
  const covers = (subset: readonly Implicant[]): boolean =>
    ones.every((row) => subset.some((term) => implicantCovers(term, row)));

  if (terms.length > 0) {
    forEachSubset(primes, terms.length - 1, (subset) => {
      expect(covers(subset), `${f.outputs.join('')}: a smaller cover exists`).toBe(false);
    });
  }
  let fewestLiterals = Infinity;
  forEachSubset(primes, terms.length, (subset) => {
    if (covers(subset)) fewestLiterals = Math.min(fewestLiterals, literalCount(subset, n));
  });
  expect(literalCount(terms, n), f.outputs.join('')).toBe(fewestLiterals);
}

/** The complement with don't-cares kept: what minimalProduct minimises. */
function complementOf(f: BooleanFunction): BooleanFunction {
  return {
    variables: f.variables,
    outputs: f.outputs.map((value) => (value === 'x' ? 'x' : value === 1 ? 0 : 1)),
  };
}

describe('implicants', () => {
  it('covers exactly the rows that agree on every unmasked bit', () => {
    const aIsHigh = { value: 0b100, mask: 0b011 };
    expect([0, 1, 2, 3, 4, 5, 6, 7].filter((row) => implicantCovers(aIsHigh, row))).toEqual([
      4, 5, 6, 7,
    ]);
    expect(implicantCovers({ value: 5, mask: 0 }, 5)).toBe(true);
    expect(implicantCovers({ value: 5, mask: 0 }, 7)).toBe(false);
  });

  it.each([
    { implicant: { value: 0b010, mask: 0b001 }, product: "A'B", sum: "A + B'" },
    { implicant: { value: 0b101, mask: 0b000 }, product: "AB'C", sum: "A' + B + C'" },
    { implicant: { value: 0b000, mask: 0b110 }, product: "C'", sum: 'C' },
    { implicant: { value: 0b000, mask: 0b111 }, product: '', sum: '' },
  ])(
    '$implicant writes as the product $product and the sum $sum',
    ({ implicant, product, sum }) => {
      const write = (literals: readonly { name: string; negated: boolean }[], glue: string) =>
        literals.map((literal) => literal.name + (literal.negated ? "'" : '')).join(glue);
      expect(write(productLiterals(implicant, ABC), '')).toBe(product);
      expect(write(sumLiterals(implicant, ABC), ' + ')).toBe(sum);
    },
  );

  it.each([
    { implicant: { value: 8, mask: 0 }, why: 'a value bit past the last variable' },
    { implicant: { value: 0, mask: 8 }, why: 'a mask bit past the last variable' },
    { implicant: { value: 3, mask: 1 }, why: 'a value bit that is also masked' },
    { implicant: { value: 0.5, mask: 0 }, why: 'a fractional value' },
    { implicant: { value: 0, mask: 1.5 }, why: 'a fractional mask' },
    { implicant: { value: -1, mask: 0 }, why: 'a negative value' },
  ])('throws on $why', ({ implicant }) => {
    expect(() => productLiterals(implicant, ABC)).toThrow(RangeError);
    expect(() => sumLiterals(implicant, ABC)).toThrow(RangeError);
  });
});

describe('prime implicants', () => {
  it('match the definition for every 3-variable function, don’t-cares included', () => {
    for (const f of ALL_THREE_WITH_DONT_CARES) {
      const found = primeImplicants(f).map(keyOf).sort();
      expect(found, f.outputs.join('')).toEqual(primesByDefinition(f).map(keyOf).sort());
    }
  });

  it('match the definition for 1000 seeded 4-variable functions', () => {
    for (const f of SAMPLE_FOUR.slice(0, 1000)) {
      const found = primeImplicants(f).map(keyOf).sort();
      expect(found, f.outputs.join('')).toEqual(primesByDefinition(f).map(keyOf).sort());
    }
  });

  it('drop a group made only of don’t-cares', () => {
    const f = fromMinterms(ABC, [0], [6, 7]);
    // A·B over rows 6 and 7 is prime, but covers no 1, so no answer would ever use it.
    expect(primeImplicants(f)).toEqual([{ value: 0, mask: 0 }]);
  });

  it('come fewest literals first, then by value and mask', () => {
    const f = fromMinterms(ABC, [0, 1, 2, 5, 6, 7]);
    expect(primeImplicants(f)).toEqual([
      { value: 0b000, mask: 0b001 },
      { value: 0b000, mask: 0b010 },
      { value: 0b001, mask: 0b100 },
      { value: 0b010, mask: 0b100 },
      { value: 0b101, mask: 0b010 },
      { value: 0b110, mask: 0b001 },
    ]);
  });
});

describe('minimal sum and product', () => {
  it('equal the function on every row, for all 256 3-variable functions', () => {
    for (const f of ALL_THREE) {
      expect(agreesOnCareRows(f, sumOfProducts(minimalSum(f), ABC))).toBe(true);
      expect(agreesOnCareRows(f, productOfSums(minimalProduct(f), ABC))).toBe(true);
    }
  });

  it('equal the function on every care row, for all 6561 with don’t-cares', () => {
    for (const f of ALL_THREE_WITH_DONT_CARES) {
      expect(agreesOnCareRows(f, sumOfProducts(minimalSum(f), ABC))).toBe(true);
      expect(agreesOnCareRows(f, productOfSums(minimalProduct(f), ABC))).toBe(true);
    }
  });

  it('equal the function on every care row, for 1500 seeded 4-variable functions', () => {
    for (const f of SAMPLE_FOUR) {
      expect(agreesOnCareRows(f, sumOfProducts(minimalSum(f), ABCD)), f.outputs.join('')).toBe(
        true,
      );
      expect(agreesOnCareRows(f, productOfSums(minimalProduct(f), ABCD)), f.outputs.join('')).toBe(
        true,
      );
    }
  });

  it('are truly minimal, by exhaustive search, for every 3-variable function', () => {
    for (const f of ALL_THREE_WITH_DONT_CARES) {
      checkMinimal(f, minimalSum(f));
      checkMinimal(complementOf(f), minimalProduct(f));
    }
  });

  it('are truly minimal, by exhaustive search, for 800 seeded 4-variable functions', () => {
    for (const f of SAMPLE_FOUR.slice(0, 800)) {
      checkMinimal(f, minimalSum(f));
      checkMinimal(complementOf(f), minimalProduct(f));
    }
  });

  it('use only prime implicants', () => {
    for (const f of SAMPLE_FOUR.slice(0, 200)) {
      const primes = new Set(primeImplicants(f).map(keyOf));
      for (const term of minimalSum(f)) expect(primes.has(keyOf(term))).toBe(true);
    }
  });

  it('pick one of the two covers of the cyclic Σm(0,1,2,5,6,7), and always the same one', () => {
    const f = fromMinterms(ABC, [0, 1, 2, 5, 6, 7]);
    const text = expressionText(sumOfProducts(minimalSum(f), ABC));
    expect(["A'B' + BC' + AC", "A'C' + B'C + AB"]).toContain(text);
    for (let i = 0; i < 5; i++) expect(minimalSum(f)).toEqual(minimalSum(f));
    // The same function given with its minterms in another order is the same function.
    expect(minimalSum(fromMinterms(ABC, [7, 6, 5, 2, 1, 0]))).toEqual(minimalSum(f));
    expect(text).toBe("A'B' + BC' + AC");
  });

  it('use don’t-cares for Σm(1,3,7,11,15) + d(0,2,5)', () => {
    const f = fromMinterms(ABCD, [1, 3, 7, 11, 15], [0, 2, 5]);
    // Two answers are equally minimal; both are CD plus a two-literal term.
    expect(["A'B' + CD", "A'D + CD"]).toContain(expressionText(sumOfProducts(minimalSum(f), ABCD)));
    expect(expressionText(productOfSums(minimalProduct(f), ABCD))).toBe("D(A' + C)");
  });

  it.each([1, 2, 3, 4])('handle the constant functions of %i variables', (n) => {
    const variables = ABCD.slice(0, n);
    const rows = 1 << n;
    const zero = fromMinterms(variables, []);
    const one = fromMinterms(
      variables,
      Array.from({ length: rows }, (_, row) => row),
    );
    const unspecified = fromMinterms(
      variables,
      [],
      Array.from({ length: rows }, (_, row) => row),
    );
    const everything = { value: 0, mask: rows - 1 };

    expect(minimalSum(zero)).toEqual([]);
    expect(minimalProduct(zero)).toEqual([everything]);
    expect(sumOfProducts(minimalSum(zero), variables)).toEqual({ kind: 'constant', value: false });
    expect(productOfSums(minimalProduct(zero), variables)).toEqual({
      kind: 'constant',
      value: false,
    });

    expect(minimalSum(one)).toEqual([everything]);
    expect(minimalProduct(one)).toEqual([]);
    expect(sumOfProducts(minimalSum(one), variables)).toEqual({ kind: 'constant', value: true });
    expect(productOfSums(minimalProduct(one), variables)).toEqual({
      kind: 'constant',
      value: true,
    });

    expect(minimalSum(unspecified)).toEqual([]);
    expect(minimalProduct(unspecified)).toEqual([]);
  });

  it.each([2, 3, 4])('cannot merge anything in %i-variable parity', (n) => {
    const variables = ABCD.slice(0, n);
    const odd = Array.from({ length: 1 << n }, (_, row) => row).filter(
      (row) => popcount(row) % 2 === 1,
    );
    const xorFunction = fromMinterms(variables, odd);
    const xnorFunction = complementOf(xorFunction);
    for (const f of [xorFunction, xnorFunction]) {
      const sum = minimalSum(f);
      expect(sum).toHaveLength(1 << (n - 1));
      expect(sum.every((term) => term.mask === 0)).toBe(true);
      expect(minimalProduct(f)).toHaveLength(1 << (n - 1));
      expect(primeImplicants(f)).toHaveLength(1 << (n - 1));
    }
  });

  it('write two-variable XOR in both forms', () => {
    const f = fromMinterms(['A', 'B'], [1, 2]);
    expect(expressionText(sumOfProducts(minimalSum(f), f.variables))).toBe("A'B + AB'");
    expect(expressionText(productOfSums(minimalProduct(f), f.variables))).toBe("(A + B)(A' + B')");
  });
});

describe('writing terms as expressions', () => {
  const A: Expression = { kind: 'variable', name: 'A' };
  const B: Expression = { kind: 'variable', name: 'B' };

  it('writes a single literal as itself and a single term without a wrapper', () => {
    expect(sumOfProducts([{ value: 0b10, mask: 0b01 }], ['A', 'B'])).toEqual(A);
    expect(sumOfProducts([{ value: 0b11, mask: 0 }], ['A', 'B'])).toEqual({
      kind: 'and',
      operands: [A, B],
    });
    expect(productOfSums([{ value: 0b00, mask: 0b01 }], ['A', 'B'])).toEqual(A);
    expect(productOfSums([{ value: 0b00, mask: 0 }], ['A', 'B'])).toEqual({
      kind: 'or',
      operands: [A, B],
    });
  });

  it('collapses to a constant when a term has no literals, whatever else is there', () => {
    const terms = [
      { value: 0b10, mask: 0b01 },
      { value: 0, mask: 0b11 },
    ];
    expect(sumOfProducts(terms, ['A', 'B'])).toEqual({ kind: 'constant', value: true });
    expect(productOfSums(terms, ['A', 'B'])).toEqual({ kind: 'constant', value: false });
  });

  it('negates a sum-term literal where the zero cube has a 1', () => {
    expect(expressionText(productOfSums([{ value: 0b10, mask: 0 }], ['A', 'B']))).toBe("A' + B");
  });
});
