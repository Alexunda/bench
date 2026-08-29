import type { Severity, Warning } from '@bench/core';

import { useLocale } from '../i18n/locale.js';

/**
 * Severity is never colour alone: each state carries a shape and a word as well, so the
 * three survive a colour-vision difference and a black-and-white print.
 */

const TONE: Record<
  Severity,
  { readonly ring: string; readonly text: string; readonly mark: string }
> = {
  info: { ring: 'border-signal/50', text: 'text-signal', mark: '›' },
  caution: { ring: 'border-caution/60', text: 'text-caution', mark: '△' },
  danger: { ring: 'border-danger/70', text: 'text-danger', mark: '▲' },
};

export function WarningBanner({ warnings }: { readonly warnings: readonly Warning[] }) {
  const { t } = useLocale();

  if (warnings.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2" aria-live="polite">
      {warnings.map((warning) => {
        const tone = TONE[warning.severity];
        return (
          <li
            key={`${warning.ruleId}:${warning.messageKey}`}
            className={`flex items-start gap-3 rounded-sm border ${tone.ring} bg-inset px-3 py-2 text-sm`}
          >
            <span aria-hidden className={`pt-0.5 font-mono ${tone.text}`}>
              {tone.mark}
            </span>
            <span className="text-ink">{t(warning.messageKey, warning.params)}</span>
          </li>
        );
      })}
    </ul>
  );
}
