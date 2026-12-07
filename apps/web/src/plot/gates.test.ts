import { GATE_KINDS, gateArity } from '@bench/core';
import { describe, expect, it } from 'vitest';

import { GATE_FACE, gateGeometry, inputHeights, orBackX } from './gates.js';

describe('gate symbols', () => {
  it.each(GATE_KINDS)('%s draws one wire per input, inside the face', (kind) => {
    const { min, max } = gateArity(kind);
    for (let count = min; count <= max; count += 1) {
      const geometry = gateGeometry(kind, count);
      expect(geometry.inputs).toHaveLength(count);
      for (const wire of geometry.inputs) {
        expect(wire.x2).toBeGreaterThan(wire.x1);
        expect(wire.y).toBeGreaterThan(0);
        expect(wire.y).toBeLessThan(GATE_FACE.height);
      }
      expect(geometry.output.x2).toBeLessThanOrEqual(GATE_FACE.width);
    }
  });

  it('puts the bubble on exactly the inverting gates', () => {
    const inverting = GATE_KINDS.filter((kind) => gateGeometry(kind, gateArity(kind).min).bubble);
    expect(inverting).toEqual(['not', 'nand', 'nor', 'xnor']);
  });

  it('starts the output after the bubble, not through it', () => {
    const nand = gateGeometry('nand', 2);
    const bubble = nand.bubble as NonNullable<typeof nand.bubble>;
    expect(nand.output.x1).toBeCloseTo(bubble.cx + bubble.r, 9);
  });

  it('ends an OR input on the curved back, and XOR’s a little further out', () => {
    const or = gateGeometry('or', 3);
    const xor = gateGeometry('xor', 3);
    or.inputs.forEach((wire) => expect(wire.x2).toBeCloseTo(orBackX(wire.y), 9));
    // The middle input meets the deepest part of the curve.
    expect(or.inputs[1]?.x2).toBeGreaterThan(or.inputs[0]?.x2 ?? 0);
    xor.inputs.forEach((wire, i) => expect(wire.x2).toBeLessThan(or.inputs[i]?.x2 ?? 0));
    expect(xor.extra).toBeDefined();
    expect(or.extra).toBeUndefined();
  });

  it('spreads inputs evenly and puts a single one on the centre line', () => {
    expect(inputHeights(1)).toEqual([60]);
    const four = inputHeights(4);
    const gaps = four.slice(1).map((y, i) => y - (four[i] as number));
    gaps.forEach((gap) => expect(gap).toBeCloseTo(gaps[0] as number, 9));
  });
});
