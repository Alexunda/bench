import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

import { serviceWorker } from './build/service-worker.js';
import { toolIndex } from './build/tool-index.js';

const path = (relative: string) => decodeURIComponent(new URL(relative, import.meta.url).pathname);

export default defineConfig({
  // Relative, so the same build works at a domain's root and under a GitHub Pages project path.
  // Hash routing means there is only ever one HTML file to serve.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    toolIndex(path('./src/tools')),
    serviceWorker(path('./build/sw-template.js')),
  ],
  build: {
    // `scripts/check-budget.mjs` reads it to find what the first screen loads.
    manifest: true,
  },
  test: {
    environment: 'jsdom',
    // jsdom only exposes localStorage for a real origin, and the preferences store persists.
    environmentOptions: { jsdom: { url: 'http://localhost:5173/' } },
    include: ['src/**/*.test.tsx', 'src/**/*.test.ts', 'build/**/*.test.ts'],
    setupFiles: ['./src/test-support/setup.ts'],
    restoreMocks: true,
  },
});
