import { createContext, useContext } from 'react';

import { da } from './da.js';
import { en } from './en.js';
import type { Dictionary, Locale, TranslateParams } from './types.js';

export const DICTIONARIES: Record<Locale, Dictionary> = { da, en };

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
