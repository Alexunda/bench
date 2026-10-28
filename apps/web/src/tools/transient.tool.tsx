import {
  AMPERE,
  capacitorStep,
  formatQuantityText,
  inductorStep,
  type Quantity,
  rcTimeConstant,
  rlTimeConstant,
  scale,
  SECOND,
  solve,
  sweep,
  toBaseValue,
  type Unit,
  VOLT,
} from '@bench/core';
import { useMemo } from 'react';

import { Plot } from '../components/Plot.js';
import { useLocale } from '../i18n/locale.js';
import { fitLinear, stepSpan } from '../plot/axes.js';
import { tickFormatter } from '../plot/format.js';
import { useReveal } from '../plot/useReveal.js';
import type { ToolManifest, ToolVariant, ToolVisualiseProps } from './types.js';

/**
 * RC and RL step responses: how long a capacitor takes to charge, or an inductor's current to
 * build, and where it is at any moment.
 *
 * Charging and discharging are the same equation — the start and the end trade places — so they
 * are presets rather than variants. The curve draws itself from the left at the pace of the
 * charge, which is the one place in a calculator where motion says something.
 */

interface Step {
  readonly relation: typeof capacitorStep;
  readonly initial: string;
  readonly final: string;
  readonly at: string;
  readonly unit: Unit;
}

const CAPACITOR: Step = {
  relation: capacitorStep,
  initial: 'V0',
  final: 'Vinf',
  at: 'Vt',
  unit: VOLT,
};
const INDUCTOR: Step = {
  relation: inductorStep,
  initial: 'I0',
  final: 'Iinf',
  at: 'It',
  unit: AMPERE,
};

const VARIANTS: readonly ToolVariant[] = [
  {
    id: 'rc',
    label: { da: 'RC: kondensatorspænding', en: 'RC: capacitor voltage' },
    relations: [rcTimeConstant, capacitorStep],
    variables: ['R', 'C', 'tau', 'V0', 'Vinf', 't', 'Vt'],
    // 10 kΩ and 100 µF: τ = 1 s, slow enough to watch, and after one τ the 63% everyone quotes.
    example: { R: '10k', C: '100u', V0: '0', Vinf: '5V', t: '1' },
    presets: [
      { id: 'charge', label: { da: 'Opladning', en: 'Charge' }, values: { V0: '0', Vinf: '5V' } },
      {
        id: 'discharge',
        label: { da: 'Afladning', en: 'Discharge' },
        values: { V0: '5V', Vinf: '0' },
      },
    ],
  },
  {
    id: 'rl',
    label: { da: 'RL: spolestrøm', en: 'RL: inductor current' },
    relations: [rlTimeConstant, inductorStep],
    variables: ['Lind', 'R', 'tau', 'I0', 'Iinf', 't', 'It'],
    // 10 mH and 100 Ω: τ = 100 µs, building toward 50 mA — 5 V across the 100 Ω, once settled.
    example: { Lind: '10m', R: '100', I0: '0', Iinf: '50m', t: '100u' },
    presets: [
      {
        id: 'switch-on',
        label: { da: 'Tænd', en: 'Switch on' },
        values: { I0: '0', Iinf: '50m' },
      },
      {
        id: 'switch-off',
        label: { da: 'Sluk', en: 'Switch off' },
        values: { I0: '50m', Iinf: '0' },
      },
    ],
  },
];

const POINTS = 161;
const DRAW_MILLISECONDS = 1600;

function StepCurve({ outcome, variant }: ToolVisualiseProps) {
  const { t } = useLocale();
  const step = variant === 'rl' ? INDUCTOR : CAPACITOR;
  const tau = outcome.values.get('tau');
  const start = outcome.values.get(step.initial);
  const end = outcome.values.get(step.final);
  const instant = outcome.values.get('t');
  const reading = outcome.values.get(step.at);

  const curve = useMemo(() => {
    if (!tau || !start || !end) return undefined;
    const seconds = toBaseValue(tau);
    if (!(seconds > 0) || !Number.isFinite(seconds)) return undefined;

    const span = stepSpan(seconds, instant ? toBaseValue(instant) : undefined);
    const given = [
      { id: 'tau', value: tau },
      { id: step.initial, value: start },
      { id: step.final, value: end },
    ];
    const points = sweep({
      relations: [step.relation],
      given,
      over: 't',
      from: scale(tau, 0),
      to: scale(tau, span),
      points: POINTS,
      scale: 'linear',
    });

    // Where the curve stands after each whole time constant, read off the relation itself.
    const multiples = [1, 2, 3, 4, 5].map((n) => {
      const value = solve({
        relations: [step.relation],
        given: [...given, { id: 't', value: scale(tau, n) }],
      }).values.get(step.at);
      return { n, time: toBaseValue(scale(tau, n)), value };
    });

    return {
      span: toBaseValue(scale(tau, span)),
      times: points.map((point) => toBaseValue(point.at)),
      values: points.map((point) => {
        const value = point.values.get(step.at);
        return value ? toBaseValue(value) : Number.NaN;
      }),
      multiples,
    };
  }, [tau, start, end, instant, step]);

  const key = curve ? `${curve.span}:${curve.values[0]}:${curve.values[POINTS - 1]}` : '';
  const [progress, replay] = useReveal(key, DRAW_MILLISECONDS);

  if (!curve || !start || !end)
    return <p className="text-sm text-dim">{t('ui.transient.empty')}</p>;

  const y = fitLinear([toBaseValue(start), toBaseValue(end), ...curve.values]);
  const symbol = (value: Quantity | undefined) => (value ? formatQuantityText(value) : '');

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t(variant === 'rl' ? 'ui.transient.titleRl' : 'ui.transient.titleRc')}
        </h2>
        <button
          type="button"
          onClick={replay}
          className="min-h-9 rounded-sm border border-line px-3 py-1.5 text-xs text-dim hover:border-signal hover:text-ink"
        >
          {t('ui.transient.replay')}
        </button>
      </div>
      <Plot
        label={t(variant === 'rl' ? 'ui.transient.labelRl' : 'ui.transient.labelRc')}
        x={{ scale: 'linear', min: 0, max: curve.span }}
        y={y}
        formatX={tickFormatter(SECOND)}
        formatY={tickFormatter(step.unit)}
        series={[
          {
            id: 'step',
            label: t(variant === 'rl' ? 'ui.transient.seriesRl' : 'ui.transient.seriesRc'),
            xs: curve.times,
            ys: curve.values,
            colour: 'var(--color-trace-1)',
            reveal: progress,
          },
        ]}
        markers={[
          ...curve.multiples.map((one) => ({
            id: `tau${one.n}`,
            kind: 'vertical' as const,
            x: one.time,
            label: t('ui.transient.tauMark', { n: one.n }),
          })),
          {
            id: 'final',
            kind: 'horizontal' as const,
            y: toBaseValue(end),
            label: symbol(end),
          },
          ...(instant && reading && progress >= 1
            ? [
                {
                  id: 'here',
                  kind: 'point' as const,
                  x: toBaseValue(instant),
                  y: toBaseValue(reading),
                },
              ]
            : []),
        ]}
      />
      <ul className="grid grid-cols-5 gap-1 font-mono text-xs text-dim">
        {curve.multiples.map((one) => (
          <li key={one.n} className="flex flex-col">
            <span>{t('ui.transient.tauMark', { n: one.n })}</span>
            <span className="text-ink">{symbol(one.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'transient',
  title: { da: 'RC- og RL-indsvingning', en: 'RC and RL transients' },
  blurb: {
    da: 'Tidskonstanten, og hvor langt en kondensator er nået med at lade op — eller en spoles strøm med at bygge sig op — på et givet tidspunkt.',
    en: 'The time constant, and how far a capacitor has charged — or an inductor’s current has built — at any moment.',
  },
  category: 'ac',
  courses: ['34600'],
  keywords: {
    da: [
      'tidskonstant',
      'tau',
      'opladning',
      'afladning',
      'kondensator',
      'spole',
      'indsvingning',
      'rc',
      'rl',
    ],
    en: [
      'time constant',
      'tau',
      'charge',
      'discharge',
      'capacitor',
      'inductor',
      'transient',
      'step response',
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
  visualise: StepCurve,
};
