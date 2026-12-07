import { type Expression, MAX_VARIABLES } from './boolean.js';

/**
 * The gates of the playground, as a truth function and as an expression.
 *
 * Both forms exist because the playground shows both: the lit output of a gate the student is
 * clicking, and the formula underneath it. `gates.test.ts` pins the two to each other on every
 * row, so the picture and the formula cannot disagree.
 */

export type GateKind = 'buffer' | 'not' | 'and' | 'nand' | 'or' | 'nor' | 'xor' | 'xnor';

export const GATE_KINDS: readonly GateKind[] = [
  'buffer',
  'not',
  'and',
  'nand',
  'or',
  'nor',
  'xor',
  'xnor',
];

/** Up to four inputs, because a wider gate's truth table no longer fits the K-map beside it. */
export function gateArity(kind: GateKind): { readonly min: number; readonly max: number } {
  return kind === 'buffer' || kind === 'not' ? { min: 1, max: 1 } : { min: 2, max: MAX_VARIABLES };
}

function checkArity(kind: GateKind, count: number): void {
  const { min, max } = gateArity(kind);
  if (count < min || count > max) {
    throw new RangeError(`A ${kind} gate takes ${min}..${max} inputs, not ${count}.`);
  }
}

/**
 * Every gate is a statement about how many inputs are high. n-input XOR is odd parity and XNOR
 * even, which is what a chain of two-input XOR gates computes — not "exactly one input high".
 */
export function evaluateGate(kind: GateKind, inputs: readonly boolean[]): boolean {
  checkArity(kind, inputs.length);
  const high = inputs.filter(Boolean).length;
  switch (kind) {
    case 'buffer':
    case 'or':
      return high > 0;
    case 'not':
    case 'nor':
      return high === 0;
    case 'and':
      return high === inputs.length;
    case 'nand':
      return high !== inputs.length;
    case 'xor':
      return high % 2 === 1;
    case 'xnor':
      return high % 2 === 0;
  }
}

/** The inverting gates are the NOT of their base gate: nand(A,B) = not(and(A,B)). */
export function gateExpression(kind: GateKind, variables: readonly string[]): Expression {
  checkArity(kind, variables.length);
  const inputs = variables.map((name): Expression => ({ kind: 'variable', name }));
  switch (kind) {
    case 'buffer':
      return inputs[0] as Expression;
    case 'not':
      return { kind: 'not', operand: inputs[0] as Expression };
    case 'and':
    case 'or':
    case 'xor':
      return { kind, operands: inputs };
    case 'nand':
      return { kind: 'not', operand: { kind: 'and', operands: inputs } };
    case 'nor':
      return { kind: 'not', operand: { kind: 'or', operands: inputs } };
    case 'xnor':
      return { kind: 'not', operand: { kind: 'xor', operands: inputs } };
  }
}
