import {
  formatQuantityText,
  type Relation,
  sineWave,
  squareWave,
  toBaseValue,
  triangularWave,
  VOLT,
  waveformPeakToPeak,
} from '@bench/core';
import { useMemo } from 'react';

import { Plot } from '../components/Plot.js';
import { useLocale } from '../i18n/locale.js';
import { fitLinear } from '../plot/axes.js';
import { tickFormatter } from '../plot/format.js';
import { type WaveShape, wavePoints } from '../plot/waves.js';
import type { ToolManifest, ToolVariant, ToolVisualiseProps } from './types.js';

/**
 * Peak, peak-to-peak, RMS and rectified average for a sine, a square, a triangle and a sawtooth.
 *
 * Switching waveform keeps the peak you typed, so the comparison worth making — the same 10 V
 * peak is 7.07 V RMS as a sine, 10 V as a square and 5.77 V as a triangle — is one click.
 */

const ROWS = ['Vp', 'Vpp', 'Vrms', 'Vavg'];
const EXAMPLE = { Vp: '10V' };

function variant(id: WaveShape, label: ToolVariant['label'], relation: Relation): ToolVariant {
  return {
    id,
    label,
    relations: [waveformPeakToPeak, relation],
    variables: ROWS,
    example: EXAMPLE,
  };
}

const VARIANTS: readonly ToolVariant[] = [
  variant('sine', { da: 'Sinus', en: 'Sine' }, sineWave),
  variant('square', { da: 'Firkant', en: 'Square' }, squareWave),
  // A triangle and a sawtooth share one relation: every voltage is visited equally often by both.
  variant('triangle', { da: 'Trekant', en: 'Triangle' }, triangularWave),
  variant('sawtooth', { da: 'Savtak', en: 'Sawtooth' }, triangularWave),
];

const SHAPES: readonly WaveShape[] = ['sine', 'square', 'triangle', 'sawtooth'];

function WavePicture({ outcome, variant: active }: ToolVisualiseProps) {
  const { t } = useLocale();
  const shape = SHAPES.find((one) => one === active) ?? 'sine';
  const peak = outcome.values.get('Vp');
  const rms = outcome.values.get('Vrms');
  const average = outcome.values.get('Vavg');

  const points = useMemo(
    () =>
      peak && Number.isFinite(toBaseValue(peak)) ? wavePoints(shape, toBaseValue(peak)) : undefined,
    [peak, shape],
  );
  if (!points || !peak) return <p className="text-sm text-dim">{t('ui.waveform.empty')}</p>;

  // Each level's label has its own corner, because on a square wave all three coincide.
  const level = (
    id: string,
    value: typeof peak | undefined,
    key: string,
    colour: string,
    place: { readonly labelAt: 'start' | 'end'; readonly labelBelow: boolean },
  ) =>
    value
      ? [
          {
            id,
            kind: 'horizontal' as const,
            y: toBaseValue(value),
            label: t(key, { value: formatQuantityText(value) }),
            colour,
            ...place,
          },
        ]
      : [];

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.waveform.title')}
      </h2>
      <Plot
        label={t('ui.waveform.label')}
        x={{ scale: 'linear', min: 0, max: 1 }}
        xTicks={[0, 0.5, 1]}
        y={fitLinear(points.values)}
        formatX={(phase) =>
          t(
            phase === 0
              ? 'ui.waveform.start'
              : phase === 1
                ? 'ui.waveform.period'
                : 'ui.waveform.half',
          )
        }
        formatY={tickFormatter(VOLT)}
        series={[
          {
            id: 'wave',
            label: t('ui.waveform.series'),
            xs: points.phases,
            ys: points.values,
            colour: 'var(--color-trace-1)',
          },
        ]}
        markers={[
          ...level('peak', peak, 'ui.waveform.peak', 'var(--color-dim)', {
            labelAt: 'end',
            labelBelow: false,
          }),
          ...level('rms', rms, 'ui.waveform.rms', 'var(--color-trace-2)', {
            labelAt: 'start',
            labelBelow: false,
          }),
          ...level('average', average, 'ui.waveform.average', 'var(--color-trace-3)', {
            labelAt: 'end',
            labelBelow: true,
          }),
        ]}
      />
      <p className="text-sm text-dim">{t('ui.waveform.note')}</p>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'waveform',
  title: { da: 'RMS, top og middelværdi', en: 'RMS, peak and average' },
  blurb: {
    da: 'Top, top-til-top, effektivværdi og ensrettet middelværdi for sinus, firkant, trekant og savtak.',
    en: 'Peak, peak-to-peak, RMS and rectified average for a sine, a square, a triangle and a sawtooth.',
  },
  category: 'ac',
  courses: ['34600'],
  keywords: {
    da: [
      'rms',
      'effektivværdi',
      'topværdi',
      'top-til-top',
      'middelværdi',
      'sinus',
      'firkant',
      'trekant',
      'savtak',
      'formfaktor',
    ],
    en: [
      'rms',
      'peak',
      'peak-to-peak',
      'average',
      'sine',
      'square',
      'triangle',
      'sawtooth',
      'waveform',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  example: {},
  variants: VARIANTS,
  eSeries: 'E24',
  visualise: WavePicture,
};
