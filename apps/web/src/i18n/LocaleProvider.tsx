import { type ReactNode, useMemo } from 'react';

import { usePreferences } from '../state/preferences.js';
import { DICTIONARIES, LocaleContext, type LocaleContextValue } from './locale.js';
import { translate } from './types.js';

export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const locale = usePreferences((state) => state.locale);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      t: (key, params) => translate(DICTIONARIES[locale], key, params),
    }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
