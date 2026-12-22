import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: resolve(__dirname, 'harness'),
  publicDir: false,
  server: {
    port: 5197,
    strictPort: true,
    host: '127.0.0.1'
  },
  resolve: {
    alias: {
      '@flowable-bpmn-editor/sample-extension': resolve(
        __dirname,
        '../../packages/sample-extension/src/index.ts'
      ),
      '@digitilius/flowable-bpmn-editor': resolve(__dirname, '../../packages/editor/src/index.ts')
    }
  }
});