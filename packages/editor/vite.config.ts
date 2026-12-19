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
      name: 'FlowableBpmnEditor',
      formats: ['es', 'cjs'],
      fileName: (format) =>
        format === 'es' ? 'flowable-bpmn-editor.js' : 'flowable-bpmn-editor.cjs'
    },
    rollupOptions: {
      external: [
        /^@jylups\//,
        /^bpmn-js/,
        /^diagram-js/,
        /^@bpmn-io\//,
        /^moddle/,
        /^min-dash/,
        /^tiny-svg/
      ]
    },
    sourcemap: true
  }
});