import type { Derivation } from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import { usePreferences } from '../state/preferences.js';
import { Math } from './Math.js';

/**
 * Shows the work. Every result carries the symbolic form, the same form with the numbers
 * substituted, the result, and one plain sentence explaining it.
 *
 * With the step-by-step toggle on, it also carries the rearrangement: the statement it starts
 * from and every line between there and the solved form. All of it comes from core — this
 * component chooses none of it, which is why no formula appears anywhere in the UI.
 */
export function DerivationPanel({ derivations }: { readonly derivations: readonly Derivation[] }) {
  const { t } = useLocale();
  const showSteps = usePreferences((state) => state.showSteps);
  const setShowSteps = usePreferences((state) => state.setShowSteps);

  if (derivations.length === 0) {
    return <p className="text-sm text-dim">{t('ui.empty')}</p>;
  }

  const expandable = derivations.some((derivation) => derivation.steps.length > 0);

  return (
    <div className="flex flex-col gap-4">
      {expandable && (
        <button
          type="button"
          aria-pressed={showSteps}
          onClick={() => setShowSteps(!showSteps)}
          className={`self-start rounded-sm border px-2.5 py-1 font-mono text-xs print:hidden ${
            showSteps ? 'border-signal text-ink' : 'border-line text-dim hover:text-ink'
          }`}
        >
          {t(showSteps ? 'ui.steps.hide' : 'ui.steps.show')}
        </button>
      )}

      <ol className="flex flex-col gap-5">
        {derivations.map((derivation) => (
          <li key={`${derivation.relationId}:${derivation.solves}`} className="flex flex-col gap-2">
            {showSteps && derivation.steps.length > 0 && (
              <ol className="flex flex-col gap-2 border-l border-line pl-3">
                {derivation.steps.map((step) => (
                  <li key={step.explanationKey} className="flex flex-col gap-0.5">
                    <div className="overflow-x-auto">
                      <Math latex={step.latex} className="text-dim" />
                    </div>
                    <p className="max-w-[62ch] text-xs text-dim">{t(step.explanationKey)}</p>
                  </li>
                ))}
              </ol>
            )}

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
    </div>
  );
}
