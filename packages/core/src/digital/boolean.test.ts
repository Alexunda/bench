import { describe, expect, it } from 'vitest';

import { createRng, type Rng } from '../sim/rng.js';
import {
  booleanFunction,
  dontCaresOf,
  evaluateExpression,
  type Expression,
  expressionLatex,
  expressionText,
  fromMinterms,
  MAX_VARIABLES,
  maxtermsOf,
  mintermsOf,
  parseExpression,
  rowAssignment,
  truthTableOf,
  type TruthValue,
} from './boolean.js';

const ABCD = ['A', 'B', 'C', 'D'];

const v = (name: string): Expression => ({ kind: 'variable', name });
const not = (operand: Expression): Expression => ({ kind: 'not', operand });
const and = (...operands: Expression[]): Expression => ({ kind: 'and', operands });
const or = (...operands: Expression[]): Expression => ({ kind: 'or', operands });
const xor = (...operands: Expression[]): Expression => ({ kind: 'xor', operands });
const constant = (value: boolean): Expression => ({ kind: 'constant', value });

/** Parse or fail loudly, for tests that are about something other than parsing. */
function parse(text: string): Expression {
  const result = parseExpression(text);
  if (!result.ok) throw new Error(`${text}: ${result.error.detail}`);
  return result.expression;
}

describe('a Boolean function', () => {
  it('is copied, so the caller cannot change it afterwards', () => {
    const outputs: TruthValue[] = [0, 1];
    const f = booleanFunction(['A'], outputs);
    outputs[0] = 1;
    expect(f.outputs).toEqual([0, 1]);
    expect(f.variables).toEqual(['A']);
  });

  it.each([
    { variables: [], outputs: [0], why: 'no variables' },
    { variables: ['A', 'B', 'C', 'D', 'E'], outputs: new Array(32).fill(0), why: 'five variables' },
    { variables: ['a'], outputs: [0, 1], why: 'a lower-case name' },
    { variables: ['AB'], outputs: [0, 1], why: 'a two-letter name' },
    { variables: ['A', 'A'], outputs: [0, 0, 0, 0], why: 'a repeated name' },
    { variables: ['A'], outputs: [0, 1, 0], why: 'the wrong number of rows' },
    { variables: ['A'], outputs: [0, 2], why: 'a value that is not 0, 1 or x' },
  ])('throws on $why', ({ variables, outputs }) => {
    expect(() => booleanFunction(variables, outputs as TruthValue[])).toThrow(RangeError);
  });

  it('is built from minterms and don’t-cares, the way a textbook writes Σm + d', () => {
    const f = fromMinterms(['A', 'B', 'C'], [0, 7, 7], [3]);
    expect(f.outputs).toEqual([1, 0, 0, 'x', 0, 0, 0, 1]);
    expect(mintermsOf(f)).toEqual([0, 7]);
    expect(maxtermsOf(f)).toEqual([1, 2, 4, 5, 6]);
    expect(dontCaresOf(f)).toEqual([3]);
    expect(fromMinterms(['A', 'B'], [1, 2]).outputs).toEqual([0, 1, 1, 0]);
  });

  it.each([
    { minterms: [4], dontCares: [], why: 'a minterm past the last row' },
    { minterms: [-1], dontCares: [], why: 'a negative row' },
    { minterms: [1.5], dontCares: [], why: 'a fractional row' },
    { minterms: [], dontCares: [4], why: 'a don’t-care past the last row' },
    { minterms: [1], dontCares: [1], why: 'a row in both lists' },
  ])('fromMinterms throws on $why', ({ minterms, dontCares }) => {
    expect(() => fromMinterms(['A', 'B'], minterms, dontCares)).toThrow(RangeError);
  });

  it('fromMinterms checks its variables too', () => {
    expect(() => fromMinterms([], [])).toThrow(RangeError);
  });

  it('reads a row as the variables spelling it, MSB first', () => {
    const f = fromMinterms(['A', 'B', 'C'], []);
    expect(rowAssignment(f, 5)).toEqual([true, false, true]);
    expect(rowAssignment(f, 0)).toEqual([false, false, false]);
    expect(rowAssignment(fromMinterms(['Q'], [1]), 1)).toEqual([true]);
    expect(() => rowAssignment(f, 8)).toThrow(RangeError);
  });

  it('allows four variables and no more', () => {
    expect(MAX_VARIABLES).toBe(4);
  });
});

describe('parsing an expression', () => {
  it.each([
    { text: 'A+B', expected: or(v('A'), v('B')) },
    { text: 'A|B', expected: or(v('A'), v('B')) },
    { text: 'A∨B', expected: or(v('A'), v('B')) },
    { text: 'A^B', expected: xor(v('A'), v('B')) },
    { text: 'A⊕B', expected: xor(v('A'), v('B')) },
    { text: 'A·B', expected: and(v('A'), v('B')) },
    { text: 'A⋅B', expected: and(v('A'), v('B')) },
    { text: 'A*B', expected: and(v('A'), v('B')) },
    { text: 'A&B', expected: and(v('A'), v('B')) },
    { text: 'A∧B', expected: and(v('A'), v('B')) },
    { text: 'AB', expected: and(v('A'), v('B')) },
    { text: 'A B', expected: and(v('A'), v('B')) },
    { text: '!A', expected: not(v('A')) },
    { text: '~A', expected: not(v('A')) },
    { text: '¬A', expected: not(v('A')) },
    { text: "A'", expected: not(v('A')) },
    { text: 'A’', expected: not(v('A')) },
  ])('reads the spelling $text', ({ text, expected }) => {
    expect(parse(text)).toEqual(expected);
  });

  it.each([
    { text: 'A(B+C)', expected: and(v('A'), or(v('B'), v('C'))), why: 'a product with a group' },
    { text: "A'B", expected: and(not(v('A')), v('B')), why: 'a negated factor first' },
    { text: 'A!B', expected: and(v('A'), not(v('B'))), why: 'a prefix NOT inside a product' },
    {
      text: '(A+B)(C+D)',
      expected: and(or(v('A'), v('B')), or(v('C'), v('D'))),
      why: 'two groups side by side',
    },
    {
      text: 'A + B ^ C D',
      expected: or(v('A'), xor(v('B'), and(v('C'), v('D')))),
      why: 'OR below XOR below AND',
    },
    { text: 'A ^ B + C', expected: or(xor(v('A'), v('B')), v('C')), why: 'XOR binds tighter' },
    { text: "AB'", expected: and(v('A'), not(v('B'))), why: 'postfix NOT binds to the atom' },
    { text: "(AB)'", expected: not(and(v('A'), v('B'))), why: 'postfix NOT on a group' },
    { text: '!AB', expected: and(not(v('A')), v('B')), why: 'prefix NOT binds to one factor' },
    { text: "A''", expected: v('A'), why: 'a double postfix NOT cancels' },
    { text: '!!A', expected: v('A'), why: 'a double prefix NOT cancels' },
    { text: "(A')'", expected: v('A'), why: 'NOT of a negated group cancels' },
    { text: "!A'", expected: v('A'), why: 'prefix and postfix cancel' },
    { text: "A'''", expected: not(v('A')), why: 'an odd count leaves one NOT' },
    { text: 'A(BC)', expected: and(v('A'), v('B'), v('C')), why: 'nested products flatten' },
    {
      text: '(A+B)+(C+D)',
      expected: or(v('A'), v('B'), v('C'), v('D')),
      why: 'nested sums flatten',
    },
    { text: 'A^(B^C)', expected: xor(v('A'), v('B'), v('C')), why: 'nested XORs flatten' },
    { text: '((A))', expected: v('A'), why: 'redundant parentheses vanish' },
    { text: '0', expected: constant(false), why: 'the constant 0' },
    { text: '1', expected: constant(true), why: 'the constant 1' },
    { text: 'A·0', expected: and(v('A'), constant(false)), why: 'a constant factor' },
    { text: '10', expected: and(constant(true), constant(false)), why: 'two constants multiply' },
  ])('$text: $why', ({ text, expected }) => {
    expect(parse(text)).toEqual(expected);
  });

  it('ignores whitespace and reads lower case as upper case', () => {
    const result = parseExpression('  a +\tb\n');
    expect(result).toEqual({ ok: true, expression: or(v('A'), v('B')), variables: ['A', 'B'] });
  });

  it('lists the variables it found once each, sorted A to Z', () => {
    const result = parseExpression('D + B·A + d');
    expect(result.ok && result.variables).toEqual(['A', 'B', 'D']);
    const four = parseExpression('ABCD + abcd');
    expect(four.ok && four.variables).toEqual(['A', 'B', 'C', 'D']);
    const none = parseExpression('1 + 0');
    expect(none.ok && none.variables).toEqual([]);
  });

  const camelCase = (code: string): string =>
    code.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

  it.each([
    { input: '', code: 'empty', position: 0, params: {}, why: 'nothing typed' },
    { input: ' \t ', code: 'empty', position: 0, params: {}, why: 'only whitespace' },
    {
      input: 'A + 2',
      code: 'unexpected-character',
      position: 4,
      params: { character: '2' },
      why: 'a digit that is not a constant',
    },
    {
      input: 'A → B',
      code: 'unexpected-character',
      position: 2,
      params: { character: '→' },
      why: 'an implication arrow',
    },
    {
      input: 'A + 😀',
      code: 'unexpected-character',
      position: 4,
      params: { character: '😀' },
      why: 'an emoji, reported whole',
    },
    {
      input: 'A + + 2',
      code: 'unexpected-character',
      position: 6,
      params: { character: '2' },
      why: 'a bad character outranks a grammar error before it',
    },
    { input: 'A +', code: 'unexpected-end', position: 3, params: {}, why: 'a trailing OR' },
    { input: 'A ^ ', code: 'unexpected-end', position: 4, params: {}, why: 'a trailing XOR' },
    { input: '!', code: 'unexpected-end', position: 1, params: {}, why: 'a lone NOT' },
    { input: '(', code: 'unexpected-end', position: 1, params: {}, why: 'a lone bracket' },
    {
      input: '(A + B',
      code: 'unbalanced-parenthesis',
      position: 0,
      params: { character: '(' },
      why: 'an unclosed group, reported at its bracket',
    },
    {
      input: '((A)',
      code: 'unbalanced-parenthesis',
      position: 0,
      params: { character: '(' },
      why: 'the outer bracket is the unmatched one',
    },
    {
      input: 'A(B + (C)',
      code: 'unbalanced-parenthesis',
      position: 1,
      params: { character: '(' },
      why: 'an unclosed group inside a product',
    },
    {
      input: 'A + B)',
      code: 'unbalanced-parenthesis',
      position: 5,
      params: { character: ')' },
      why: 'a stray closing bracket',
    },
    {
      input: ')A',
      code: 'unbalanced-parenthesis',
      position: 0,
      params: { character: ')' },
      why: 'a closing bracket first',
    },
    {
      input: 'A + )',
      code: 'unbalanced-parenthesis',
      position: 4,
      params: { character: ')' },
      why: 'a stray bracket where an operand belongs',
    },
    { input: 'A + + B', code: 'missing-operand', position: 4, params: {}, why: 'two ORs' },
    { input: '+A', code: 'missing-operand', position: 0, params: {}, why: 'a leading OR' },
    { input: "'A", code: 'missing-operand', position: 0, params: {}, why: 'a leading prime' },
    { input: '()', code: 'missing-operand', position: 1, params: {}, why: 'an empty group' },
    { input: '(A + )', code: 'missing-operand', position: 5, params: {}, why: 'OR then ")"' },
    { input: 'A··B', code: 'missing-operand', position: 2, params: {}, why: 'two ANDs' },
    { input: 'A ^ ^ B', code: 'missing-operand', position: 4, params: {}, why: 'two XORs' },
    {
      input: 'ABCDE',
      code: 'too-many-variables',
      position: 4,
      params: { max: '4' },
      why: 'a fifth variable',
    },
    {
      input: 'a + b + c + d + A + e',
      code: 'too-many-variables',
      position: 20,
      params: { max: '4' },
      why: 'a repeat in the other case is not a new variable',
    },
  ])('reports $code at $position for "$input" ($why)', ({ input, code, position, params }) => {
    const result = parseExpression(input);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatchObject({ code, input, position, params });
    expect(result.error.messageKey).toBe(`digital.expression.error.${camelCase(code)}`);
    expect(result.error.detail.length).toBeGreaterThan(0);
  });
});

describe('evaluating an expression', () => {
  it('computes AND, OR, NOT and constants', () => {
    const expression = parse("AB' + C·1 + 0");
    expect(evaluateExpression(expression, { A: true, B: false, C: false })).toBe(true);
    expect(evaluateExpression(expression, { A: true, B: true, C: false })).toBe(false);
    expect(evaluateExpression(expression, { A: false, B: true, C: true })).toBe(true);
  });

  it('treats n-input XOR as odd parity, not "exactly one"', () => {
    const expression = parse('A ^ B ^ C');
    expect(evaluateExpression(expression, { A: true, B: true, C: true })).toBe(true);
    expect(evaluateExpression(expression, { A: true, B: true, C: false })).toBe(false);
  });

  it('throws on a variable with no value, even when the result is already decided', () => {
    expect(() => evaluateExpression(parse('AB'), { A: false })).toThrow(RangeError);
    expect(() => evaluateExpression(parse('A + B'), { A: true })).toThrow(RangeError);
  });

  it('does not take a name on Object.prototype for a value', () => {
    expect(() => evaluateExpression(v('toString'), {})).toThrow(RangeError);
  });
});

describe('a truth table from an expression', () => {
  it('uses the expression’s own variables, sorted', () => {
    const f = truthTableOf(parse('C + A'));
    expect(f.variables).toEqual(['A', 'C']);
    expect(f.outputs).toEqual([0, 1, 1, 1]);
  });

  it('gives a constant the single variable A, so it still has rows', () => {
    expect(truthTableOf(parse('1'))).toEqual({ variables: ['A'], outputs: [1, 1] });
    expect(truthTableOf(parse('0'))).toEqual({ variables: ['A'], outputs: [0, 0] });
  });

  it('takes an explicit order, which moves the rows', () => {
    expect(truthTableOf(parse('A'), ['B', 'A']).outputs).toEqual([0, 1, 0, 1]);
    expect(truthTableOf(parse('A'), ['A', 'B']).outputs).toEqual([0, 0, 1, 1]);
  });

  it('agrees with the same function written as minterms', () => {
    expect(truthTableOf(parse("A'B + AB'"))).toEqual(fromMinterms(['A', 'B'], [1, 2]));
  });

  it('throws when the explicit variables miss one, or are not valid', () => {
    expect(() => truthTableOf(parse('AB'), ['A'])).toThrow(RangeError);
    expect(() => truthTableOf(parse('A'), ['A', 'B', 'C', 'D', 'E'])).toThrow(RangeError);
  });
});

describe('writing an expression out', () => {
  it.each([
    { text: "AB'C", latex: 'A\\overline{B}C' },
    { text: "(A + B)'", latex: '\\overline{A + B}' },
    { text: "(AB)'", latex: '\\overline{AB}' },
    { text: "(A ^ B)'", latex: '\\overline{A \\oplus B}' },
    { text: "A'B'", latex: '\\overline{A}\\,\\overline{B}' },
    { text: "A'(B + C)'", latex: '\\overline{A}\\,\\overline{B + C}' },
    { text: 'A(B + C)', latex: 'A(B + C)' },
    { text: 'A(B ^ C)', latex: 'A(B \\oplus C)' },
    { text: 'A ^ B + C', latex: 'A \\oplus B + C' },
    { text: '(A + B) ^ C', latex: '(A + B) \\oplus C' },
    { text: 'AB ^ C', latex: 'AB \\oplus C' },
    { text: 'A·1', latex: 'A \\cdot 1' },
    { text: "1'A", latex: '\\overline{1} \\cdot A' },
    { text: '0', latex: '0' },
    { text: '1', latex: '1' },
  ])('$text in LaTeX is $latex', ({ text, latex }) => {
    expect(expressionLatex(parse(text))).toBe(latex);
  });

  it.each([
    { input: "AB'C", text: "AB'C" },
    { input: '!(A + B)', text: "(A + B)'" },
    { input: '¬(A∧B)', text: "(AB)'" },
    { input: '~(A⊕B)', text: "(A ^ B)'" },
    { input: 'A ^ (B + C)', text: 'A ^ (B + C)' },
    { input: '(A|B)&(C^D)', text: '(A + B)(C ^ D)' },
    { input: 'a|b&c', text: 'A + BC' },
    { input: 'A·1', text: 'A*1' },
    { input: '10', text: '1*0' },
    { input: '~1', text: "1'" },
    { input: "A'B'", text: "A'B'" },
  ])('$input as text is $text', ({ input, text }) => {
    expect(expressionText(parse(input))).toBe(text);
  });

  it('writes an expression it did not parse, double negations and all', () => {
    const doubled = not(not(v('A')));
    expect(expressionLatex(doubled)).toBe('\\overline{\\overline{A}}');
    expect(expressionText(doubled)).toBe("A''");
    const nested = and(v('A'), and(v('B'), v('C')));
    expect(expressionLatex(nested)).toBe('ABC');
    expect(expressionText(nested)).toBe('ABC');
  });

  /** A seeded generator, so a failing case is the same case on every run. */
  function randomExpression(rng: Rng, depth: number): Expression {
    const roll = rng.next();
    if (depth === 0 || roll < 0.25) {
      if (rng.next() < 0.15) return constant(rng.next() < 0.5);
      return v(ABCD[Math.floor(rng.next() * ABCD.length)]!);
    }
    if (roll < 0.45) return not(randomExpression(rng, depth - 1));
    const kind = (['and', 'or', 'xor'] as const)[Math.floor(rng.next() * 3)]!;
    const count = 2 + Math.floor(rng.next() * 2);
    return {
      kind,
      operands: Array.from({ length: count }, () => randomExpression(rng, depth - 1)),
    };
  }

  it('reads its own text back to an equivalent expression, for 1000 random expressions', () => {
    const rng = createRng(2138);
    for (let i = 0; i < 1000; i++) {
      const expression = randomExpression(rng, 4);
      const text = expressionText(expression);
      const reparsed = parseExpression(text);
      if (!reparsed.ok) throw new Error(`"${text}" did not parse: ${reparsed.error.detail}`);
      expect(truthTableOf(reparsed.expression, ABCD).outputs, text).toEqual(
        truthTableOf(expression, ABCD).outputs,
      );
      // Once parsed, an expression is in normal form: writing and reading it changes nothing.
      expect(parse(expressionText(reparsed.expression)), text).toEqual(reparsed.expression);
    }
  });
});
