import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**', '**/*.tsbuildinfo'],
  },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  /*
   * Architecture rule 1, enforced mechanically: packages/core is pure TypeScript.
   * No React, no platform APIs, no dependency on the app.
   */
  {
    files: ['packages/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-*', 'react-dom', 'react-dom/*'],
              message: 'packages/core must contain no React. Move this to apps/web.',
            },
            {
              group: ['node:*'],
              message: 'packages/core must be platform-free so it runs anywhere.',
            },
            {
              group: ['@bench/web', '@bench/web/*'],
              message: 'core must never import from the app. Dependencies point one way only.',
            },
          ],
        },
      ],
    },
  },

  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  {
    /*
     * Architecture rule 3: a tool is one file. A tool that is not a solver therefore exports
     * both its panel component and its manifest from the same module, which is exactly what
     * this rule warns about. The rule is right in general and wrong here.
     */
    files: ['apps/web/src/tools/*.tool.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },

  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: globals.node,
    },
  },

  {
    // Copied into dist/sw.js at build time; it runs as a service worker, not in a page.
    files: ['apps/web/build/sw-template.js'],
    languageOptions: {
      globals: globals.serviceworker,
    },
  },

  prettier,
);
