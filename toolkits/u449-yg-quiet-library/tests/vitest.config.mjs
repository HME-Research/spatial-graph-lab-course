// Run from the Spatial Graph Lab repository root.
export default {
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    environment: 'node',
    include: ['toolkits/u449-yg-quiet-library/tests/*.test.mjs'],
  },
};
