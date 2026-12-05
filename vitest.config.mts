import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// `npm test` runs the suites in src/**/__tests__. They test plain library code (parser, unit
// factors), so they run in Node: no browser environment (jsdom) is needed or installed.
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    dir: 'src',
    // Several tests go through every pair of units (thousands of parses); they take a few seconds
    // and crossed the 5 s default when the machine was busy.
    testTimeout: 60_000,
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
