import { useLocale } from '../i18n/locale.js';
import { applyUpdate, dismissUpdate, useAppUpdate } from '../pwa/service-worker.js';
import { STATE_BUTTON } from './ToolStates.js';

/**
 * A small notice in the corner: Bench now works offline, or a newer build is ready. It never
 * reloads by itself — the button does, when the person is ready to.
 */
export function UpdateChip() {
  const { t } = useLocale();
  const status = useAppUpdate((state) => state.status);
  if (status === 'none') return null;

  return (
    <div
      role="status"
      className="fixed right-4 bottom-4 left-4 z-40 flex flex-wrap items-center gap-3 rounded-sm border border-line border-l-2 border-l-signal bg-panel px-4 py-3 shadow-lg sm:left-auto sm:max-w-sm print:hidden"
    >
      <p className="min-w-0 flex-1 text-sm">
        {t(status === 'update-ready' ? 'ui.pwa.updateReady' : 'ui.pwa.offlineReady')}
      </p>
      {status === 'update-ready' && (
        <button type="button" className={STATE_BUTTON} onClick={applyUpdate}>
          {t('ui.pwa.reload')}
        </button>
      )}
      <button
        type="button"
        onClick={dismissUpdate}
        className="min-h-11 rounded-sm px-2 text-sm text-dim hover:text-ink"
      >
        {t('ui.close')}
      </button>
    </div>
  );
}
