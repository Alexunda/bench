import type { CourseId } from '@bench/core';
import type { ReactNode } from 'react';

import { useLocale } from '../i18n/locale.js';
import { capLabel } from '../keyboard/shortcuts.js';
import { LOCALES } from '../i18n/types.js';
import { type CourseFilter, type ThemeChoice, usePreferences } from '../state/preferences.js';
import { Rail } from './Rail.js';

const THEMES: readonly ThemeChoice[] = ['system', 'dark', 'light'];

/** The two courses Bench is tagged for. 02002 and 30010 are the project itself, not content. */
const FILTERABLE_COURSES: readonly CourseId[] = ['34600', '02138'];

export function AppShell({
  currentToolId,
  onOpenSearch,
  onOpenKeys,
  children,
}: {
  readonly currentToolId: string;
  readonly onOpenSearch: () => void;
  readonly onOpenKeys: () => void;
  readonly children: ReactNode;
}) {
  const { t, locale } = useLocale();
  const { theme, setTheme, setLocale, course, setCourse } = usePreferences();

  return (
    <div className="min-h-dvh bg-ground text-ink">
      {/* A button, not a #main link: the hash is the route here, and #main would be a tool. */}
      <button
        type="button"
        onClick={() => document.getElementById('main')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:border focus:border-signal focus:bg-panel focus:px-3 focus:py-2 focus:text-sm"
      >
        {t('ui.skipToContent')}
      </button>
      <header className="sticky top-0 z-40 border-b border-line bg-ground/95 backdrop-blur print:hidden">
        {/* Wraps rather than overflows: at phone width the controls take a second line. */}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
          <a href="#/" className="font-mono text-sm font-semibold tracking-[0.16em] uppercase">
            {t('ui.appName')}
          </a>

          <label className="sr-only" htmlFor="course-select">
            {t('ui.course')}
          </label>
          <select
            id="course-select"
            value={course}
            onChange={(event) => setCourse(event.target.value as CourseFilter)}
            className="rounded-sm border border-line bg-inset px-2 py-1.5 font-mono text-xs text-dim"
          >
            <option value="all">{t('ui.course.all')}</option>
            {FILTERABLE_COURSES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenSearch}
            className="ml-auto flex items-center gap-2 rounded-sm border border-line bg-inset px-3 py-1.5 text-sm whitespace-nowrap text-dim hover:border-signal hover:text-ink"
          >
            <span>{t('ui.search')}</span>
            <kbd className="font-mono text-xs text-dim">{capLabel('mod')}K</kbd>
          </button>

          <button
            type="button"
            onClick={onOpenKeys}
            aria-label={t('ui.keys.title')}
            title={t('ui.keys.title')}
            className="rounded-sm border border-line bg-inset px-2.5 py-1.5 font-mono text-xs text-dim hover:border-signal hover:text-ink"
          >
            ?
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
        <aside className="hidden w-52 shrink-0 lg:block print:hidden">
          <Rail currentToolId={currentToolId} />
        </aside>
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
