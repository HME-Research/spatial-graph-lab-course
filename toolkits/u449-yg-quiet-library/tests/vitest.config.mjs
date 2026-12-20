import { defineConfig } from 'vitest/config';

// Run from the Spatial Graph Lab repository root.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    include: ['toolkits/u449-yg-quiet-library/tests/*.test.mjs'],
  },
});
