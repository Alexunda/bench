import type { ReactNode } from 'react';

import { resistorPath } from '../plot/schematic.js';

/**
 * Just enough schematic to draw the fixed networks the Phase 7 tools solve: wires, resistors at
 * any angle, a voltage source, terminals and labels. ANSI zigzag resistors, to match the ANSI
 * gate symbols the digital tools use.
 *
 * Everything is drawn in the ink colour — a schematic is chrome, not data — except the values,
 * which are numbers and so are in the readout's colour.
 */

const STROKE = { stroke: 'var(--color-ink)', strokeWidth: 1.6, fill: 'none' } as const;
const LABEL = { fill: 'var(--color-dim)', fontSize: 12 } as const;
const VALUE = { fill: 'var(--color-signal)', fontSize: 12 } as const;

export function Schematic({
  label,
  width,
  height,
  children,
}: {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className="w-full max-w-md rounded-sm border border-line bg-inset"
    >
      {children}
    </svg>
  );
}

export function Wire({ points }: { readonly points: readonly (readonly [number, number])[] }) {
  return <polyline points={points.map(([x, y]) => `${x},${y}`).join(' ')} style={STROKE} />;
}

export function Resistor({
  from,
  to,
  name,
  value,
  side = 'left',
}: {
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  /** Plain text, e.g. "R1". */
  readonly name: string;
  readonly value?: string | undefined;
  /** Which side of the body the text sits on, looking from `from` to `to`. */
  readonly side?: 'left' | 'right';
}) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const sign = side === 'left' ? 1 : -1;
  // The unit normal on the chosen side: the text sits out along it from the body's middle, and
  // which way it points decides how the two lines of text hang off that point.
  const nx = (-(y2 - y1) / length) * sign;
  const ny = ((x2 - x1) / length) * sign;
  const mx = (x1 + x2) / 2 + nx * 14;
  const my = (y1 + y2) / 2 + ny * 14;
  const anchor = nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle';
  // Above the body the two lines stack upward, below it downward, beside it around the middle.
  const first = ny < -0.6 ? my - 16 : ny > 0.6 ? my + 6 : my - 2;

  return (
    <g>
      <path d={resistorPath(x1, y1, x2, y2)} style={STROKE} strokeLinejoin="round" />
      <text x={mx} y={first} textAnchor={anchor} style={LABEL}>
        {name}
      </text>
      {value !== undefined && (
        <text x={mx} y={first + 14} textAnchor={anchor} className="font-mono" style={VALUE}>
          {value}
        </text>
      )}
    </g>
  );
}

/** A DC voltage source, positive terminal at the top, its leads running ±`reach` vertically. */
export function Source({
  x,
  y,
  name,
  value,
}: {
  readonly x: number;
  readonly y: number;
  readonly name: string;
  readonly value?: string | undefined;
}) {
  const radius = 13;
  const textX = x + radius + 5;
  return (
    <g>
      <circle cx={x} cy={y} r={radius} style={STROKE} />
      <text x={x} y={y - 2} textAnchor="middle" style={{ ...LABEL, fill: 'var(--color-ink)' }}>
        +
      </text>
      <text x={x} y={y + 10} textAnchor="middle" style={{ ...LABEL, fill: 'var(--color-ink)' }}>
        −
      </text>
      <text x={textX} y={y - 2} style={LABEL}>
        {name}
      </text>
      {value !== undefined && (
        <text x={textX} y={y + 12} className="font-mono" style={VALUE}>
          {value}
        </text>
      )}
    </g>
  );
}

export function Terminal({
  x,
  y,
  name,
}: {
  readonly x: number;
  readonly y: number;
  readonly name: string;
}) {
  return (
    <g>
      <circle cx={x} cy={y} r={3.5} style={{ ...STROKE, fill: 'var(--color-inset)' }} />
      <text x={x + 7} y={y + 4} style={LABEL}>
        {name}
      </text>
    </g>
  );
}

export function Junction({ x, y }: { readonly x: number; readonly y: number }) {
  return <circle cx={x} cy={y} r={2.8} style={{ fill: 'var(--color-ink)' }} />;
}

export function Caption({
  x,
  y,
  children,
  anchor = 'start',
}: {
  readonly x: number;
  readonly y: number;
  readonly children: ReactNode;
  readonly anchor?: 'start' | 'middle' | 'end';
}) {
  return (
    <text x={x} y={y} textAnchor={anchor} style={LABEL}>
      {children}
    </text>
  );
}
