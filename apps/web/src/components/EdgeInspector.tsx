import {
  type EdgeDirection,
  formatQuantityText,
  type GpioEdge,
  type Quantity,
  toBaseValue,
} from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import { type PlotBounds, plotPoints, plotX, plotY } from '../sim/geometry.js';
import { Readout } from './Readout.js';

/**
 * One GPIO edge, zoomed in to the timescale it actually happens on.
 *
 * A real pin switches in nanoseconds and a blink delay lasts hundreds of milliseconds, so no
 * single timebase shows both. The scope shows the blink; this shows the edge — computed by the
 * same core function the simulation integrates, so the two cannot disagree — against the ideal
 * step a program's `set high` implies, with the CMOS input threshold marked where the logic
 * level actually changes.
 *
 * Static, so SVG. It redraws when a setting changes, not every frame.
 */

const BOX = { width: 320, height: 132 };
const PAD = { left: 8, right: 8, top: 12, bottom: 18 };

export function EdgeInspector({
  edge,
  direction,
  supply,
}: {
  readonly edge: GpioEdge;
  readonly direction: EdgeDirection;
  readonly supply: Quantity;
}) {
  const { t } = useLocale();
  const plot = {
    width: BOX.width - PAD.left - PAD.right,
    height: BOX.height - PAD.top - PAD.bottom,
  };

  const times = edge.times.map((time) => toBaseValue(time));
  const high = toBaseValue(supply);
  const bounds: PlotBounds = {
    xMin: times[0] ?? 0,
    xMax: times[times.length - 1] ?? 1,
    yMin: -0.06 * high,
    yMax: 1.08 * high,
  };

  const x = (value: number) => PAD.left + plotX(value, bounds, plot);
  const y = (value: number) => PAD.top + plotY(value, bounds, plot);
  const [from, to] = direction === 'rising' ? [0, high] : [high, 0];
  const threshold = toBaseValue(edge.threshold);
  const delay = toBaseValue(edge.logicDelay);

  const ideal = `M ${x(bounds.xMin)} ${y(from)} L ${x(0)} ${y(from)} L ${x(0)} ${y(to)} L ${x(bounds.xMax)} ${y(to)}`;

  return (
    <figure className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
      <figcaption className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t(`ui.gpio.edge.${direction}`)}
      </figcaption>

      <svg
        viewBox={`0 0 ${BOX.width} ${BOX.height}`}
        role="img"
        aria-label={t(`ui.gpio.edge.${direction}`)}
        className="w-full rounded-sm bg-inset"
      >
        <line
          x1={x(bounds.xMin)}
          x2={x(bounds.xMax)}
          y1={y(threshold)}
          y2={y(threshold)}
          style={{ stroke: 'var(--color-line)' }}
          strokeDasharray="3 3"
        />
        <path
          d={ideal}
          fill="none"
          style={{ stroke: 'var(--color-dim)' }}
          strokeDasharray="5 4"
          strokeWidth={1}
        />
        <g transform={`translate(${PAD.left} ${PAD.top})`}>
          <polyline
            points={plotPoints(
              times,
              edge.pin.map((value) => toBaseValue(value)),
              bounds,
              plot,
            )}
            fill="none"
            style={{ stroke: 'var(--color-trace-1)' }}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </g>
        <circle cx={x(delay)} cy={y(threshold)} r={3.5} style={{ fill: 'var(--color-signal)' }} />
        <text
          x={x(0)}
          y={BOX.height - 4}
          textAnchor="middle"
          className="font-mono"
          style={{ fill: 'var(--color-dim)', fontSize: 9 }}
        >
          0
        </text>
        <text
          x={BOX.width - PAD.right}
          y={BOX.height - 4}
          textAnchor="end"
          className="font-mono"
          style={{ fill: 'var(--color-dim)', fontSize: 9 }}
        >
          {formatQuantityText(edge.times[edge.times.length - 1] ?? edge.transition)}
        </text>
      </svg>

      <div className="flex flex-col gap-2">
        <Readout
          latexSymbol={direction === 'rising' ? 't_r' : 't_f'}
          quantity={edge.transition}
          origin="derived"
          tagLabel={t('ui.gpio.edge.transition')}
        />
        <Readout
          latexSymbol={direction === 'rising' ? 't_{IH}' : 't_{IL}'}
          quantity={edge.logicDelay}
          origin="derived"
          tagLabel={t('ui.gpio.edge.delay')}
        />
      </div>
      <p className="text-xs text-dim">
        {t(`ui.gpio.edge.explain.${direction}`, { threshold: formatQuantityText(edge.threshold) })}
      </p>
    </figure>
  );
}
