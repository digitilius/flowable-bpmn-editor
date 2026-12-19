import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/** Bundles `src/styles.css` (+ bpmn.io asset imports) into `dist/style.css`. */
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/styles-entry.ts'),
      formats: ['es'],
      fileName: () => 'styles-bundle.js'
    },
    rollupOptions: {
      output: {
        assetFileNames: 'style.css'
      }
    }
  }
});