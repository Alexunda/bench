import {
  amplitudeRatioToDecibels,
  convert,
  cornerFrequency,
  DEGREE,
  formatQuantityText,
  HERTZ,
  highPassFilter,
  lowPassFilter,
  quantity,
  RATIO,
  rcTimeConstant,
  type Relation,
  rlTimeConstant,
  solve,
  sweep,
  toBaseValue,
} from '@bench/core';
import { useMemo } from 'react';

import { Plot } from '../components/Plot.js';
import { useLocale } from '../i18n/locale.js';
import { aroundCorner, fitLinear } from '../plot/axes.js';
import { tickFormatter } from '../plot/format.js';
import type { ToolManifest, ToolVariant, ToolVisualiseProps } from './types.js';

/**
 * First-order RC and RL filters, with a Bode plot of magnitude and phase.
 *
 * Four variants, one question: what comes out of this filter at this frequency. The corner is
 * reached through the time constant, so an RC and an RL filter differ only in their first line;
 * the response after the corner is the same pair of formulas for both.
 *
 * The plot is the response relation solved at 241 frequencies across six decades — not a curve
 * drawn from a second copy of the formula — so the dot on it is the readout above it.
 */

const RC = [rcTimeConstant, cornerFrequency] as const;
const RL = [rlTimeConstant, cornerFrequency] as const;
const RC_ROWS = ['R', 'C', 'tau', 'fc', 'f', 'gain', 'phase'];
const RL_ROWS = ['Lind', 'R', 'tau', 'fc', 'f', 'gain', 'phase'];
// Both examples put the corner at 1.59 kHz and ask about 1 kHz, just inside the pass band of a
// low-pass, so switching between them changes the circuit and not the answer.
const RC_EXAMPLE = { R: '1k', C: '100n', f: '1k' };
const RL_EXAMPLE = { Lind: '10m', R: '100', f: '1k' };

const VARIANTS: readonly ToolVariant[] = [
  {
    id: 'rc-low-pass',
    label: { da: 'RC-lavpas', en: 'RC low-pass' },
    relations: [...RC, lowPassFilter],
    variables: RC_ROWS,
    example: RC_EXAMPLE,
  },
  {
    id: 'rc-high-pass',
    label: { da: 'RC-højpas', en: 'RC high-pass' },
    relations: [...RC, highPassFilter],
    variables: RC_ROWS,
    example: RC_EXAMPLE,
  },
  {
    id: 'rl-low-pass',
    label: { da: 'RL-lavpas', en: 'RL low-pass' },
    relations: [...RL, lowPassFilter],
    variables: RL_ROWS,
    example: RL_EXAMPLE,
  },
  {
    id: 'rl-high-pass',
    label: { da: 'RL-højpas', en: 'RL high-pass' },
    relations: [...RL, highPassFilter],
    variables: RL_ROWS,
    example: RL_EXAMPLE,
  },
];

function responseOf(variant: string | undefined): Relation {
  return variant?.endsWith('high-pass') ? highPassFilter : lowPassFilter;
}

const POINTS = 241;

function BodePlot({ outcome, variant }: ToolVisualiseProps) {
  const { t } = useLocale();
  const corner = outcome.values.get('fc');
  const asked = outcome.values.get('f');
  const response = responseOf(variant);

  const plot = useMemo(() => {
    if (!corner || !(toBaseValue(corner) > 0) || !Number.isFinite(toBaseValue(corner))) {
      return undefined;
    }
    const fc = toBaseValue(corner);
    const f = asked && toBaseValue(asked) > 0 ? toBaseValue(asked) : fc;
    const axis = aroundCorner(fc, f);

    const points = sweep({
      relations: [response],
      given: [{ id: 'fc', value: corner }],
      over: 'f',
      from: quantity(axis.min, HERTZ),
      to: quantity(axis.max, HERTZ),
      points: POINTS,
      scale: 'log',
    });
    const at = (id: string) =>
      points.map((point) => {
        const value = point.values.get(id);
        if (!value) return Number.NaN;
        return id === 'phase' ? convert(value, DEGREE).value : toBaseValue(value);
      });
    const decibels = at('gain').map(amplitudeRatioToDecibels);

    // The marker at the corner reads the response there, rather than assuming −3 dB.
    const atCorner = solve({
      relations: [response],
      given: [
        { id: 'fc', value: corner },
        { id: 'f', value: corner },
      ],
    }).values.get('gain');

    const here = solve({
      relations: [response],
      given: [
        { id: 'fc', value: corner },
        { id: 'f', value: quantity(f, HERTZ) },
      ],
    }).values;
    const hereGain = here.get('gain');
    const herePhase = here.get('phase');

    return {
      axis,
      fc,
      f,
      frequencies: points.map((point) => toBaseValue(point.at)),
      decibels,
      phases: at('phase'),
      cornerDb: atCorner ? amplitudeRatioToDecibels(toBaseValue(atCorner)) : undefined,
      hereDb: hereGain ? amplitudeRatioToDecibels(toBaseValue(hereGain)) : undefined,
      herePhase: herePhase ? convert(herePhase, DEGREE).value : undefined,
    };
  }, [corner, asked, response]);

  if (!plot) return <p className="text-sm text-dim">{t('ui.filter.empty')}</p>;

  const magnitude = fitLinear([...plot.decibels.filter((db) => db > -120), 0]);
  const lowPass = response === lowPassFilter;
  const phase = lowPass
    ? { scale: 'linear' as const, min: -90, max: 0 }
    : { scale: 'linear' as const, min: 0, max: 90 };
  const hertz = tickFormatter(HERTZ);
  const cornerLabel = t('ui.filter.cornerMark', {
    value: formatQuantityText(quantity(plot.fc, HERTZ)),
  });

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.filter.bode')}
      </h2>
      <Plot
        label={t('ui.filter.magnitudeLabel')}
        x={plot.axis}
        y={magnitude}
        formatX={hertz}
        formatY={tickFormatter(RATIO, 'dB')}
        series={[
          {
            id: 'gain',
            label: t('ui.filter.magnitude'),
            xs: plot.frequencies,
            ys: plot.decibels,
            colour: 'var(--color-trace-1)',
          },
        ]}
        markers={[
          { id: 'fc', kind: 'vertical', x: plot.fc, label: cornerLabel },
          ...(plot.cornerDb === undefined
            ? []
            : [
                {
                  id: 'minus3',
                  kind: 'horizontal' as const,
                  y: plot.cornerDb,
                  label: t('ui.filter.gainDb', {
                    value: formatQuantityText(quantity(plot.cornerDb, RATIO), {
                      significantFigures: 2,
                    }),
                  }),
                },
              ]),
          ...(plot.hereDb === undefined
            ? []
            : [{ id: 'here', kind: 'point' as const, x: plot.f, y: plot.hereDb }]),
        ]}
      />
      <Plot
        label={t('ui.filter.phaseLabel')}
        x={plot.axis}
        y={phase}
        yTicks={lowPass ? [-90, -45, 0] : [0, 45, 90]}
        formatX={hertz}
        formatY={tickFormatter(DEGREE)}
        height={160}
        series={[
          {
            id: 'phase',
            label: t('ui.filter.phase'),
            xs: plot.frequencies,
            ys: plot.phases,
            colour: 'var(--color-trace-2)',
          },
        ]}
        markers={[
          { id: 'fc', kind: 'vertical', x: plot.fc },
          ...(plot.herePhase === undefined
            ? []
            : [{ id: 'here', kind: 'point' as const, x: plot.f, y: plot.herePhase }]),
        ]}
      />
      <p className="text-sm text-dim">
        {t(lowPass ? 'ui.filter.lowPassNote' : 'ui.filter.highPassNote')}
      </p>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'filter',
  title: { da: 'RC- og RL-filtre', en: 'RC and RL filters' },
  blurb: {
    da: 'Hvor meget af et signal kommer igennem ved en frekvens — og hvor meget forsinket? Med Bode-plot af amplitude og fase.',
    en: 'How much of a signal gets through at a frequency — and how late? With a Bode plot of magnitude and phase.',
  },
  category: 'ac',
  courses: ['34600'],
  keywords: {
    da: [
      'filter',
      'lavpas',
      'højpas',
      'bode',
      'knækfrekvens',
      'grænsefrekvens',
      'fase',
      'db',
      'rc',
      'rl',
    ],
    en: [
      'filter',
      'low-pass',
      'high-pass',
      'bode',
      'corner frequency',
      'cutoff',
      'phase',
      'db',
      'rc',
      'rl',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  example: {},
  variants: VARIANTS,
  eSeries: 'E12',
  visualise: BodePlot,
  // |H| is the ratio the relation states; decibels ride along as a reading, because a decibel
  // is a function of a ratio rather than a unit (ADR 0012).
  annotate: ({ id, value, t }) => {
    if (id !== 'gain' || !(toBaseValue(value) > 0)) return undefined;
    const db = quantity(amplitudeRatioToDecibels(toBaseValue(value)), RATIO);
    return t('ui.filter.gainDb', { value: formatQuantityText(db) });
  },
};
