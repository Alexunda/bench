import {
  convert,
  formatQuantityText,
  parseQuantity,
  PERCENT,
  type ProgramPosition,
  SECOND,
} from '@bench/core';
import { useId } from 'react';

import { useLocale } from '../i18n/locale.js';

/**
 * The four-line program the GPIO pin runs, with the line it is on highlighted.
 *
 * Set high, wait, set low, wait, forever: the first program of every embedded course. The two
 * waits are editable in place, because editing a delay is how the loop is changed on a real
 * board too — and like re-flashing one, it restarts the run.
 *
 * The listing is pseudo-code rather than any one board's API, and its words come from the
 * dictionaries, so it reads naturally in Danish as well.
 */
export function BlinkProgram({
  highText,
  lowText,
  onHighChange,
  onLowChange,
  position,
}: {
  readonly highText: string;
  readonly lowText: string;
  readonly onHighChange: (next: string) => void;
  readonly onLowChange: (next: string) => void;
  readonly position: ProgramPosition | undefined;
}) {
  const { t } = useLocale();
  const id = useId();

  const wait = (line: 1 | 3, text: string, onChange: (next: string) => void, labelKey: string) => {
    const parsed =
      text.trim() === ''
        ? undefined
        : parseQuantity(text, { defaultUnit: SECOND, expectedUnit: SECOND });
    const invalid = parsed !== undefined && !parsed.ok;
    const active = position?.line === line;
    const progress = active && position ? convert(position.progress, PERCENT).value : 0;
    return (
      <li
        className={`relative flex items-center gap-2 overflow-hidden rounded-sm px-3 py-2 ${
          active ? 'bg-inset text-ink' : 'text-dim'
        }`}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-signal/10"
            style={{ width: `${progress}%` }}
          />
        )}
        <span className="relative w-4 text-right font-mono text-[0.6875rem] text-dim">
          {line + 1}
        </span>
        <label className="relative flex flex-wrap items-center gap-2" htmlFor={`${id}-${line}`}>
          <span className="font-mono text-sm uppercase tracking-[0.06em]">{t('ui.gpio.wait')}</span>
          <input
            id={`${id}-${line}`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            value={text}
            aria-invalid={invalid}
            aria-label={t(labelKey)}
            onChange={(event) => onChange(event.target.value)}
            className={`tnum w-24 rounded-sm border bg-panel px-2 py-1 text-sm text-ink ${
              invalid ? 'border-danger' : 'border-line focus:border-signal'
            }`}
          />
          <span className="text-xs text-dim">
            {parsed?.ok ? formatQuantityText(parsed.quantity) : t('ui.gpio.seconds')}
          </span>
        </label>
      </li>
    );
  };

  const set = (line: 0 | 2, key: string) => {
    const justRan = position !== undefined && position.line === line + 1;
    return (
      <li
        className={`flex items-center gap-2 rounded-sm px-3 py-2 ${justRan ? 'text-ink' : 'text-dim'}`}
      >
        <span className="w-4 text-right font-mono text-[0.6875rem] text-dim">{line + 1}</span>
        <span className="font-mono text-sm uppercase tracking-[0.06em]">{t(key)}</span>
      </li>
    );
  };

  return (
    <section className="flex flex-col gap-2 rounded-sm border border-line bg-panel p-4">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.gpio.program')}
      </h2>
      <ol className="flex flex-col">
        {set(0, 'ui.gpio.setHigh')}
        {wait(1, highText, onHighChange, 'ui.gpio.highTime')}
        {set(2, 'ui.gpio.setLow')}
        {wait(3, lowText, onLowChange, 'ui.gpio.lowTime')}
      </ol>
      <p className="px-3 font-mono text-xs text-dim">{t('ui.gpio.repeat')}</p>
    </section>
  );
}
