import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

/**
 * Browser bundle: one minified CommonJS file wrapped in the DSH module-loader
 * contract. React stays external and comes from the page module table.
 */
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: 'esbuild',
    target: 'es2022',
    lib: {
      entry: 'src/client/index.js',
      formats: ['cjs'],
      fileName: () => 'client.js',
    },
    rollupOptions: {
      external: ['react'],
      output: {
        exports: 'named',
        banner: `window.__ModuleLoader__.load({id:${JSON.stringify(pkg.name)},factory(require){var module={exports:{}};var exports=module.exports;`,
        footer: 'return module.exports}});',
      },
    },
  },
})
