import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tools/code-map/tests/**/*.test.mjs'],
    testTimeout: 60_000,
  },
});
