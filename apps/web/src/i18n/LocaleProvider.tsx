import { type ReactNode, useEffect, useMemo, useReducer } from 'react';

import { usePreferences } from '../state/preferences.js';
import {
  LocaleContext,
  type LocaleContextValue,
  loadDictionary,
  loadedDictionary,
} from './locale.js';
import { type Locale, LOCALES, translate } from './types.js';

/**
 * Supplies `t` in the chosen language. Switching language fetches the other dictionary first
 * and keeps speaking the current one until it arrives, so the page never flashes raw keys.
 */
export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const wanted = usePreferences((state) => state.locale);
  // Only to re-render when a dictionary lands; `locale` below then moves to it.
  const [, arrived] = useReducer((count: number) => count + 1, 0);

  const locale: Locale | undefined = loadedDictionary(wanted)
    ? wanted
    : LOCALES.find((candidate) => loadedDictionary(candidate) !== undefined);

  useEffect(() => {
    if (loadedDictionary(wanted)) return;
    let current = true;
    loadDictionary(wanted).then(
      () => current && arrived(),
      // Offline with the other language never fetched: stay in the one that is here.
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [wanted]);

  useEffect(() => {
    // Screen readers pick their voice from this, and the page started out as `da`.
    if (locale) document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleContextValue | undefined>(() => {
    if (!locale) return undefined;
    const dictionary = loadedDictionary(locale) ?? {};
    return { locale, t: (key, params) => translate(dictionary, key, params) };
  }, [locale]);

  if (!value) return null;
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
