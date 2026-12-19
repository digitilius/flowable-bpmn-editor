import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: resolve(__dirname, 'harness'),
  server: { port: 5199, strictPort: true, host: '127.0.0.1' },
  resolve: {
    alias: {
      '@flowable-bpmn-editor/sample-extension': resolve(
        __dirname,
        '../../sample-extension/src/index.ts'
      )
    }
  }
});