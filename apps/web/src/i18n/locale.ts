import { createContext, useContext } from 'react';

import type { Dictionary, Locale, TranslateParams } from './types.js';

/**
 * Dictionaries load one at a time (ADR 0023). Each is ~17 kB gzipped and a visitor reads one
 * language, so the other is fetched only when someone switches to it. `main.tsx` waits for the
 * stored language before the first render, so no key is ever shown raw while it arrives.
 */

const loaded: Partial<Record<Locale, Dictionary>> = {};
const pending: Partial<Record<Locale, Promise<Dictionary>>> = {};

function importDictionary(locale: Locale): Promise<Dictionary> {
  // Two literal paths, so the bundler makes each its own chunk.
  return locale === 'da'
    ? import('./da.js').then((module) => module.da)
    : import('./en.js').then((module) => module.en);
}

export function loadDictionary(locale: Locale): Promise<Dictionary> {
  const done = loaded[locale];
  if (done) return Promise.resolve(done);

  pending[locale] ??= importDictionary(locale).then(
    (dictionary) => {
      loaded[locale] = dictionary;
      return dictionary;
    },
    (error: unknown) => {
      delete pending[locale];
      throw error;
    },
  );
  return pending[locale];
}

/** The dictionary if it has arrived, without waiting. */
export function loadedDictionary(locale: Locale): Dictionary | undefined {
  return loaded[locale];
}

export interface LocaleContextValue {
  readonly locale: Locale;
  readonly t: (key: string, params?: TranslateParams) => string;
}

export const LocaleContext = createContext<LocaleContextValue | undefined>(undefined);

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error('useLocale must be used inside a LocaleProvider.');
  return value;
}
