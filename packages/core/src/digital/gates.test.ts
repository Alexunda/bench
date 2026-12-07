import { describe, expect, it } from 'vitest';

import { expressionLatex, rowAssignment, truthTableOf } from './boolean.js';
import { evaluateGate, GATE_KINDS, gateArity, gateExpression, type GateKind } from './gates.js';

const ABCD = ['A', 'B', 'C', 'D'];

/** Every (kind, arity) pair the playground can build. */
const EVERY_GATE = GATE_KINDS.flatMap((kind) => {
  const { min, max } = gateArity(kind);
  return Array.from({ length: max - min + 1 }, (_, i) => ({ kind, arity: min + i }));
});

describe('gates', () => {
  it('lists eight distinct kinds', () => {
    expect(new Set(GATE_KINDS).size).toBe(8);
    expect(GATE_KINDS).toHaveLength(8);
  });

  it.each([
    { kind: 'buffer', min: 1, max: 1 },
    { kind: 'not', min: 1, max: 1 },
    { kind: 'and', min: 2, max: 4 },
    { kind: 'nand', min: 2, max: 4 },
    { kind: 'or', min: 2, max: 4 },
    { kind: 'nor', min: 2, max: 4 },
    { kind: 'xor', min: 2, max: 4 },
    { kind: 'xnor', min: 2, max: 4 },
  ] as const)('$kind takes $min to $max inputs', ({ kind, min, max }) => {
    expect(gateArity(kind)).toEqual({ min, max });
  });

  it.each([
    { kind: 'buffer', table: [0, 1] },
    { kind: 'not', table: [1, 0] },
    { kind: 'and', table: [0, 0, 0, 1] },
    { kind: 'nand', table: [1, 1, 1, 0] },
    { kind: 'or', table: [0, 1, 1, 1] },
    { kind: 'nor', table: [1, 0, 0, 0] },
    { kind: 'xor', table: [0, 1, 1, 0] },
    { kind: 'xnor', table: [1, 0, 0, 1] },
  ] as const)('$kind has the truth table $table', ({ kind, table }) => {
    const n = gateArity(kind).min;
    const computed = table.map((_, row) =>
      evaluateGate(
        kind,
        Array.from({ length: n }, (__, k) => ((row >> (n - 1 - k)) & 1) === 1),
      )
        ? 1
        : 0,
    );
    expect(computed).toEqual(table);
  });

  it('treats several-input XOR as odd parity and XNOR as even', () => {
    expect(evaluateGate('xor', [true, true, true])).toBe(true);
    expect(evaluateGate('xor', [true, true, false, false])).toBe(false);
    expect(evaluateGate('xnor', [true, true, false])).toBe(true);
    expect(evaluateGate('xnor', [true, false, false, false])).toBe(false);
  });

  it.each(EVERY_GATE)(
    'the expression for $kind with $arity inputs agrees with the gate on every row',
    ({ kind, arity }) => {
      const variables = ABCD.slice(0, arity);
      const f = truthTableOf(gateExpression(kind, variables), variables);
      f.outputs.forEach((output, row) => {
        expect(output, `row ${row}`).toBe(evaluateGate(kind, rowAssignment(f, row)) ? 1 : 0);
      });
    },
  );

  it('writes an inverting gate as the NOT of its base gate', () => {
    expect(gateExpression('nand', ['A', 'B'])).toEqual({
      kind: 'not',
      operand: {
        kind: 'and',
        operands: [
          { kind: 'variable', name: 'A' },
          { kind: 'variable', name: 'B' },
        ],
      },
    });
    expect(expressionLatex(gateExpression('nand', ['A', 'B']))).toBe('\\overline{AB}');
    expect(expressionLatex(gateExpression('nor', ['A', 'B', 'C']))).toBe('\\overline{A + B + C}');
    expect(expressionLatex(gateExpression('xnor', ['A', 'B']))).toBe('\\overline{A \\oplus B}');
    expect(expressionLatex(gateExpression('buffer', ['A']))).toBe('A');
    expect(expressionLatex(gateExpression('not', ['A']))).toBe('\\overline{A}');
  });

  it.each([
    { kind: 'and', count: 1 },
    { kind: 'or', count: 5 },
    { kind: 'not', count: 0 },
    { kind: 'buffer', count: 2 },
  ] as { kind: GateKind; count: number }[])(
    'throws when $kind is given $count inputs',
    ({ kind, count }) => {
      expect(() => evaluateGate(kind, new Array<boolean>(count).fill(false))).toThrow(RangeError);
      expect(() => gateExpression(kind, ABCD.concat('E').slice(0, count))).toThrow(RangeError);
    },
  );
});
