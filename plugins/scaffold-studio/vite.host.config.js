import { defineConfig } from 'vite'

/**
 * Host bundle: one minified ESM file for Node. Node built-ins stay external;
 * the template directory is located at runtime relative to the package.
 */
export default defineConfig({
  build: {
    ssr: 'src/host/index.js',
    outDir: 'dist',
    emptyOutDir: false,
    minify: 'esbuild',
    target: 'node24',
    rollupOptions: {
      external: [/^node:/],
      output: {
        format: 'es',
        entryFileNames: 'index.js',
      },
    },
  },
})
