import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App.js';
import { loadDictionary } from './i18n/locale.js';
import { LocaleProvider } from './i18n/LocaleProvider.js';
import { registerServiceWorker } from './pwa/service-worker.js';
import { parseHash } from './routing/hash.js';
import { usePreferences } from './state/preferences.js';
import { landingTool, loadTool, toolEntryById } from './tools/registry.js';
import './styles/index.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Root element #root not found in index.html');
}

// Start fetching what the first screen needs before React runs, side by side: the stored
// language's dictionary and the tool the link names (ADR 0023). The tool's own Suspense shows
// the page around it while it arrives; the dictionary is awaited, so no key is ever shown raw.
const route = parseHash(window.location.hash);
const entry = route.toolId === '' ? landingTool() : toolEntryById(route.toolId);
if (entry) void loadTool(entry).catch(() => undefined);

registerServiceWorker();

loadDictionary(usePreferences.getState().locale).then(
  () => {
    createRoot(container).render(
      <StrictMode>
        <LocaleProvider>
          <App />
        </LocaleProvider>
      </StrictMode>,
    );
  },
  () => {
    // Nothing to say it in: index.html carries a bilingual fallback for exactly this.
    document.getElementById('boot-error')?.removeAttribute('hidden');
  },
);
