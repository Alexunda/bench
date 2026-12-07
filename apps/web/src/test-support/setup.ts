import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import { loadKatex } from '../components/katex-loader.js';
import { loadDictionary } from '../i18n/locale.js';
import { LOCALES } from '../i18n/types.js';

// Testing Library's automatic cleanup only runs when `globals` is enabled. This project
// imports its test helpers explicitly, so the teardown is explicit too — without it the DOM
// accumulates across tests and every query finds several matches.
afterEach(cleanup);

// The app fetches KaTeX and the dictionaries on demand (ADR 0023). Tests render synchronously and
// in both languages, so everything is fetched once up front and every render finds it there.
await Promise.all([loadKatex(), ...LOCALES.map((locale) => loadDictionary(locale))]);
