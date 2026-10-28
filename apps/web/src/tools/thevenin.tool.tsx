import {
  dividerUnloaded,
  formatQuantityText,
  OHM,
  ohmsLaw,
  type Quantity,
  scale,
  sweep,
  theveninDivider,
  theveninLoad,
  theveninMillman,
  toBaseValue,
  WATT,
} from '@bench/core';
import { useMemo } from 'react';

import { Plot } from '../components/Plot.js';
import { Junction, Resistor, Schematic, Source, Terminal, Wire } from '../components/Schematic.js';
import { useLocale } from '../i18n/locale.js';
import { fitLinear } from '../plot/axes.js';
import { tickFormatter } from '../plot/format.js';
import type { ToolManifest, ToolVariant, ToolVisualiseProps } from './types.js';

/**
 * Thévenin and Norton equivalents of two fixed networks, a load on them, and the most power
 * that load can take.
 *
 * Each network states only its own V_th and R_th; the equivalent, the load and maximum power
 * transfer are one relation for both. The load's voltage and power are Ohm's law, so the tool
 * includes `ohmsLaw` the way the conductor tool does.
 */

const LOAD_ROWS = ['Vth', 'Rth', 'IN', 'R', 'I', 'V', 'P', 'Pmax'];

const VARIANTS: readonly ToolVariant[] = [
  {
    id: 'divider',
    label: { da: 'Deler med seriemodstand', en: 'Divider with series resistor' },
    relations: [dividerUnloaded, theveninDivider, theveninLoad, ohmsLaw],
    variables: ['Vin', 'R1', 'R2', 'R3', ...LOAD_ROWS],
    // 12 V into two 10 kΩ legs and 1 kΩ out: 6 V behind 6 kΩ, into a 4.7 kΩ load.
    example: { Vin: '12V', R1: '10k', R2: '10k', R3: '1k', R: '4k7' },
  },
  {
    id: 'millman',
    label: { da: 'To kilder, fælles modstand', en: 'Two sources, shared resistor' },
    relations: [theveninMillman, theveninLoad, ohmsLaw],
    variables: ['V1', 'R1', 'V2', 'R2', 'R3', ...LOAD_ROWS],
    // 12 V behind 1 kΩ and 6 V behind 2 kΩ into 2 kΩ: 7.5 V behind 500 Ω.
    example: { V1: '12V', R1: '1k', V2: '6V', R2: '2k', R3: '2k', R: '1k' },
  },
];

/** Two decades of load either side of R_th, where the whole power-transfer hump lives. */
const LOAD_REACH = 100;
const POINTS = 161;

function text(value: Quantity | undefined): string | undefined {
  return value ? formatQuantityText(value) : undefined;
}

function TheveninPicture({ outcome, variant }: ToolVisualiseProps) {
  const { t } = useLocale();
  const values = outcome.values;
  const vth = values.get('Vth');
  const rth = values.get('Rth');
  const load = values.get('R');
  const power = values.get('P');

  const transfer = useMemo(() => {
    if (!vth || !rth || !(toBaseValue(rth) > 0) || !Number.isFinite(toBaseValue(rth))) {
      return undefined;
    }
    const points = sweep({
      relations: [theveninLoad, ohmsLaw],
      given: [
        { id: 'Vth', value: vth },
        { id: 'Rth', value: rth },
      ],
      over: 'R',
      from: scale(rth, 1 / LOAD_REACH),
      to: scale(rth, LOAD_REACH),
      points: POINTS,
      scale: 'log',
    });
    return {
      loads: points.map((point) => toBaseValue(point.at)),
      powers: points.map((point) => {
        const value = point.values.get('P');
        return value ? toBaseValue(value) : Number.NaN;
      }),
      axis: {
        scale: 'log' as const,
        min: toBaseValue(scale(rth, 1 / LOAD_REACH)),
        max: toBaseValue(scale(rth, LOAD_REACH)),
      },
    };
  }, [vth, rth]);

  const network =
    variant === 'millman' ? (
      <Schematic label={t('ui.thevenin.millmanLabel')} width={330} height={170}>
        <Wire
          points={[
            [40, 70],
            [40, 30],
            [75, 30],
          ]}
        />
        <Resistor from={[75, 30]} to={[135, 30]} name="R1" value={text(values.get('R1'))} />
        <Wire
          points={[
            [135, 30],
            [165, 30],
          ]}
        />
        <Resistor from={[165, 30]} to={[225, 30]} name="R2" value={text(values.get('R2'))} />
        <Wire
          points={[
            [225, 30],
            [260, 30],
            [260, 70],
          ]}
        />
        <Source x={40} y={85} name="V1" value={text(values.get('V1'))} />
        <Source x={260} y={85} name="V2" value={text(values.get('V2'))} />
        <Wire
          points={[
            [40, 100],
            [40, 145],
            [260, 145],
            [260, 100],
          ]}
        />
        <Wire
          points={[
            [150, 30],
            [150, 60],
          ]}
        />
        <Resistor
          from={[150, 60]}
          to={[150, 120]}
          name="R3"
          value={text(values.get('R3'))}
          side="right"
        />
        <Wire
          points={[
            [150, 120],
            [150, 145],
          ]}
        />
        <Junction x={150} y={30} />
        <Junction x={150} y={145} />
        <Terminal x={150} y={30} name="a" />
        <Terminal x={150} y={145} name="b" />
      </Schematic>
    ) : (
      <Schematic label={t('ui.thevenin.dividerLabel')} width={300} height={170}>
        <Wire
          points={[
            [40, 70],
            [40, 30],
            [65, 30],
          ]}
        />
        <Resistor from={[65, 30]} to={[125, 30]} name="R1" value={text(values.get('R1'))} />
        <Wire
          points={[
            [125, 30],
            [175, 30],
          ]}
        />
        <Resistor from={[175, 30]} to={[235, 30]} name="R3" value={text(values.get('R3'))} />
        <Wire
          points={[
            [235, 30],
            [270, 30],
          ]}
        />
        <Wire
          points={[
            [150, 30],
            [150, 60],
          ]}
        />
        <Resistor
          from={[150, 60]}
          to={[150, 120]}
          name="R2"
          value={text(values.get('R2'))}
          side="right"
        />
        <Wire
          points={[
            [150, 120],
            [150, 145],
          ]}
        />
        <Source x={40} y={85} name="Vin" value={text(values.get('Vin'))} />
        <Wire
          points={[
            [40, 100],
            [40, 145],
            [270, 145],
          ]}
        />
        <Junction x={150} y={30} />
        <Junction x={150} y={145} />
        <Terminal x={270} y={30} name="a" />
        <Terminal x={270} y={145} name="b" />
      </Schematic>
    );

  const equivalent = (
    <Schematic label={t('ui.thevenin.equivalentLabel')} width={300} height={170}>
      <Wire
        points={[
          [40, 70],
          [40, 30],
          [75, 30],
        ]}
      />
      <Resistor from={[75, 30]} to={[135, 30]} name="Rth" value={text(rth)} />
      <Wire
        points={[
          [135, 30],
          [230, 30],
          [230, 60],
        ]}
      />
      <Resistor from={[230, 60]} to={[230, 120]} name="RL" value={text(load)} side="right" />
      <Wire
        points={[
          [230, 120],
          [230, 145],
          [40, 145],
          [40, 100],
        ]}
      />
      <Source x={40} y={85} name="Vth" value={text(vth)} />
      <Terminal x={175} y={30} name="a" />
      <Terminal x={175} y={145} name="b" />
    </Schematic>
  );

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.thevenin.title')}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <figure className="flex flex-col gap-1">
          {network}
          <figcaption className="text-xs text-dim">{t('ui.thevenin.network')}</figcaption>
        </figure>
        <figure className="flex flex-col gap-1">
          {equivalent}
          <figcaption className="text-xs text-dim">{t('ui.thevenin.equivalent')}</figcaption>
        </figure>
      </div>

      {transfer && rth && (
        <Plot
          label={t('ui.thevenin.transferLabel')}
          x={transfer.axis}
          y={fitLinear([0, ...transfer.powers])}
          formatX={tickFormatter(OHM)}
          formatY={tickFormatter(WATT)}
          height={180}
          series={[
            {
              id: 'power',
              label: t('ui.thevenin.transfer'),
              xs: transfer.loads,
              ys: transfer.powers,
              colour: 'var(--color-trace-1)',
            },
          ]}
          markers={[
            {
              id: 'matched',
              kind: 'vertical',
              x: toBaseValue(rth),
              label: t('ui.thevenin.matched'),
            },
            ...(load && power
              ? [
                  {
                    id: 'here',
                    kind: 'point' as const,
                    x: toBaseValue(load),
                    y: toBaseValue(power),
                  },
                ]
              : []),
          ]}
        />
      )}
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'thevenin',
  title: { da: 'Thévenin og Norton', en: 'Thévenin and Norton' },
  blurb: {
    da: 'Reducér et lille netværk til én kilde og én modstand, sæt en belastning på, og se hvornår den får mest effekt.',
    en: 'Reduce a small network to one source and one resistor, put a load on it, and see when the load gets the most power.',
  },
  category: 'network',
  courses: ['34600'],
  keywords: {
    da: [
      'thevenin',
      'norton',
      'ækvivalent',
      'tomgangsspænding',
      'kortslutningsstrøm',
      'millman',
      'effekttilpasning',
      'maksimal effekt',
    ],
    en: [
      'thevenin',
      'norton',
      'equivalent',
      'open circuit',
      'short circuit',
      'millman',
      'maximum power transfer',
      'source transformation',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  example: {},
  variants: VARIANTS,
  eSeries: 'E24',
  visualise: TheveninPicture,
};
