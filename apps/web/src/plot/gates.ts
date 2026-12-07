import type { GateKind } from '@bench/core';

/**
 * ANSI gate symbols, as geometry: the outline of the body, where each input wire meets it and
 * where the output leaves. Apart from the component so the arithmetic can be tested, as the
 * resistor's zigzag is in `schematic.ts`.
 *
 * Drawn on a 200 × 120 face. AND has a flat back and a semicircular front; OR a curved back and
 * a pointed front; XOR the OR with a second back curve; NOT and the buffer a triangle. An
 * inverting gate adds the bubble — which is the whole difference between AND and NAND, and is why
 * the bubble is drawn generously rather than as a dot.
 */

export const GATE_FACE = { width: 200, height: 120 } as const;

const TOP = 20;
const BOTTOM = 100;
const MIDDLE = (TOP + BOTTOM) / 2;
const BACK = 60;
const INPUT_START = 16;
const BUBBLE_RADIUS = 6;
const OUTPUT_END = 184;
/** How far the OR's back curve bows in. */
const OR_BOW = 20;

export interface GateGeometry {
  /** SVG path data for the body. */
  readonly body: string;
  /** XOR's extra back curve, or undefined. */
  readonly extra: string | undefined;
  /** The inversion bubble's centre, or undefined. */
  readonly bubble: { readonly cx: number; readonly cy: number; readonly r: number } | undefined;
  /** One wire per input: from the left edge to where it meets the body. */
  readonly inputs: readonly { readonly x1: number; readonly x2: number; readonly y: number }[];
  readonly output: { readonly x1: number; readonly x2: number; readonly y: number };
}

/** Evenly spread inputs, with a single one on the centre line. */
export function inputHeights(count: number): readonly number[] {
  if (count <= 1) return [MIDDLE];
  const inset = 16;
  const span = BOTTOM - TOP - 2 * inset;
  return Array.from({ length: count }, (_, i) => TOP + inset + (span * i) / (count - 1));
}

/** Where a horizontal wire at height `y` meets the OR's curved back, offset left by `shift`. */
export function orBackX(y: number, shift = 0): number {
  // The back is a quadratic from (BACK, TOP) through control (BACK + 2·bow, MIDDLE) to
  // (BACK, BOTTOM); its height is linear in the parameter, so the parameter is read off y.
  const t = (y - TOP) / (BOTTOM - TOP);
  // A quadratic Bézier with its control 2·bow in front of its ends bows out by half that, bow,
  // at its middle: x = back + 4·bow·t·(1 − t).
  return BACK - shift + 4 * OR_BOW * t * (1 - t);
}

export function gateGeometry(kind: GateKind, inputCount: number): GateGeometry {
  const inverting = kind === 'not' || kind === 'nand' || kind === 'nor' || kind === 'xnor';
  const shape =
    kind === 'and' || kind === 'nand'
      ? 'and'
      : kind === 'or' || kind === 'nor'
        ? 'or'
        : kind === 'xor' || kind === 'xnor'
          ? 'xor'
          : 'triangle';

  let body: string;
  let tip: number;
  if (shape === 'and') {
    const radius = (BOTTOM - TOP) / 2;
    tip = BACK + 40 + radius;
    body = `M ${BACK} ${TOP} H ${BACK + 40} A ${radius} ${radius} 0 0 1 ${BACK + 40} ${BOTTOM} H ${BACK} Z`;
  } else if (shape === 'triangle') {
    tip = BACK + 70;
    body = `M ${BACK} ${TOP + 6} L ${tip} ${MIDDLE} L ${BACK} ${BOTTOM - 6} Z`;
  } else {
    tip = BACK + 86;
    body =
      `M ${BACK} ${TOP} Q ${BACK + 50} ${TOP} ${tip} ${MIDDLE} ` +
      `Q ${BACK + 50} ${BOTTOM} ${BACK} ${BOTTOM} ` +
      `Q ${BACK + 2 * OR_BOW} ${MIDDLE} ${BACK} ${TOP} Z`;
  }

  const xorShift = 9;
  const extra =
    shape === 'xor'
      ? `M ${BACK - xorShift} ${TOP} Q ${BACK - xorShift + 2 * OR_BOW} ${MIDDLE} ${BACK - xorShift} ${BOTTOM}`
      : undefined;

  const inputs = inputHeights(inputCount).map((y) => {
    const meets = shape === 'or' ? orBackX(y) : shape === 'xor' ? orBackX(y, xorShift) : BACK;
    return { x1: INPUT_START, x2: meets, y };
  });

  const bubble = inverting ? { cx: tip + BUBBLE_RADIUS, cy: MIDDLE, r: BUBBLE_RADIUS } : undefined;
  const outputStart = inverting ? tip + 2 * BUBBLE_RADIUS : tip;

  return {
    body,
    extra,
    bubble,
    inputs,
    output: { x1: outputStart, x2: OUTPUT_END, y: MIDDLE },
  };
}
