import { describe, expect, it } from 'vitest';

import { characteristicTable, nextState, storageInputs } from './flipflop.js';

describe('characteristic tables', () => {
  it.each([
    { kind: 'sr', inputs: ['S', 'R'], next: ['hold', 0, 1, 'forbidden'] },
    { kind: 'd', inputs: ['D'], next: [0, 1] },
    { kind: 't', inputs: ['T'], next: ['hold', 'toggle'] },
    { kind: 'jk', inputs: ['J', 'K'], next: ['hold', 0, 1, 'toggle'] },
  ] as const)('$kind: every input combination, in binary order', ({ kind, inputs, next }) => {
    const table = characteristicTable(kind);
    expect(table.inputs).toEqual(inputs);
    expect(storageInputs(kind)).toEqual(inputs);
    expect(table.rows.map((row) => row.next)).toEqual(next);
    // Rows run 00, 01, 10, 11, as a truth table does.
    table.rows.forEach((row, index) => {
      const value = row.inputs.reduce<number>((total, bit) => total * 2 + bit, 0);
      expect(value).toBe(index);
    });
  });
});

describe('next state', () => {
  /** The characteristic equations, written out only here, to check the tables against. */
  const equations = {
    d: (_q: boolean, [d]: readonly boolean[]) => d as boolean,
    t: (q: boolean, [t]: readonly boolean[]) => (t as boolean) !== q,
    jk: (q: boolean, [j, k]: readonly boolean[]) => ((j as boolean) && !q) || (!k && q),
  };

  it.each(['d', 't', 'jk'] as const)('%s matches its characteristic equation', (kind) => {
    const arity = storageInputs(kind).length;
    for (let row = 0; row < 2 ** arity; row += 1) {
      const inputs = Array.from({ length: arity }, (_, i) => ((row >> (arity - 1 - i)) & 1) === 1);
      for (const q of [false, true]) {
        expect(nextState(kind, q, inputs), `${kind} q=${q} in=${inputs.join()}`).toBe(
          equations[kind](q, inputs),
        );
      }
    }
  });

  it('refuses the wrong number of inputs', () => {
    expect(() => nextState('jk', false, [true])).toThrow(RangeError);
  });
});
