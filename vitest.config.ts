import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'packages/*/src/**/*.ts',
        'apps/desktop/electron/**/*.ts',
        'apps/desktop/renderer/src/**/*.{ts,tsx}',
      ],
      exclude: ['**/node_modules/**', '**/dist/**', '**/dist-electron/**', '**/*.d.ts', '**/index.ts'],
    },
  },
});

