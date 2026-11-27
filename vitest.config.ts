import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const alias = { '@': fileURLToPath(new URL('./src', import.meta.url)) };
const setupFiles = ['tests/unit/setupOutline.ts'];

// The content tests run the seed harnesses and probes over every released template, so they get a
// longer per-test timeout than the rest of the suite.
export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'content',
          environment: 'node',
          include: ['tests/unit/content/**/*.test.ts'],
          setupFiles,
          testTimeout: 120_000,
        },
      },
      {
        resolve: { alias },
        test: {
          name: 'unit',
          testTimeout: 30_000,
          environment: 'node',
          include: ['tests/unit/**/*.test.ts'],
          exclude: ['tests/unit/content/**'],
          setupFiles,
        },
      },
    ],
  },
});
