import { formatQuantityText, parseQuantity, type Unit } from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import { Math } from './Math.js';

/**
 * A repeatable input for a list variable, such as the resistors in a network.
 *
 * List variables are input-only by design (ADR 0009) — there is nothing to solve for here,
 * only values to collect — so this is simpler than `NumericField`: no derived placeholder,
 * no provenance.
 */
export function ListField({
  latexSymbol,
  label,
  unit,
  values,
  onChange,
}: {
  readonly latexSymbol: string;
  readonly label: string;
  readonly unit: Unit;
  readonly values: readonly string[];
  readonly onChange: (next: readonly string[]) => void;
}) {
  const { t } = useLocale();

  const setAt = (index: number, next: string) =>
    onChange(values.map((value, position) => (position === index ? next : value)));

  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-baseline gap-2 text-xs text-dim">
        <span className="font-mono text-sm text-ink">
          <Math latex={latexSymbol} />
        </span>
        <span>{label}</span>
      </span>

      <ul className="flex flex-col gap-2">
        {values.map((value, index) => {
          const parsed =
            value.trim() === ''
              ? undefined
              : parseQuantity(value, { defaultUnit: unit, expectedUnit: unit });
          const error = parsed && !parsed.ok ? parsed.error : undefined;
          const echo = parsed?.ok === true ? formatQuantityText(parsed.quantity) : undefined;

          return (
            <li key={index} className="flex items-start gap-2">
              <span className="tnum w-6 shrink-0 pt-2.5 text-right text-xs text-dim">
                {index + 1}
              </span>
              <span className="flex-1">
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  value={value}
                  placeholder={unit.symbol}
                  aria-label={`${label} ${index + 1}`}
                  aria-invalid={error !== undefined}
                  onChange={(event) => setAt(index, event.target.value)}
                  className={`tnum w-full rounded-sm border bg-inset px-3 py-2 text-lg text-ink placeholder:text-dim/60 ${
                    error ? 'border-danger' : 'border-line focus:border-signal'
                  }`}
                />
                <span className="block min-h-4 font-mono text-xs">
                  {error ? (
                    <span className="text-danger">{t(error.messageKey)}</span>
                  ) : echo && echo !== value.trim() ? (
                    <span className="text-dim">= {echo}</span>
                  ) : null}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onChange(values.filter((_, position) => position !== index))}
                disabled={values.length <= 1}
                aria-label={`${t('ui.removeItem')} ${index + 1}`}
                className="mt-1 rounded-sm border border-line px-2 py-1.5 text-xs text-dim hover:border-danger hover:text-danger disabled:opacity-40 disabled:hover:border-line disabled:hover:text-dim"
              >
                −
              </button>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => onChange([...values, ''])}
        className="self-start rounded-sm border border-line px-3 py-1.5 text-xs text-dim hover:border-signal hover:text-ink"
      >
        + {t('ui.addItem')}
      </button>
    </div>
  );
}
