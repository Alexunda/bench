import {
  type BooleanFunction,
  type Expression,
  MAX_VARIABLES,
  mintermsOf,
  type TruthValue,
} from './boolean.js';

/**
 * Minimal sum-of-products and product-of-sums, exactly.
 *
 * Four variables is at most sixteen rows and a few dozen prime implicants, so there is no reason
 * to settle for a heuristic: the answer a student checks their K-map against has to be a true
 * minimum, or the tool teaches them that their correct answer is wrong.
 */

/**
 * A cube over n variables. Bit (n−1−k) belongs to variables[k]. A set bit in `mask` is an
 * eliminated variable; `value` has 0 in every masked bit.
 */
export interface Implicant {
  readonly value: number;
  readonly mask: number;
}

export function implicantCovers(implicant: Implicant, row: number): boolean {
  return (row & ~implicant.mask) === implicant.value;
}

function popcount(bits: number): number {
  let count = 0;
  for (let rest = bits; rest !== 0; rest &= rest - 1) count++;
  return count;
}

function keyOf(implicant: Implicant): number {
  return (implicant.mask << MAX_VARIABLES) | implicant.value;
}

/**
 * Quine–McCluskey over the 1s and the don't-cares: merge cubes that differ in one bit until
 * nothing merges, and keep every cube that never did.
 *
 * A prime made only of don't-cares is dropped. It is prime, but no cover ever needs it, and drawn
 * on a K-map it would be a group around nothing. Order: fewest literals first, then by value and
 * mask, so the same function always lists the same primes in the same order.
 */
export function primeImplicants(f: BooleanFunction): readonly Implicant[] {
  const n = f.variables.length;
  const ones = mintermsOf(f);
  let generation: Implicant[] = f.outputs.flatMap((output, row) =>
    output === 0 ? [] : [{ value: row, mask: 0 }],
  );
  const primes: Implicant[] = [];

  while (generation.length > 0) {
    const merged = new Map<number, Implicant>();
    const used = new Set<number>();
    for (const [i, a] of generation.entries()) {
      for (const b of generation.slice(i + 1)) {
        const difference = a.value ^ b.value;
        // Cubes in one generation are distinct, so equal masks mean the values differ somewhere.
        if (a.mask !== b.mask || (difference & (difference - 1)) !== 0) continue;
        const cube = { value: a.value & ~difference, mask: a.mask | difference };
        merged.set(keyOf(cube), cube);
        used.add(keyOf(a));
        used.add(keyOf(b));
      }
    }
    primes.push(...generation.filter((cube) => !used.has(keyOf(cube))));
    generation = [...merged.values()];
  }

  return primes
    .filter((prime) => ones.some((row) => implicantCovers(prime, row)))
    .sort(
      (a, b) =>
        n - popcount(a.mask) - (n - popcount(b.mask)) || a.value - b.value || a.mask - b.mask,
    );
}

interface Candidate {
  /** Position in `primeImplicants` order — the deterministic tie-break. */
  readonly index: number;
  readonly implicant: Implicant;
  /** The 1-rows this prime covers, one bit per row. */
  readonly bits: number;
  readonly literals: number;
}

interface Cover {
  /** Sorted by index. */
  readonly members: readonly Candidate[];
  readonly literals: number;
}

/** Fewest terms, then fewest literals, then the lexicographically first list of prime indices. */
function isBetter(a: Cover, b: Cover): boolean {
  if (a.members.length !== b.members.length) return a.members.length < b.members.length;
  if (a.literals !== b.literals) return a.literals < b.literals;
  for (const [i, member] of a.members.entries()) {
    const other = (b.members[i] as Candidate).index;
    if (member.index !== other) return member.index < other;
  }
  // The same cover, reached through a different branch order.
  return false;
}

/** The uncovered row the fewest primes cover. A row only one prime covers makes it essential. */
function mostConstrainedRow(uncovered: number, candidates: readonly Candidate[]): number {
  let pick = -1;
  let fewest = Infinity;
  for (let row = 0; uncovered >> row !== 0; row++) {
    if ((uncovered & (1 << row)) === 0) continue;
    const count = candidates.filter((candidate) => (candidate.bits & (1 << row)) !== 0).length;
    if (count < fewest) {
      pick = row;
      fewest = count;
    }
  }
  return pick;
}

/**
 * Branch and bound. Every cover must contain some prime covering the most constrained row, so
 * branching over just those primes reaches every cover; essential primes fall out first because
 * their row has a single candidate. A branch is cut once it already has as many terms as the best
 * cover found, since one more term is still needed.
 */
function search(
  uncovered: number,
  chosen: readonly Candidate[],
  candidates: readonly Candidate[],
  best: Cover,
): Cover {
  if (uncovered === 0) {
    const members = [...chosen].sort((a, b) => a.index - b.index);
    const literals = members.reduce((sum, member) => sum + member.literals, 0);
    const cover = { members, literals };
    return isBetter(cover, best) ? cover : best;
  }
  if (chosen.length >= best.members.length) return best;

  const bit = 1 << mostConstrainedRow(uncovered, candidates);
  let result = best;
  for (const candidate of candidates) {
    if ((candidate.bits & bit) === 0) continue;
    result = search(uncovered & ~candidate.bits, [...chosen, candidate], candidates, result);
  }
  return result;
}

/**
 * Minimal SOP: covers every 1, may use don't-cares, never covers a 0. The fewest terms, then the
 * fewest literals; ties broken deterministically, so the UI never flips between equally good
 * answers. Terms come back in `primeImplicants` order.
 */
export function minimalSum(f: BooleanFunction): readonly Implicant[] {
  const n = f.variables.length;
  const ones = mintermsOf(f);
  const candidates: Candidate[] = primeImplicants(f).map((implicant, index) => ({
    index,
    implicant,
    bits: ones.reduce(
      (bits, row) => (implicantCovers(implicant, row) ? bits | (1 << row) : bits),
      0,
    ),
    literals: n - popcount(implicant.mask),
  }));
  // Every prime together is always a cover, so the search starts from it and only improves.
  const everything: Cover = {
    members: candidates,
    literals: candidates.reduce((sum, candidate) => sum + candidate.literals, 0),
  };
  const uncovered = ones.reduce((bits, row) => bits | (1 << row), 0);
  return search(uncovered, [], candidates, everything).members.map((member) => member.implicant);
}

function complement(output: TruthValue): TruthValue {
  if (output === 'x') return 'x';
  return output === 1 ? 0 : 1;
}

/**
 * Minimal POS: the minimal SOP of the complement, with don't-cares kept as don't-cares. By De
 * Morgan each implicant of the zeros is one sum term; `sumLiterals` writes it.
 */
export function minimalProduct(f: BooleanFunction): readonly Implicant[] {
  return minimalSum({ variables: f.variables, outputs: f.outputs.map(complement) });
}

export interface Literal {
  readonly name: string;
  readonly negated: boolean;
}

function checkImplicant(implicant: Implicant, variableCount: number): void {
  const outside = ~((1 << variableCount) - 1);
  const { value, mask } = implicant;
  if (
    !Number.isInteger(value) ||
    !Number.isInteger(mask) ||
    (value & outside) !== 0 ||
    (mask & outside) !== 0 ||
    (value & mask) !== 0
  ) {
    throw new RangeError(
      `{ value: ${value}, mask: ${mask} } is not a cube over ${variableCount} variables.`,
    );
  }
}

function literalsOf(
  implicant: Implicant,
  variables: readonly string[],
  plainWhenSet: boolean,
): readonly Literal[] {
  const n = variables.length;
  checkImplicant(implicant, n);
  return variables.flatMap((name, k) => {
    const bit = 1 << (n - 1 - k);
    if ((implicant.mask & bit) !== 0) return [];
    return [{ name, negated: ((implicant.value & bit) !== 0) !== plainWhenSet }];
  });
}

/** Product-term literals: bit 1 is plain, bit 0 is negated, masked bits are absent. */
export function productLiterals(
  implicant: Implicant,
  variables: readonly string[],
): readonly Literal[] {
  return literalsOf(implicant, variables, true);
}

/**
 * Sum-term literals of an implicant of the zeros: bit 0 is plain, bit 1 is negated. The cube
 * A=1, B=0 of the zeros is the maxterm that is false there, (A' + B).
 */
export function sumLiterals(
  implicant: Implicant,
  variables: readonly string[],
): readonly Literal[] {
  return literalsOf(implicant, variables, false);
}

function literalExpression(literal: Literal): Expression {
  const variable: Expression = { kind: 'variable', name: literal.name };
  return literal.negated ? { kind: 'not', operand: variable } : variable;
}

function join(kind: 'and' | 'or', operands: readonly Expression[]): Expression {
  return operands.length === 1 ? (operands[0] as Expression) : { kind, operands };
}

/**
 * [] is constant false: no term ever fires. A term with no literals covers every row, and
 * anything + 1 is 1, so the whole sum is constant true.
 */
export function sumOfProducts(
  terms: readonly Implicant[],
  variables: readonly string[],
): Expression {
  if (terms.length === 0) return { kind: 'constant', value: false };
  const products = terms.map((term) => productLiterals(term, variables));
  if (products.some((literals) => literals.length === 0)) return { kind: 'constant', value: true };
  return join(
    'or',
    products.map((literals) => join('and', literals.map(literalExpression))),
  );
}

/** The dual: [] is constant true, and a term with no literals makes the whole product false. */
export function productOfSums(
  terms: readonly Implicant[],
  variables: readonly string[],
): Expression {
  if (terms.length === 0) return { kind: 'constant', value: true };
  const sums = terms.map((term) => sumLiterals(term, variables));
  if (sums.some((literals) => literals.length === 0)) return { kind: 'constant', value: false };
  return join(
    'and',
    sums.map((literals) => join('or', literals.map(literalExpression))),
  );
}
