import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // types.ts is declaration-only: it has no statements to cover.
      exclude: [
        'src/**/*.test.ts',
        'src/index.ts',
        'src/test-support/**',
        'src/relations/types.ts',
        'src/sim/types.ts',
      ],
      thresholds: {
        statements: 95,
        branches: 95,
        functions: 95,
        lines: 95,
      },
      reporter: ['text', 'html'],
    },
  },
});
