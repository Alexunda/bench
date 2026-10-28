import {
  capacitiveReactance,
  HERTZ,
  inductiveReactance,
  OHM,
  type Quantity,
  quantity,
  type Relation,
  sweep,
  toBaseValue,
} from '@bench/core';
import { useMemo } from 'react';

import { Plot } from '../components/Plot.js';
import { useLocale } from '../i18n/locale.js';
import { type Axis, aroundCorner, decadesAround } from '../plot/axes.js';
import { tickFormatter } from '../plot/format.js';
import type { ToolManifest, ToolVisualiseProps } from './types.js';

/**
 * Capacitive and inductive reactance at one frequency, and across six decades of them.
 *
 * On log–log axes both are straight lines of opposite slope — a capacitor's reactance falls a
 * decade per decade, an inductor's rises — which is the whole story of every filter after this.
 */

const POINTS = 121;

/** One reactance across the axis, or nothing if its component is not known. */
function across(
  relation: Relation,
  id: string,
  component: { readonly id: string; readonly value: Quantity | undefined },
  axis: Axis,
): { readonly xs: readonly number[]; readonly ys: readonly number[] } | undefined {
  if (!component.value) return undefined;
  const points = sweep({
    relations: [relation],
    given: [{ id: component.id, value: component.value }],
    over: 'f',
    from: quantity(axis.min, HERTZ),
    to: quantity(axis.max, HERTZ),
    points: POINTS,
    scale: 'log',
  });
  return {
    xs: points.map((point) => toBaseValue(point.at)),
    ys: points.map((point) => {
      const value = point.values.get(id);
      return value ? toBaseValue(value) : Number.NaN;
    }),
  };
}

function ReactancePlot({ outcome }: ToolVisualiseProps) {
  const { t } = useLocale();
  const frequency = outcome.values.get('f');
  const capacitance = outcome.values.get('C');
  const inductance = outcome.values.get('Lind');
  const xc = outcome.values.get('XC');
  const xl = outcome.values.get('XL');

  const plot = useMemo(() => {
    if (!frequency || !(toBaseValue(frequency) > 0) || !Number.isFinite(toBaseValue(frequency))) {
      return undefined;
    }
    const axis = aroundCorner(toBaseValue(frequency), undefined);
    const capacitive = across(capacitiveReactance, 'XC', { id: 'C', value: capacitance }, axis);
    const inductive = across(inductiveReactance, 'XL', { id: 'Lind', value: inductance }, axis);
    const all = [...(capacitive?.ys ?? []), ...(inductive?.ys ?? [])].filter(
      (value) => value > 0 && Number.isFinite(value),
    );
    const y = all.length > 0 ? decadesAround(Math.min(...all), Math.max(...all)) : axis;
    return { axis, y, capacitive, inductive };
  }, [frequency, capacitance, inductance]);

  if (!plot || !frequency) return <p className="text-sm text-dim">{t('ui.reactance.empty')}</p>;
  const f = toBaseValue(frequency);

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.reactance.title')}
      </h2>
      <Plot
        label={t('ui.reactance.label')}
        x={plot.axis}
        y={plot.y}
        formatX={tickFormatter(HERTZ)}
        formatY={tickFormatter(OHM)}
        series={[
          ...(plot.capacitive
            ? [
                {
                  id: 'xc',
                  label: t('ui.reactance.capacitive'),
                  ...plot.capacitive,
                  colour: 'var(--color-trace-2)',
                },
              ]
            : []),
          ...(plot.inductive
            ? [
                {
                  id: 'xl',
                  label: t('ui.reactance.inductive'),
                  ...plot.inductive,
                  colour: 'var(--color-trace-3)',
                },
              ]
            : []),
        ]}
        markers={[
          { id: 'f', kind: 'vertical', x: f },
          ...(xc ? [{ id: 'xc', kind: 'point' as const, x: f, y: toBaseValue(xc) }] : []),
          ...(xl ? [{ id: 'xl', kind: 'point' as const, x: f, y: toBaseValue(xl) }] : []),
        ]}
      />
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'reactance',
  title: { da: 'Reaktans', en: 'Reactance' },
  blurb: {
    da: 'Hvor meget en kondensator og en spole modsætter sig vekselstrøm ved en given frekvens — og hvordan det ændrer sig med frekvensen.',
    en: 'How much a capacitor and an inductor oppose alternating current at a frequency — and how that changes with it.',
  },
  category: 'ac',
  courses: ['34600'],
  keywords: {
    da: [
      'reaktans',
      'kondensator',
      'spole',
      'induktans',
      'kapacitans',
      'impedans',
      'xc',
      'xl',
      'vekselstrøm',
    ],
    en: [
      'reactance',
      'capacitor',
      'inductor',
      'inductance',
      'capacitance',
      'impedance',
      'xc',
      'xl',
      'ac',
    ],
  },
  relations: [capacitiveReactance, inductiveReactance],
  rules: [],
  variables: ['f', 'C', 'XC', 'Lind', 'XL'],
  // 100 nF and 10 mH at 1 kHz: 1.59 kΩ against 62.8 Ω.
  example: { f: '1k', C: '100n', Lind: '10m' },
  eSeries: 'E12',
  visualise: ReactancePlot,
};
