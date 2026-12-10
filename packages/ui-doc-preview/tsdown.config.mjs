export default {
  entry: ['src/index.tsx'],
  format: ['esm', 'cjs'],
  fixedExtension: false,
  dts: { generator: 'tsgo' },
  deps: { neverBundle: ['react', 'react/jsx-runtime'] },
}
