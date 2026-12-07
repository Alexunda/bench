import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';

import { LocaleProvider } from '../i18n/LocaleProvider.js';
import { usePracticeLog } from '../state/practice-log.js';
import { usePreferences } from '../state/preferences.js';

/**
 * Renders inside the locale provider, with stored state reset so tests do not leak it. The tour
 * counts as seen unless a test says otherwise, so it does not cover what a test is looking at.
 */
export function renderWithLocale(
  ui: ReactElement,
  locale: 'da' | 'en' = 'en',
  preferences: Partial<
    Pick<ReturnType<typeof usePreferences.getState>, 'tourSeen' | 'course'>
  > = {},
): RenderResult {
  usePreferences.setState({
    locale,
    theme: 'system',
    course: 'all',
    showSteps: false,
    tourSeen: true,
    ...preferences,
  });
  usePracticeLog.setState({ attempts: [] });
  return render(<LocaleProvider>{ui}</LocaleProvider>);
}
