import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';

import { LocaleProvider } from '../i18n/LocaleProvider.js';
import { usePreferences } from '../state/preferences.js';

/** Renders inside the locale provider, with preferences reset so tests do not leak state. */
export function renderWithLocale(ui: ReactElement, locale: 'da' | 'en' = 'en'): RenderResult {
  usePreferences.setState({ locale, theme: 'system' });
  return render(<LocaleProvider>{ui}</LocaleProvider>);
}
