import { useLayoutEffect, useRef, useState } from 'react';

import { type Axis, along, labelEvery, seriesPoints, ticksFor } from '../plot/axes.js';

/**
 * A static chart: a Bode plot, a charging curve, a power-transfer curve.
 *
 * It draws what it is handed — base-unit numbers that came out of core's `sweep` — and labels
 * its ticks through the formatters the caller passes, which come from core too. Nothing in here
 * knows what a filter or a capacitor is.
 *
 * Trace colours are the scope's: colour is data in this app (ADR 0010), and a curve is data.
 */

export interface PlotSeries {
  readonly id: string;
  readonly label: string;
  readonly xs: readonly number[];
  readonly ys: readonly number[];
  /** A palette token, e.g. `var(--color-trace-1)`. */
  readonly colour: string;
  readonly dashed?: boolean;
  /** Draw only this leading fraction of the points, with a dot at the head. */
  readonly reveal?: number;
}

export interface PlotMarker {
  readonly id: string;
  /** A gridline across the plot, or a dot at a point on it. */
  readonly kind: 'vertical' | 'horizontal' | 'point';
  readonly x?: number;
  readonly y?: number;
  readonly label?: string;
  /**
   * Where along and either side of a horizontal line its label sits, so lines close together —
   * or, for a square wave, on top of one another — can each keep theirs readable.
   */
  readonly labelAt?: 'start' | 'end';
  readonly labelBelow?: boolean;
  readonly colour?: string;
}

/** What it draws at before it has been measured, and in a test, where nothing is measured. */
const FALLBACK_WIDTH = 480;
const PAD = { left: 52, right: 14, top: 14, bottom: 30 } as const;
const TICK = { fill: 'var(--color-dim)', fontSize: 11 } as const;

/**
 * The chart's own width in CSS pixels, so it draws at one unit per pixel. A fixed viewBox would
 * scale its text with the panel: twice the size on a desktop, half of it in a phone held in a
 * lecture hall. Measured, an 11 px label is 11 px everywhere.
 */
function useWidth(): readonly [React.RefObject<HTMLElement | null>, number] {
  const ref = useRef<HTMLElement | null>(null);
  const [width, setWidth] = useState(FALLBACK_WIDTH);

  // Measured before the first paint, so the chart never flashes at the fallback size; observed
  // after it, because the panel's width changes with the window.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const initial = Math.round(element.getBoundingClientRect().width);
    if (initial > 0) setWidth(initial);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const measured = Math.round(entry?.contentRect.width ?? 0);
      if (measured > 0) setWidth(measured);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

export function Plot({
  label,
  x,
  y,
  formatX,
  formatY,
  xTicks,
  yTicks,
  series,
  markers = [],
  height = 200,
}: {
  /** What the chart shows, for a screen reader. */
  readonly label: string;
  readonly x: Axis;
  readonly y: Axis;
  readonly formatX: (value: number) => string;
  readonly formatY: (value: number) => string;
  /** Gridlines to use instead of the axis's own: a phase axis reads best in 45° steps. */
  readonly xTicks?: readonly number[];
  readonly yTicks?: readonly number[];
  readonly series: readonly PlotSeries[];
  readonly markers?: readonly PlotMarker[];
  readonly height?: number;
}) {
  const [figure, width] = useWidth();
  const box = { width: width - PAD.left - PAD.right, height: height - PAD.top - PAD.bottom };
  const px = (value: number) => PAD.left + along(value, x, box.width);
  const py = (value: number) => PAD.top + box.height - along(value, y, box.height);
  const inX = (value: number) => value >= x.min && value <= x.max;
  const xTickValues = xTicks ?? ticksFor(x);
  const xLabelStep = labelEvery(xTickValues.length, box.width);
  const inY = (value: number) => value >= y.min && value <= y.max;

  return (
    <figure ref={figure} className="flex flex-col gap-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
        className="w-full rounded-sm border border-line bg-inset"
      >
        {xTickValues.map((tick, index, ticks) => (
          <g key={`x${tick}`}>
            <line
              x1={px(tick)}
              x2={px(tick)}
              y1={PAD.top}
              y2={PAD.top + box.height}
              style={{ stroke: 'var(--color-line)' }}
            />
            {index % xLabelStep === 0 && (
              <text
                x={px(tick)}
                y={height - 12}
                // The last label would hang off the right edge if it were centred on its line.
                textAnchor={index === ticks.length - 1 && tick >= x.max ? 'end' : 'middle'}
                className="font-mono"
                style={TICK}
              >
                {formatX(tick)}
              </text>
            )}
          </g>
        ))}
        {(yTicks ?? ticksFor(y, 4)).map((tick) => (
          <g key={`y${tick}`}>
            <line
              x1={PAD.left}
              x2={PAD.left + box.width}
              y1={py(tick)}
              y2={py(tick)}
              style={{ stroke: 'var(--color-line)' }}
            />
            <text
              x={PAD.left - 6}
              y={py(tick) + 4}
              textAnchor="end"
              className="font-mono"
              style={TICK}
            >
              {formatY(tick)}
            </text>
          </g>
        ))}

        {markers
          .filter((marker) => marker.kind !== 'point')
          .map((marker) => {
            const colour = marker.colour ?? 'var(--color-dim)';
            if (marker.kind === 'vertical' && marker.x !== undefined && inX(marker.x)) {
              return (
                <g key={marker.id}>
                  <line
                    x1={px(marker.x)}
                    x2={px(marker.x)}
                    y1={PAD.top}
                    y2={PAD.top + box.height}
                    style={{ stroke: colour }}
                    strokeDasharray="4 3"
                  />
                  {/* At the foot of the line: every curve here is far from the bottom
                      where a marker sits — a corner, a time constant, a matched load. */}
                  {marker.label && (
                    <text
                      // Near the right edge the label turns to sit on the line's inner side.
                      x={px(marker.x) + (px(marker.x) > PAD.left + box.width - 48 ? -4 : 4)}
                      y={PAD.top + box.height - 6}
                      textAnchor={px(marker.x) > PAD.left + box.width - 48 ? 'end' : 'start'}
                      className="font-mono"
                      style={{ ...TICK, fill: colour }}
                    >
                      {marker.label}
                    </text>
                  )}
                </g>
              );
            }
            if (marker.kind === 'horizontal' && marker.y !== undefined && inY(marker.y)) {
              return (
                <g key={marker.id}>
                  <line
                    x1={PAD.left}
                    x2={PAD.left + box.width}
                    y1={py(marker.y)}
                    y2={py(marker.y)}
                    style={{ stroke: colour }}
                    strokeDasharray="4 3"
                  />
                  {marker.label && (
                    <text
                      x={marker.labelAt === 'start' ? PAD.left + 4 : PAD.left + box.width - 4}
                      y={py(marker.y) + (marker.labelBelow ? 13 : -4)}
                      textAnchor={marker.labelAt === 'start' ? 'start' : 'end'}
                      className="font-mono"
                      style={{ ...TICK, fill: colour }}
                    >
                      {marker.label}
                    </text>
                  )}
                </g>
              );
            }
            return null;
          })}

        <g transform={`translate(${PAD.left} ${PAD.top})`}>
          {series.map((one) => {
            const shown = revealed(one);
            return (
              <polyline
                key={one.id}
                points={seriesPoints(shown.xs, shown.ys, x, y, box)}
                fill="none"
                style={{ stroke: one.colour }}
                strokeWidth={2}
                strokeLinejoin="round"
                {...(one.dashed ? { strokeDasharray: '5 4' } : {})}
              />
            );
          })}
        </g>

        {series.map((one) => {
          if (one.reveal === undefined || one.reveal >= 1) return null;
          const shown = revealed(one);
          const headX = shown.xs[shown.xs.length - 1];
          const headY = shown.ys[shown.ys.length - 1];
          if (headX === undefined || headY === undefined || !Number.isFinite(headY)) return null;
          return (
            <circle
              key={`${one.id}-head`}
              cx={px(headX)}
              cy={py(headY)}
              r={4}
              style={{ fill: one.colour }}
            />
          );
        })}

        {markers
          .filter((marker) => marker.kind === 'point')
          .map((marker) =>
            marker.x !== undefined && marker.y !== undefined && inX(marker.x) && inY(marker.y) ? (
              <circle
                key={marker.id}
                cx={px(marker.x)}
                cy={py(marker.y)}
                r={4.5}
                style={{ fill: marker.colour ?? 'var(--color-ink)', stroke: 'var(--color-inset)' }}
                strokeWidth={2}
              />
            ) : null,
          )}
      </svg>

      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.6875rem] text-dim">
        {series.map((one) => (
          <span key={one.id} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-0.5 w-4"
              style={{ background: one.colour }}
            />
            {one.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** The leading fraction of a series a reveal has reached, at least one point of it. */
function revealed(series: PlotSeries): {
  readonly xs: readonly number[];
  readonly ys: readonly number[];
} {
  if (series.reveal === undefined || series.reveal >= 1) return series;
  const count = Math.max(1, Math.ceil(series.xs.length * Math.max(0, series.reveal)));
  return { xs: series.xs.slice(0, count), ys: series.ys.slice(0, count) };
}
