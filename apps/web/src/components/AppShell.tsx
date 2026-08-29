import type { ReactNode } from 'react';

import { useLocale } from '../i18n/locale.js';
import { LOCALES } from '../i18n/types.js';
import { type ThemeChoice, usePreferences } from '../state/preferences.js';
import { Rail } from './Rail.js';

const THEMES: readonly ThemeChoice[] = ['system', 'dark', 'light'];

export function AppShell({
  currentToolId,
  onOpenSearch,
  children,
}: {
  readonly currentToolId: string;
  readonly onOpenSearch: () => void;
  readonly children: ReactNode;
}) {
  const { t, locale } = useLocale();
  const { theme, setTheme, setLocale } = usePreferences();

  return (
    <div className="min-h-dvh bg-ground text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-ground/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5">
          <a href="#/" className="font-mono text-sm font-semibold tracking-[0.16em] uppercase">
            {t('ui.appName')}
          </a>
          <span className="hidden font-mono text-xs text-dim sm:inline">34600 · 02138</span>

          <button
            type="button"
            onClick={onOpenSearch}
            className="ml-auto flex items-center gap-2 rounded-sm border border-line bg-inset px-3 py-1.5 text-sm text-dim hover:border-signal hover:text-ink"
          >
            <span>{t('ui.search')}</span>
            <kbd className="font-mono text-xs text-dim">⌘K</kbd>
          </button>

          <label className="sr-only" htmlFor="locale-select">
            {t('ui.language')}
          </label>
          <select
            id="locale-select"
            value={locale}
            onChange={(event) => setLocale(event.target.value as (typeof LOCALES)[number])}
            className="rounded-sm border border-line bg-inset px-2 py-1.5 font-mono text-xs text-dim uppercase"
          >
            {LOCALES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="theme-select">
            {t('ui.theme')}
          </label>
          <select
            id="theme-select"
            value={theme}
            onChange={(event) => setTheme(event.target.value as ThemeChoice)}
            className="rounded-sm border border-line bg-inset px-2 py-1.5 text-xs text-dim"
          >
            {THEMES.map((choice) => (
              <option key={choice} value={choice}>
                {t(`ui.theme.${choice}`)}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-6">
        <aside className="hidden w-52 shrink-0 lg:block">
          <Rail currentToolId={currentToolId} />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
