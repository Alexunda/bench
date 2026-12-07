import { formatQuantity, formatQuantityText, type Quantity } from '@bench/core';

import { Math } from './Math.js';

/**
 * The signature element.
 *
 * Values sit on a fixed slot grid, so the decimal point lands at the same x-position in every
 * readout on screen and the mantissa is right-aligned to it. Digits do not reflow as a value
 * changes — the decimal moves between fixed positions, exactly as it does on a multimeter.
 *
 * The rule under the digits is provenance: a signal underline means Bench derived the value,
 * no rule means it was typed, and a warm rule means a validation rule fired on it. Those map
 * one-to-one onto `DerivationInput.origin` and `Warning.severity`; the component reads them
 * and never decides them.
 *
 * This is only possible because core's formatter returns the value in parts rather than as
 * one string. Rule 4 still holds: nothing here formats a number.
 */

export type ReadoutOrigin = 'given' | 'derived' | 'empty';
export type ReadoutTone = 'neutral' | 'caution' | 'danger';

const RULE_BY_TONE: Record<ReadoutTone, string> = {
  neutral: 'shadow-[inset_0_-2px_0_-1px_var(--color-signal)]',
  caution: 'shadow-[inset_0_-2px_0_-1px_var(--color-caution)]',
  danger: 'shadow-[inset_0_-2px_0_-1px_var(--color-danger)]',
};

const TAG_BY_TONE: Record<ReadoutTone, string> = {
  neutral: 'text-signal',
  caution: 'text-caution',
  danger: 'text-danger',
};

/** Splits `24.0` into `24` and `.0` so the decimal points line up between rows. */
function splitMantissa(mantissa: string): readonly [string, string] {
  const dot = mantissa.indexOf('.');
  return dot === -1 ? [mantissa, ''] : [mantissa.slice(0, dot), mantissa.slice(dot)];
}

export function Readout({
  latexSymbol,
  quantity,
  origin,
  tone = 'neutral',
  tagLabel,
}: {
  readonly latexSymbol: string;
  readonly quantity: Quantity | undefined;
  readonly origin: ReadoutOrigin;
  readonly tone?: ReadoutTone;
  readonly tagLabel?: string;
}) {
  const formatted = quantity ? formatQuantity(quantity) : undefined;
  const [integer, fraction] = formatted ? splitMantissa(formatted.mantissa) : ['—', ''];
  /*
   * The rule marks two things: that Bench worked the value out, and that a rule fired on it.
   * A value the user typed carries no rule — unless a warning names it, in which case the
   * warm rule is the whole point and withholding it would hide the flag.
   */
  const showRule = origin !== 'empty' && (origin === 'derived' || tone !== 'neutral');

  const digitClass = [
    showRule ? RULE_BY_TONE[tone] : '',
    origin === 'empty' ? 'text-dim' : 'text-ink',
    'motion-safe:transition-shadow motion-safe:duration-150',
  ].join(' ');

  /*
   * The grid itself carries the mono font and the readout size, because the `ch` column
   * widths resolve against the element they are declared on. Setting them here while the
   * digits rendered larger in a child would make every column too narrow, and the unit would
   * sit on top of the last digit.
   */
  return (
    <div className="tnum grid grid-cols-[3rem_5ch_4ch_4.5ch] items-baseline gap-x-1 text-2xl leading-tight sm:grid-cols-[4rem_5ch_4ch_4.5ch_1fr] sm:text-3xl">
      <span className="self-center font-sans text-sm text-dim">
        <Math latex={latexSymbol} />
      </span>
      {/* Read as one value, not as three fragments: the slots below exist for the eye. The tag
          is in here too, because the visible one is hidden at phone width. */}
      <span className="sr-only">
        {quantity ? formatQuantityText(quantity) : '—'}
        {tagLabel !== undefined ? ` ${tagLabel}` : ''}
      </span>
      <span aria-hidden="true" className={`${digitClass} text-right`}>
        {integer}
      </span>
      <span aria-hidden="true" className={`${digitClass} text-left`}>
        {fraction}
      </span>
      <span aria-hidden="true" className={`${digitClass} text-left text-[0.8em] text-dim`}>
        {formatted ? `${formatted.prefix}${formatted.unitSymbol}` : ''}
      </span>
      {tagLabel !== undefined && (
        <span
          aria-hidden="true"
          className={`hidden self-center pl-3 text-[0.6875rem] uppercase tracking-[0.1em] sm:inline ${
            showRule ? TAG_BY_TONE[tone] : 'text-dim'
          }`}
        >
          {tagLabel}
        </span>
      )}
    </div>
  );
}
