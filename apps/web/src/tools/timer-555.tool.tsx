import {
  add,
  capacitorStep,
  frequencyPeriod,
  multiply,
  type Quantity,
  quantity,
  rcTimeConstant,
  requireSolved,
  SECOND,
  solve,
  sweep,
  TIMER555_THRESHOLD,
  TIMER555_TRIGGER,
  timer555Astable,
  timer555Monostable,
  toBaseValue,
  VOLT,
} from '@bench/core';
import { useMemo } from 'react';

import { Plot } from '../components/Plot.js';
import { useLocale } from '../i18n/locale.js';
import { tickFormatter } from '../plot/format.js';
import type { ToolManifest, ToolVariant, ToolVisualiseProps } from './types.js';

/**
 * The NE555 timer, astable and monostable.
 *
 * Its timing diagram is the step-response relation run between the chip's two comparator
 * levels — which is all a 555 is: an RC circuit charging toward the supply, cut off at ⅔ and
 * restarted at ⅓. The supply cancels out of every formula, so the diagram is drawn in units of it.
 */

const VARIANTS: readonly ToolVariant[] = [
  {
    id: 'astable',
    label: { da: 'Astabil', en: 'Astable' },
    relations: [timer555Astable, frequencyPeriod],
    variables: ['RA', 'RB', 'C', 'tH', 'tL', 'T', 'f', 'duty'],
    // 1 kΩ, 10 kΩ and 10 µF: a 6.87 Hz blink at 52% — slow enough to see on an LED.
    example: { RA: '1k', RB: '10k', C: '10u' },
    presets: [
      {
        id: 'design',
        label: { da: 'Design ud fra f og D', en: 'Design from f and D' },
        values: { RA: '', RB: '', C: '10n', f: '1k', duty: '60' },
      },
    ],
  },
  {
    id: 'monostable',
    label: { da: 'Monostabil', en: 'Monostable' },
    relations: [timer555Monostable],
    variables: ['RA', 'C', 'tw'],
    // 100 kΩ and 10 µF: ln 3 seconds, a little under the datasheet's 1.1.
    example: { RA: '100k', C: '10u' },
  },
];

/** The supply, as the unit the diagram is drawn in: none of the timing depends on it. */
const SUPPLY = quantity(1, VOLT);
const EMPTY = quantity(0, VOLT);
const POINTS = 60;

function chargeCurve(
  from: Quantity,
  toward: Quantity,
  resistance: Quantity,
  capacitance: Quantity,
  duration: Quantity,
): { readonly times: readonly number[]; readonly volts: readonly number[] } {
  const tau = requireSolved(
    solve({
      relations: [rcTimeConstant],
      given: [
        { id: 'R', value: resistance },
        { id: 'C', value: capacitance },
      ],
    }),
    'tau',
  );
  const points = sweep({
    relations: [capacitorStep],
    given: [
      { id: 'V0', value: from },
      { id: 'Vinf', value: toward },
      { id: 'tau', value: tau },
    ],
    over: 't',
    from: quantity(0, SECOND),
    to: duration,
    points: POINTS,
    scale: 'linear',
  });
  return {
    times: points.map((point) => toBaseValue(point.at)),
    volts: points.map((point) => toBaseValue(point.values.get('Vt') ?? EMPTY)),
  };
}

function positive(...values: readonly (Quantity | undefined)[]): boolean {
  return values.every(
    (value) => value !== undefined && toBaseValue(value) > 0 && Number.isFinite(toBaseValue(value)),
  );
}

function TimingDiagram({ outcome, variant }: ToolVisualiseProps) {
  const { t } = useLocale();
  const values = outcome.values;
  const ra = values.get('RA');
  const rb = values.get('RB');
  const c = values.get('C');
  const high = values.get('tH');
  const low = values.get('tL');
  const pulse = values.get('tw');
  const monostable = variant === 'monostable';

  const diagram = useMemo(() => {
    const trigger = toBaseValue(multiply(TIMER555_TRIGGER, SUPPLY));
    const threshold = toBaseValue(multiply(TIMER555_THRESHOLD, SUPPLY));

    if (monostable) {
      if (!ra || !c || !pulse || !positive(ra, c, pulse)) return undefined;
      const width = toBaseValue(pulse);
      const charge = chargeCurve(EMPTY, SUPPLY, ra, c, pulse);
      // At ⅔ the discharge transistor empties the capacitor at once, and the output drops.
      return {
        span: width * 1.5,
        capacitor: {
          xs: [...charge.times, width, width * 1.5],
          ys: [...charge.volts, 0, 0],
        },
        output: { xs: [0, width, width, width * 1.5], ys: [1, 1, 0, 0] },
        levels: [trigger, threshold],
      };
    }

    if (!ra || !rb || !c || !high || !low || !positive(ra, rb, c, high, low)) return undefined;
    const tH = toBaseValue(high);
    const period = tH + toBaseValue(low);
    const charging = chargeCurve(multiply(TIMER555_TRIGGER, SUPPLY), SUPPLY, add(ra, rb), c, high);
    const discharging = chargeCurve(multiply(TIMER555_THRESHOLD, SUPPLY), EMPTY, rb, c, low);
    const cycle = {
      xs: [...charging.times, ...discharging.times.map((time) => time + tH)],
      ys: [...charging.volts, ...discharging.volts],
    };
    return {
      span: period * 2,
      capacitor: {
        xs: [...cycle.xs, ...cycle.xs.map((time) => time + period)],
        ys: [...cycle.ys, ...cycle.ys],
      },
      output: {
        xs: [0, tH, tH, period, period, period + tH, period + tH, period * 2],
        ys: [1, 1, 0, 0, 1, 1, 0, 0],
      },
      levels: [trigger, threshold],
    };
  }, [monostable, ra, rb, c, high, low, pulse]);

  if (!diagram) return <p className="text-sm text-dim">{t('ui.timer.empty')}</p>;

  const [trigger, threshold] = diagram.levels;
  const supplyLabel = (value: number) =>
    value === 0
      ? '0'
      : value === trigger
        ? t('ui.timer.trigger')
        : value === threshold
          ? t('ui.timer.threshold')
          : t('ui.timer.supply');

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.timer.title')}
      </h2>
      <Plot
        label={t(monostable ? 'ui.timer.monostableLabel' : 'ui.timer.astableLabel')}
        x={{ scale: 'linear', min: 0, max: diagram.span }}
        y={{ scale: 'linear', min: -0.06, max: 1.06 }}
        yTicks={[0, trigger ?? 0, threshold ?? 0, 1]}
        formatX={tickFormatter(SECOND)}
        formatY={supplyLabel}
        series={[
          {
            id: 'output',
            label: t('ui.timer.output'),
            xs: diagram.output.xs,
            ys: diagram.output.ys,
            colour: 'var(--color-trace-1)',
          },
          {
            id: 'capacitor',
            label: t('ui.timer.capacitor'),
            xs: diagram.capacitor.xs,
            ys: diagram.capacitor.ys,
            colour: 'var(--color-trace-2)',
          },
        ]}
      />
      <p className="text-sm text-dim">
        {t(monostable ? 'ui.timer.monostableNote' : 'ui.timer.astableNote')}
      </p>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'timer-555',
  title: { da: '555-timer', en: '555 timer' },
  blurb: {
    da: 'Astabil eller monostabil: hvilke modstande og hvilken kondensator giver den frekvens, det tastforhold eller den pulslængde, du skal bruge?',
    en: 'Astable or monostable: which resistors and capacitor give the frequency, duty cycle or pulse width you need?',
  },
  category: 'semiconductor',
  courses: ['34600'],
  keywords: {
    da: [
      '555',
      'ne555',
      'timer',
      'astabil',
      'monostabil',
      'oscillator',
      'blinker',
      'pulslængde',
      'tastforhold',
    ],
    en: [
      '555',
      'ne555',
      'timer',
      'astable',
      'monostable',
      'oscillator',
      'blinker',
      'pulse width',
      'duty cycle',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  example: {},
  variants: VARIANTS,
  eSeries: 'E12',
  visualise: TimingDiagram,
};
