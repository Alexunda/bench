import type { CourseId } from '@bench/core';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Locale } from '../i18n/types.js';

/**
 * How the app is set up for this person: what it looks like, what language it speaks, which
 * course they are working on, and whether derivations open all the way.
 *
 * Tool state deliberately does NOT live here — it lives in the URL hash, so a configured
 * calculator is a link you can send someone. What lives here is what should follow them
 * between tools and survive a reload (ADR 0018).
 */

export type ThemeChoice = 'system' | 'dark' | 'light';

/** `all` is not a course; it is the absence of a filter. */
export type CourseFilter = CourseId | 'all';

/**
 * `localStorage` is not always there: a private window, an embedded webview, or a browser set
 * to block site data can leave it missing or make the accessor itself throw. Preferences are
 * a convenience, so they degrade to memory rather than taking the app down.
 */
export function resolveStorage(): Storage {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.getItem('bench.probe');
      return localStorage;
    }
  } catch {
    // fall through to memory
  }

  const memory = new Map<string, string>();
  return {
    get length() {
      return memory.size;
    },
    clear: () => memory.clear(),
    getItem: (key) => memory.get(key) ?? null,
    key: (index) => [...memory.keys()][index] ?? null,
    removeItem: (key) => void memory.delete(key),
    setItem: (key, value) => void memory.set(key, value),
  };
}

interface PreferencesState {
  readonly theme: ThemeChoice;
  readonly locale: Locale;
  /** Filters the rail, the search, the formula sheet and the practice mode alike. */
  readonly course: CourseFilter;
  /** Expands every derivation into the steps that got there. */
  readonly showSteps: boolean;
  /** The first-run tour has been seen or skipped. Reopened from the `?` overlay, not reset. */
  readonly tourSeen: boolean;
  readonly setTheme: (theme: ThemeChoice) => void;
  readonly setLocale: (locale: Locale) => void;
  readonly setCourse: (course: CourseFilter) => void;
  readonly setShowSteps: (showSteps: boolean) => void;
  readonly setTourSeen: (tourSeen: boolean) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      // Danish by default: the courses are taught in Danish.
      theme: 'system',
      locale: 'da',
      course: 'all',
      showSteps: false,
      tourSeen: false,
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
      setCourse: (course) => set({ course }),
      setShowSteps: (showSteps) => set({ showSteps }),
      setTourSeen: (tourSeen) => set({ tourSeen }),
    }),
    { name: 'bench.preferences', storage: createJSONStorage(resolveStorage) },
  ),
);

/**
 * `system` stamps nothing, leaving `prefers-color-scheme` to decide; an explicit choice
 * stamps `data-theme` so it beats the OS in both directions.
 */
export function applyTheme(theme: ThemeChoice, root: HTMLElement): void {
  if (theme === 'system') {
    root.removeAttribute('data-theme');
    return;
  }
  root.setAttribute('data-theme', theme);
}
