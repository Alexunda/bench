import { formatQuantityText, parseQuantity, type Quantity, type Unit } from '@bench/core';
import { useId } from 'react';

import { useLocale } from '../i18n/locale.js';
import { Math } from './Math.js';

/**
 * The smart numeric input, sitting directly on the Phase 1 parser.
 *
 * It accepts what an engineer types — `4k7`, `2u2`, `500m`, `10 mA`, `3,3k` — and echoes back
 * the value it understood in engineering notation, so there is never any doubt about how
 * `1m5` was read. Bad input is expected here, so the parser returns a result and the field
 * shows the message for its code; nothing throws while someone is mid-keystroke.
 */
export function NumericField({
  latexSymbol,
  label,
  unit,
  value,
  onChange,
  derived,
}: {
  readonly latexSymbol: string;
  readonly label: string;
  readonly unit: Unit;
  readonly value: string;
  readonly onChange: (next: string) => void;
  /** The solver worked this out; the field shows it read-only until the user overrides it. */
  readonly derived: Quantity | undefined;
}) {
  const { t } = useLocale();
  const id = useId();

  const trimmed = value.trim();
  const parsed =
    trimmed === '' ? undefined : parseQuantity(value, { defaultUnit: unit, expectedUnit: unit });
  const error = parsed && !parsed.ok ? parsed.error : undefined;
  const echo = parsed?.ok === true ? formatQuantityText(parsed.quantity) : undefined;

  const placeholder = derived ? formatQuantityText(derived) : unit.symbol;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex items-baseline gap-2 text-xs text-dim">
        <span className="font-mono text-sm text-ink">
          <Math latex={latexSymbol} />
        </span>
        <span>{label}</span>
      </label>

      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={placeholder}
        aria-invalid={error !== undefined}
        aria-describedby={error || echo ? `${id}-note` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={`tnum w-full rounded-sm border bg-inset px-3 py-2 text-lg text-ink placeholder:text-dim/60 ${
          error ? 'border-danger' : 'border-line focus:border-signal'
        }`}
      />

      <span id={`${id}-note`} className="min-h-4 font-mono text-xs">
        {error ? (
          <span className="text-danger">{t(error.messageKey)}</span>
        ) : echo && echo !== trimmed ? (
          <span className="text-dim">= {echo}</span>
        ) : null}
      </span>
    </div>
  );
}
