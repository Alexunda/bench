import {
  fanOut,
  fanOutRule,
  formatQuantityText,
  noiseMargin,
  noiseMarginRule,
  toBaseValue,
  variables,
  VOLT,
} from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import { levelGeometry } from '../plot/levels.js';
import { tickFormatter } from '../plot/format.js';
import { LOGIC_FAMILY_PRESETS } from './presets/logic-families.js';
import type { ToolManifest, ToolVisualiseProps } from './types.js';

/**
 * Can this output drive that input — and how many of them?
 *
 * Two questions, answered from two datasheets: the levels have to leave a margin on both sides,
 * and the current has to go round. A family on each end of the wire, picked separately, because
 * the interesting cases are mixed ones: 74HC into 74LS is fine and limited to ten loads by the
 * LS inputs' low-level current; 74LS into 74HC has no high-level margin at all, which is why
 * 74HCT exists.
 *
 * The picture is the diagram every datasheet appnote draws: the driver's guaranteed bands beside
 * the receiver's thresholds, with the margins as the gaps between.
 */

const WIDTH = 320;
const HEIGHT = 220;
const OUT_X = 64;
const IN_X = 214;
const COLUMN = 72;

function LevelDiagram({ outcome }: ToolVisualiseProps) {
  const { t } = useLocale();
  const read = (id: string) => {
    const value = outcome.values.get(id);
    return value === undefined ? undefined : toBaseValue(value);
  };
  const VOH = read('VOH');
  const VOL = read('VOL');
  const VIH = read('VIH');
  const VIL = read('VIL');
  if (VOH === undefined || VOL === undefined || VIH === undefined || VIL === undefined) {
    return <p className="text-sm text-dim">{t('ui.fanOut.empty')}</p>;
  }

  const geometry = levelGeometry({ VOH, VOL, VIH, VIL }, HEIGHT);
  const volts = tickFormatter(VOLT);
  const label = (id: string) => {
    const value = outcome.values.get(id);
    return value ? formatQuantityText(value) : '';
  };
  const marginColour = (positive: boolean) =>
    positive ? 'var(--color-signal)' : 'var(--color-danger)';
  const band = (x: number, top: number, bottom: number, fill: string) => (
    <rect x={x} y={top} width={COLUMN} height={Math.max(0, bottom - top)} fill={fill} />
  );
  const marginX = (OUT_X + COLUMN + IN_X) / 2;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.fanOut.title')}
      </h2>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={t('ui.fanOut.diagramLabel', {
          VOH: label('VOH'),
          VOL: label('VOL'),
          VIH: label('VIH'),
          VIL: label('VIL'),
        })}
        className="w-full max-w-md rounded-sm border border-line bg-inset font-mono"
      >
        <defs>
          <pattern id="forbidden" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 6 L6 0" stroke="var(--color-line)" strokeWidth="1.2" />
          </pattern>
        </defs>
        {geometry.ticks.map((tick) => (
          <g key={tick.volts}>
            <line x1={36} x2={WIDTH - 8} y1={tick.y} y2={tick.y} stroke="var(--color-line)" />
            <text x={30} y={tick.y + 4} textAnchor="end" fontSize={11} fill="var(--color-dim)">
              {volts(tick.volts)}
            </text>
          </g>
        ))}

        {band(OUT_X, geometry.output.high.top, geometry.output.high.bottom, 'var(--color-panel)')}
        {band(OUT_X, geometry.output.low.top, geometry.output.low.bottom, 'var(--color-panel)')}
        {band(IN_X, geometry.input.high.top, geometry.input.high.bottom, 'var(--color-panel)')}
        {band(IN_X, geometry.input.low.top, geometry.input.low.bottom, 'var(--color-panel)')}
        {band(
          IN_X,
          geometry.input.forbidden.top,
          geometry.input.forbidden.bottom,
          'url(#forbidden)',
        )}

        {[
          { x: OUT_X, y: geometry.y(VOH), text: `VOH ${label('VOH')}` },
          { x: OUT_X, y: geometry.y(VOL), text: `VOL ${label('VOL')}` },
          { x: IN_X, y: geometry.y(VIH), text: `VIH ${label('VIH')}` },
          { x: IN_X, y: geometry.y(VIL), text: `VIL ${label('VIL')}` },
        ].map((line) => (
          <g key={line.text}>
            <line
              x1={line.x}
              x2={line.x + COLUMN}
              y1={line.y}
              y2={line.y}
              stroke="var(--color-ink)"
              strokeWidth={1.6}
            />
            <text x={line.x + 2} y={line.y - 3} fontSize={10} fill="var(--color-ink)">
              {line.text}
            </text>
          </g>
        ))}

        {(['high', 'low'] as const).map((side) => {
          const margin = geometry.margins[side];
          return (
            <g key={side}>
              <line
                x1={marginX}
                x2={marginX}
                y1={margin.top}
                y2={margin.bottom}
                stroke={marginColour(margin.positive)}
                strokeWidth={3}
              />
              <text
                x={marginX + 5}
                y={(margin.top + margin.bottom) / 2 + 4}
                fontSize={10}
                fill={marginColour(margin.positive)}
              >
                {side === 'high' ? 'NMH' : 'NML'}
              </text>
            </g>
          );
        })}

        <text
          x={OUT_X + COLUMN / 2}
          y={HEIGHT - 2}
          fontSize={10}
          textAnchor="middle"
          fill="var(--color-dim)"
        >
          {t('ui.fanOut.output')}
        </text>
        <text
          x={IN_X + COLUMN / 2}
          y={HEIGHT - 2}
          fontSize={10}
          textAnchor="middle"
          fill="var(--color-dim)"
        >
          {t('ui.fanOut.input')}
        </text>
      </svg>
      <p className="text-sm text-dim">{t('ui.fanOut.note')}</p>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'fan-out',
  title: { da: 'Fan-out og logikniveauer', en: 'Fan-out and logic levels' },
  blurb: {
    da: 'Kan denne udgang drive den indgang – og hvor mange? Støjmarginer og fan-out ud fra to datablade.',
    en: 'Can this output drive that input — and how many? Noise margins and fan-out from two datasheets.',
  },
  category: 'digital',
  courses: ['02138'],
  keywords: {
    da: [
      'fan-out',
      'støjmargin',
      'logikfamilie',
      'ttl',
      'cmos',
      '74hc',
      '74hct',
      '74ls',
      'lvcmos',
      'kompatibilitet',
    ],
    en: [
      'fan-out',
      'noise margin',
      'logic family',
      'ttl',
      'cmos',
      '74hc',
      '74hct',
      '74ls',
      'lvcmos',
      'compatibility',
    ],
  },
  relations: [noiseMargin, fanOut],
  rules: [noiseMarginRule, fanOutRule],
  variables: [
    'VOH',
    'VIH',
    'NMH',
    'VOL',
    'VIL',
    'NML',
    'IOH',
    'IIH',
    'NH',
    'IOL',
    'IIL',
    'NL',
    'N',
    'loads',
  ],
  parameters: [variables.LOADS],
  // A 74HC output into four 74LS inputs: margins on both sides, and ten loads at most — the LS
  // inputs' 0.4 mA each, low, against the HC's 4 mA.
  example: {
    VOH: '3.84V',
    VOL: '0.33V',
    IOH: '4m',
    IOL: '4m',
    VIH: '2V',
    VIL: '0.8V',
    IIH: '20u',
    IIL: '0.4m',
    loads: '4',
  },
  presets: LOGIC_FAMILY_PRESETS,
  eSeries: 'E24',
  visualise: LevelDiagram,
};
