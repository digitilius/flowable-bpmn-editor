import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const repoRoot = resolve(__dirname, '../..');

export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    host: '127.0.0.1'
  },
  build: {
    sourcemap: true
  },
  resolve: {
    alias: {
      '@flowable-bpmn-editor/sample-extension': resolve(
        repoRoot,
        'packages/sample-extension/src/index.ts'
      ),
      '@digitilius/flowable-bpmn-editor': resolve(repoRoot, 'packages/editor/src/index.ts')
    }
  }
});