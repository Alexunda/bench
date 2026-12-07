import { useLocale } from '../i18n/locale.js';
import { capLabel, SHORTCUT_GROUPS, SHORTCUTS } from '../keyboard/shortcuts.js';
import { Dialog } from './Dialog.js';
import { STATE_BUTTON } from './ToolStates.js';

/**
 * The `?` overlay: every shortcut, printed from the same table the key handler reads, so the
 * list cannot drift from what the keys do. The tour can be reopened from here.
 */
export function ShortcutsOverlay({
  open,
  onClose,
  onStartTour,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onStartTour: () => void;
}) {
  const { t } = useLocale();

  return (
    <Dialog open={open} onClose={onClose} label={t('ui.keys.title')}>
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-base font-semibold">{t('ui.keys.title')}</h2>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 min-w-11 rounded-sm text-sm text-dim hover:text-ink"
        >
          {t('ui.close')}
        </button>
      </div>

      <div className="flex max-h-[60vh] flex-col gap-5 overflow-y-auto px-4 py-4">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group} className="flex flex-col gap-2">
            <h3 className="font-mono text-[0.6875rem] tracking-[0.14em] text-dim uppercase">
              {t(`ui.keys.group.${group}`)}
            </h3>
            <dl className="flex flex-col gap-1.5">
              {SHORTCUTS.filter((shortcut) => shortcut.group === group).map((shortcut) => (
                <div key={shortcut.id} className="flex items-center justify-between gap-4">
                  <dt className="text-sm">{t(`ui.keys.${shortcut.id}`)}</dt>
                  <dd className="flex shrink-0 gap-1">
                    {shortcut.caps.map((cap) => (
                      <kbd
                        key={cap}
                        className="min-w-7 rounded-sm border border-line bg-inset px-1.5 py-0.5 text-center font-mono text-xs"
                      >
                        {capLabel(cap)}
                      </kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <p className="text-xs text-dim">{t('ui.keys.typing')}</p>
      </div>

      <div className="border-t border-line px-4 py-3">
        <button
          type="button"
          className={STATE_BUTTON}
          onClick={() => {
            onClose();
            onStartTour();
          }}
        >
          {t('ui.tour.again')}
        </button>
      </div>
    </Dialog>
  );
}
