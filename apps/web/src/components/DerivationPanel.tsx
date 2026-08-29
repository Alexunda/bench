import type { Derivation } from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import { Math } from './Math.js';

/**
 * Shows the work. Every result carries the symbolic form, the same form with the numbers
 * substituted, the result, and one plain sentence explaining it.
 *
 * All four come from core. This component chooses none of them — it renders what `solve`
 * returned, which is why no formula appears anywhere in the UI.
 */
export function DerivationPanel({ derivations }: { readonly derivations: readonly Derivation[] }) {
  const { t } = useLocale();

  if (derivations.length === 0) {
    return <p className="text-sm text-dim">{t('ui.empty')}</p>;
  }

  return (
    <ol className="flex flex-col gap-5">
      {derivations.map((derivation) => (
        <li key={`${derivation.relationId}:${derivation.solves}`} className="flex flex-col gap-2">
          <div className="flex flex-col gap-1 overflow-x-auto">
            <Math latex={derivation.symbolicLatex} className="text-dim" />
            <Math
              latex={`${derivation.substitutedLatex} = ${derivation.resultLatex}`}
              className="text-ink"
            />
          </div>
          <p className="max-w-[62ch] text-sm text-dim">
            {t(derivation.explanationKey, derivation.explanationParams)}
          </p>
        </li>
      ))}
    </ol>
  );
}
