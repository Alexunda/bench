import {
  dimensionsEqual,
  type ESeriesName,
  FARAD,
  formatQuantityText,
  quantity,
  type Quantity,
  suggestStandardValue,
} from '@bench/core';

import { useLocale } from '../i18n/locale.js';

/**
 * Trap 8: returning 173.91 Ω and stopping has done half the job. Any derived value that is a
 * real component gets the nearest standard value, and a two-resistor pair when a single one
 * misses by too much.
 *
 * The pair search combines values the way resistors combine. Inductors combine the same way;
 * capacitors combine the other way round — two in parallel add, two in series do not — so for
 * a capacitance the same pair is labelled with the opposite connection.
 */
const SWAPPED = { series: 'parallel', parallel: 'series' } as const;
export function ESeriesChip({
  value,
  series,
}: {
  readonly value: Quantity;
  readonly series: ESeriesName;
}) {
  const { t } = useLocale();

  if (!Number.isFinite(value.value) || value.value <= 0) return null;

  const suggestion = suggestStandardValue(value.value, series);
  const combination = suggestion.combination;
  const connection =
    combination && dimensionsEqual(value.unit.dimension, FARAD.dimension)
      ? SWAPPED[combination.mode]
      : combination?.mode;
  const nearest = quantity(suggestion.single.value, value.unit);
  const exact = Math.abs(suggestion.single.errorPercent) < 1e-9;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-dim">
      <span>
        {exact
          ? t('ui.eseries.exact', { series, value: formatQuantityText(nearest) })
          : t('ui.eseries.nearest', {
              series,
              value: formatQuantityText(nearest),
              errorPercent: suggestion.single.errorPercent.toFixed(2),
            })}
      </span>
      {combination && connection && (
        <span className="text-signal">
          {t('ui.eseries.combination', {
            first: formatQuantityText(quantity(combination.first, value.unit)),
            second: formatQuantityText(quantity(combination.second, value.unit)),
            mode: t(`ui.eseries.${connection}`),
            value: formatQuantityText(quantity(combination.value, value.unit)),
            errorPercent: combination.errorPercent.toFixed(2),
          })}
        </span>
      )}
    </div>
  );
}
