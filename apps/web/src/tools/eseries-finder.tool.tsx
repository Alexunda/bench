import {
  E_SERIES_NAMES,
  type ESeriesName,
  findBestCombination,
  formatQuantityText,
  nearestStandardValues,
  OHM,
  parseQuantity,
  quantity,
} from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * Trap 8, on its own page. A computed value is not a part until it is a value you can buy,
 * and when a single value will not do, two will.
 *
 * Not a solver: this is a search over a table, which is why it has no relation.
 */
function ESeriesFinderPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();

  const target = params['target'] ?? '';
  const series = (params['series'] ?? 'E24') as ESeriesName;

  const parsed =
    target.trim() === ''
      ? undefined
      : parseQuantity(target, { defaultUnit: OHM, expectedUnit: OHM });
  const value = parsed?.ok === true ? parsed.quantity.value : undefined;
  const usable = value !== undefined && Number.isFinite(value) && value > 0;

  const nearest = usable ? nearestStandardValues(value, series) : undefined;
  const combination = usable ? findBestCombination(value, series) : undefined;

  const asOhms = (raw: number) => formatQuantityText(quantity(raw, OHM));

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end gap-4 rounded-sm border border-line bg-panel p-4">
        <label className="flex flex-1 flex-col gap-1 text-xs text-dim" htmlFor="eseries-target">
          {t('ui.eseriesFinder.target')}
          <input
            id="eseries-target"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={target}
            placeholder="173.91"
            onChange={(event) => onParamsChange({ ...params, target: event.target.value })}
            className={`tnum w-full rounded-sm border bg-inset px-3 py-2 text-lg text-ink placeholder:text-dim/60 ${
              parsed && !parsed.ok ? 'border-danger' : 'border-line focus:border-signal'
            }`}
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="eseries-series">
          {t('ui.eseriesFinder.series')}
          <select
            id="eseries-series"
            value={series}
            onChange={(event) => onParamsChange({ ...params, series: event.target.value })}
            className="rounded-sm border border-line bg-inset px-3 py-2.5 text-sm text-ink"
          >
            {E_SERIES_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </section>

      {parsed && !parsed.ok && <p className="text-sm text-danger">{t(parsed.error.messageKey)}</p>}

      {nearest && (
        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.eseriesFinder.single')}
          </h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-dim">
                <th className="py-1 font-normal">{t('ui.eseriesFinder.which')}</th>
                <th className="py-1 font-normal">{t('ui.eseriesFinder.value')}</th>
                <th className="py-1 font-normal">{t('ui.eseriesFinder.error')}</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['below', nearest.below],
                  ['closest', nearest.closest],
                  ['above', nearest.above],
                ] as const
              ).map(([which, match]) => (
                <tr key={which} className={which === 'closest' ? 'text-ink' : 'text-dim'}>
                  <td className="py-1">{t(`ui.eseriesFinder.${which}`)}</td>
                  <td className="tnum py-1">{asOhms(match.value)}</td>
                  <td className="tnum py-1">{match.errorPercent.toFixed(2)} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {combination && (
        <section className="flex flex-col gap-2 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.eseriesFinder.pair')}
          </h2>
          <p className="tnum text-2xl text-ink">
            {asOhms(combination.first)}{' '}
            <span className="text-signal">{t(`ui.eseries.${combination.mode}`)}</span>{' '}
            {asOhms(combination.second)}
          </p>
          <p className="font-mono text-xs text-dim">
            {t('ui.eseriesFinder.pairResult', {
              value: asOhms(combination.value),
              errorPercent: combination.errorPercent.toFixed(3),
            })}
          </p>
        </section>
      )}
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'eseries-finder',
  title: { da: 'E-rækkefinder', en: 'E-series finder' },
  blurb: {
    da: 'Nærmeste standardværdi — og det bedste par, når én ikke rammer godt nok.',
    en: 'The nearest standard value — and the best pair when one will not do.',
  },
  category: 'network',
  courses: ['34600'],
  keywords: {
    da: ['e-række', 'e12', 'e24', 'e96', 'standardværdi', 'tolerance', 'kombination'],
    en: ['e-series', 'e12', 'e24', 'e96', 'preferred value', 'standard value', 'combination'],
  },
  relations: [],
  rules: [],
  variables: [],
  // The brief's own example: 173.91 Ω is not a part you can buy.
  example: { target: '173.91', series: 'E24' },
  eSeries: 'E24',
  panel: ESeriesFinderPanel,
};
