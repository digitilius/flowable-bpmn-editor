import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
  plugins: [
    dts({
      insertTypesEntry: true,
      tsconfigPath: './tsconfig.build.json',
      rollupTypes: true
    })
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'sample-extension.js'
    },
    rollupOptions: {
      external: [
        /^@jylups\//,
        /^bpmn-js/,
        /^diagram-js/,
        /^@bpmn-io\//,
        /^@digitilius\/flowable-bpmn-editor/
      ]
    }
  }
});