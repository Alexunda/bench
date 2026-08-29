import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Locale } from '../i18n/types.js';

/**
 * The only global state in the app: what it looks like and what language it speaks.
 *
 * Tool state deliberately does NOT live here — it lives in the URL hash, so a configured
 * calculator is a link you can send someone.
 */

export type ThemeChoice = 'system' | 'dark' | 'light';

/**
 * `localStorage` is not always there: a private window, an embedded webview, or a browser set
 * to block site data can leave it missing or make the accessor itself throw. Preferences are
 * a convenience, so they degrade to memory rather than taking the app down.
 */
function resolveStorage(): Storage {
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
  readonly setTheme: (theme: ThemeChoice) => void;
  readonly setLocale: (locale: Locale) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      // Danish by default: the courses are taught in Danish.
      theme: 'system',
      locale: 'da',
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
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
