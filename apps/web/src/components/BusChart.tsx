import { type BusSweep, formatQuantityText, toBaseValue } from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import { type PlotBounds, plotPoints, plotX, plotY } from '../sim/geometry.js';

/**
 * Bus voltage against total load current, as the load is scaled up past brownout.
 *
 * Two curves, because the gap between them is the lesson. The upper one is the source's own
 * terminals, sagging only by what its internal resistance takes; the lower one is the chosen
 * rail, which loses the cable on top. A calculator that lumps everything at one point can
 * draw the first. Only a model of the run can draw the second.
 *
 * Warm colours mark the tolerance and the brownout point and nothing else: ADR 0010 keeps the
 * warm end of the palette for limits.
 */

const BOX = { width: 560, height: 220 };
const PAD = { left: 52, right: 14, top: 14, bottom: 30 };

export function BusChart({
  sweep,
  railLabel,
}: {
  readonly sweep: BusSweep;
  readonly railLabel: string;
}) {
  const { t } = useLocale();
  const plot = {
    width: BOX.width - PAD.left - PAD.right,
    height: BOX.height - PAD.top - PAD.bottom,
  };

  const totals = sweep.points.map((point) => toBaseValue(point.total));
  const rails = sweep.points.map((point) => toBaseValue(point.rail));
  const terminals = sweep.points.map((point) => toBaseValue(point.terminal));
  const threshold = toBaseValue(sweep.threshold);
  const top = Math.max(...terminals, threshold);
  const bottom = Math.min(...rails, threshold);
  const margin = (top - bottom) * 0.08 || top * 0.05 || 1;

  const bounds: PlotBounds = {
    xMin: 0,
    xMax: Math.max(...totals) || 1,
    yMin: bottom - margin,
    yMax: top + margin,
  };
  const x = (value: number) => PAD.left + plotX(value, bounds, plot);
  const y = (value: number) => PAD.top + plotY(value, bounds, plot);

  const operating = sweep.operating;
  const brownout = sweep.brownout;
  const label = { fill: 'var(--color-dim)', fontSize: 10 };

  return (
    <figure className="flex flex-col gap-2">
      <svg
        viewBox={`0 0 ${BOX.width} ${BOX.height}`}
        role="img"
        aria-label={t('ui.bus.chart.label')}
        className="w-full rounded-sm border border-line bg-inset"
      >
        <line
          x1={PAD.left}
          x2={BOX.width - PAD.right}
          y1={y(threshold)}
          y2={y(threshold)}
          style={{ stroke: 'var(--color-caution)' }}
          strokeDasharray="6 4"
        />
        <text
          x={PAD.left - 6}
          y={y(threshold) + 3}
          textAnchor="end"
          className="font-mono"
          style={label}
        >
          {formatQuantityText(sweep.threshold)}
        </text>
        <text x={PAD.left - 6} y={y(top) + 3} textAnchor="end" className="font-mono" style={label}>
          {formatQuantityText(sweep.points[0]?.terminal ?? sweep.threshold)}
        </text>

        <g transform={`translate(${PAD.left} ${PAD.top})`}>
          <polyline
            points={plotPoints(totals, terminals, bounds, plot)}
            fill="none"
            style={{ stroke: 'var(--color-dim)' }}
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <polyline
            points={plotPoints(totals, rails, bounds, plot)}
            fill="none"
            style={{ stroke: 'var(--color-trace-1)' }}
            strokeWidth={2}
          />
        </g>

        <circle
          cx={x(toBaseValue(operating.total))}
          cy={y(toBaseValue(operating.rail))}
          r={4.5}
          style={{ fill: 'var(--color-ink)', stroke: 'var(--color-inset)' }}
          strokeWidth={2}
        />

        {brownout && (
          <>
            <line
              x1={x(toBaseValue(brownout.total))}
              x2={x(toBaseValue(brownout.total))}
              y1={PAD.top}
              y2={BOX.height - PAD.bottom}
              style={{ stroke: 'var(--color-danger)' }}
              strokeDasharray="3 3"
            />
            <circle
              cx={x(toBaseValue(brownout.total))}
              cy={y(toBaseValue(brownout.rail))}
              r={4.5}
              style={{ fill: 'var(--color-danger)' }}
            />
          </>
        )}

        <text x={PAD.left} y={BOX.height - 10} className="font-mono" style={label}>
          0
        </text>
        <text
          x={BOX.width - PAD.right}
          y={BOX.height - 10}
          textAnchor="end"
          className="font-mono"
          style={label}
        >
          {formatQuantityText(sweep.points[sweep.points.length - 1]?.total ?? operating.total)}
        </text>
        <text x={(PAD.left + BOX.width) / 2} y={BOX.height - 10} textAnchor="middle" style={label}>
          {t('ui.bus.chart.xAxis')}
        </text>
      </svg>

      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.6875rem] text-dim">
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-0.5 w-4"
            style={{ background: 'var(--color-trace-1)' }}
          />
          {railLabel}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-0 w-4 border-t border-dashed border-dim"
          />
          {t('ui.bus.chart.terminal')}
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-ink" />
          {t('ui.bus.chart.operating')}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-0 w-4 border-t border-dashed border-caution"
          />
          {t('ui.bus.chart.tolerance')}
        </span>
      </figcaption>
    </figure>
  );
}
