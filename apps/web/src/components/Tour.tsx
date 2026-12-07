import { useEffect, useRef, useState } from 'react';

import { useLocale } from '../i18n/locale.js';
import { capLabel } from '../keyboard/shortcuts.js';
import { Dialog } from './Dialog.js';
import { STATE_BUTTON } from './ToolStates.js';

/**
 * The first-run tour: four short cards, shown once, then remembered as a preference (ADR 0018)
 * and reopenable from the `?` overlay. Cards rather than a spotlight pinned to elements, because
 * the rail does not exist at phone width and a pointer at a hidden element teaches nothing.
 */

const STEPS = ['welcome', 'solve', 'working', 'find'] as const;

export function Tour({ open, onClose }: { readonly open: boolean; readonly onClose: () => void }) {
  const { t } = useLocale();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  // Each card's heading takes focus, so a screen reader reads the new card, not the old button.
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open, step]);

  const id = STEPS[step] ?? 'welcome';
  const last = step === STEPS.length - 1;

  return (
    <Dialog open={open} onClose={onClose} label={t('ui.tour.label')} initialFocus={heading}>
      <div className="flex flex-col gap-3 px-5 py-5">
        <p className="font-mono text-xs text-dim">
          {t('ui.tour.progress', { step: step + 1, total: STEPS.length })}
        </p>
        <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold tracking-tight">
          {t(`ui.tour.${id}.title`)}
        </h2>
        <p className="text-sm leading-relaxed text-dim">
          {t(`ui.tour.${id}.body`, { mod: capLabel('mod') })}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-sm px-2 text-sm text-dim hover:text-ink"
        >
          {t('ui.tour.skip')}
        </button>
        <span className="ml-auto" />
        {step > 0 && (
          <button type="button" className={STATE_BUTTON} onClick={() => setStep(step - 1)}>
            {t('ui.tour.back')}
          </button>
        )}
        <button
          type="button"
          className={`${STATE_BUTTON} border-signal`}
          onClick={() => (last ? onClose() : setStep(step + 1))}
        >
          {t(last ? 'ui.tour.done' : 'ui.tour.next')}
        </button>
      </div>
    </Dialog>
  );
}
