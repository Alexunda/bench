import {
  amplitudeRatioToDecibels,
  formatQuantityText,
  nearestGauge,
  parseQuantity,
  powerRatioToDecibels,
  quantity,
  SI_PREFIXES,
  SQUARE_MILLIMETRE,
  wattsToDbm,
  WATT,
} from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * The converter, and the two things that would not fit the unit system.
 *
 * dB is logarithmic, so no dimension vector describes it and `dB + dB` multiplies rather than
 * adds. AWG is a lookup, not a scale factor. Both are separate modules in core rather than
 * being forced into `Unit`, which is why they get their own sections here instead of
 * appearing in the prefix ladder.
 */
function ConverterPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();

  const input = params['value'] ?? '';
  const parsed = input.trim() === '' ? undefined : parseQuantity(input);
  const value = parsed?.ok === true ? parsed.quantity : undefined;

  const ratioInput = params['ratio'] ?? '';
  const ratio = Number(ratioInput.replace(',', '.'));
  const ratioUsable = ratioInput.trim() !== '' && Number.isFinite(ratio) && ratio > 0;

  const areaInput = params['area'] ?? '';
  const area = Number(areaInput.replace(',', '.'));
  const areaUsable = areaInput.trim() !== '' && Number.isFinite(area) && area > 0;

  const set = (key: string, next: string) => onParamsChange({ ...params, [key]: next });

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
        <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="converter-value">
          {t('ui.converter.value')}
          <input
            id="converter-value"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={input}
            placeholder="4k7"
            onChange={(event) => set('value', event.target.value)}
            className={`tnum w-full max-w-sm rounded-sm border bg-inset px-3 py-2 text-lg text-ink placeholder:text-dim/60 ${
              parsed && !parsed.ok ? 'border-danger' : 'border-line focus:border-signal'
            }`}
          />
        </label>

        {parsed && !parsed.ok && (
          <p className="text-sm text-danger">{t(parsed.error.messageKey)}</p>
        )}

        {value && (
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
            {SI_PREFIXES.filter((prefix) => {
              const scaled = value.value / 10 ** prefix.exponent;
              return Math.abs(scaled) >= 1e-3 && Math.abs(scaled) < 1e6;
            }).map((prefix) => (
              <li key={prefix.exponent} className="tnum flex justify-between gap-2 text-sm">
                <span className="text-ink">
                  {(value.value / 10 ** prefix.exponent).toPrecision(6).replace(/\.?0+$/, '')}
                </span>
                <span className="text-dim">{`${prefix.symbol}${value.unit.symbol}`}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.converter.decibels')}
        </h2>
        <p className="max-w-[62ch] text-xs text-dim">{t('ui.converter.decibelsNote')}</p>

        <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="converter-ratio">
          {t('ui.converter.ratio')}
          <input
            id="converter-ratio"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={ratioInput}
            placeholder="2"
            onChange={(event) => set('ratio', event.target.value)}
            className="tnum w-full max-w-xs rounded-sm border border-line bg-inset px-3 py-2 text-lg text-ink placeholder:text-dim/60 focus:border-signal"
          />
        </label>

        {ratioUsable && (
          <ul className="flex flex-col gap-1 text-sm">
            <li className="flex justify-between gap-4">
              <span className="text-dim">{t('ui.converter.asPower')}</span>
              <span className="tnum text-ink">{powerRatioToDecibels(ratio).toFixed(2)} dB</span>
            </li>
            <li className="flex justify-between gap-4">
              <span className="text-dim">{t('ui.converter.asAmplitude')}</span>
              <span className="tnum text-ink">{amplitudeRatioToDecibels(ratio).toFixed(2)} dB</span>
            </li>
            <li className="flex justify-between gap-4">
              <span className="text-dim">
                {t('ui.converter.asDbm', { watts: formatQuantityText(quantity(ratio, WATT)) })}
              </span>
              <span className="tnum text-ink">{wattsToDbm(ratio).toFixed(2)} dBm</span>
            </li>
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.converter.gauge')}
        </h2>
        <p className="max-w-[62ch] text-xs text-dim">{t('ui.converter.gaugeNote')}</p>

        <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="converter-area">
          {t('ui.converter.area')}
          <input
            id="converter-area"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={areaInput}
            placeholder="1.5"
            onChange={(event) => set('area', event.target.value)}
            className="tnum w-full max-w-xs rounded-sm border border-line bg-inset px-3 py-2 text-lg text-ink placeholder:text-dim/60 focus:border-signal"
          />
        </label>

        {areaUsable &&
          (() => {
            const match = nearestGauge(area);
            return (
              <p className="text-sm text-ink">
                {t('ui.converter.gaugeResult', {
                  area: formatQuantityText(quantity(area, SQUARE_MILLIMETRE)),
                  gauge: match.label,
                  gaugeArea: formatQuantityText(quantity(match.area, SQUARE_MILLIMETRE)),
                  errorPercent: match.errorPercent.toFixed(1),
                })}
              </p>
            );
          })()}
      </section>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'unit-converter',
  title: { da: 'Enheder og præfikser', en: 'Units and prefixes' },
  blurb: {
    da: 'Præfiksstigen, plus dB, dBm og AWG — de tre der ikke er enheder.',
    en: 'The prefix ladder, plus dB, dBm and AWG — the three that are not units.',
  },
  category: 'dc',
  courses: ['34600', '02138'],
  keywords: {
    da: ['konverter', 'omregn', 'præfiks', 'enhed', 'db', 'dbm', 'awg', 'mm2', 'decibel'],
    en: ['convert', 'converter', 'prefix', 'unit', 'db', 'dbm', 'awg', 'mm2', 'decibel'],
  },
  relations: [],
  rules: [],
  variables: [],
  // 4k7Ω exercises the parser's infix notation and gives the ladder a real unit.
  example: { value: '4k7Ω', ratio: '2', area: '1.5' },
  eSeries: 'E24',
  panel: ConverterPanel,
};
