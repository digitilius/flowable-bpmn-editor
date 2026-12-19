#!/usr/bin/env node
/**
 * Exports demo sample BPMN through FlowableBpmnEditor (unedited + edited) for Java compat tests.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../..');
const outDir = resolve(repoRoot, 'compat/flowable-8/src/test/resources/roundtrip');
const viteBin = resolve(repoRoot, 'node_modules/vite/bin/vite.js');

function killVite(child) {
  if (!child?.pid) {
    return;
  }
  try {
    if (process.platform !== 'win32') {
      process.kill(-child.pid, 'SIGKILL');
    } else {
      child.kill('SIGKILL');
    }
  } catch {
    try {
      child.kill('SIGKILL');
    } catch {
      /* already dead */
    }
  }
}

function startVite() {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      process.execPath,
      [viteBin, '--config', resolve(__dirname, 'vite.config.ts')],
      {
        cwd: repoRoot,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: process.platform !== 'win32'
      }
    );

    let resolved = false;
    let log = '';
    const onData = (chunk) => {
      const text = chunk.toString();
      log += text;
      if (text.includes('127.0.0.1:5197')) {
        resolved = true;
        resolvePromise(child);
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', (code) => {
      if (!resolved) {
        reject(new Error(`Vite exited with ${code}\n${log}`));
      }
    });
    setTimeout(() => {
      if (!resolved) {
        killVite(child);
        reject(new Error('Timed out waiting for Vite dev server'));
      }
    }, 60_000);
  });
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const vite = await startVite();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error('[browser]', msg.text());
    }
  });
  page.on('pageerror', (err) => console.error('[page]', err.message));

  try {
    await page.goto('http://127.0.0.1:5197/');
    await page.waitForFunction(() => typeof window.__exportRoundtrips === 'function', {
      timeout: 60_000
    });
    const results = await page.evaluate(async () => {
      return window.__exportRoundtrips();
    });

    for (const [id, { unedited, edited }] of Object.entries(results)) {
      writeFileSync(resolve(outDir, `${id}-unedited.bpmn20.xml`), unedited, 'utf8');
      writeFileSync(resolve(outDir, `${id}-edited.bpmn20.xml`), edited, 'utf8');
    }

    writeFileSync(
      resolve(outDir, 'manifest.json'),
      JSON.stringify(
        {
          generator: 'compat/export/run-export.mjs',
          editorPackage: 'flowable-bpmn-editor',
          samples: Object.keys(results)
        },
        null,
        2
      ),
      'utf8'
    );

    console.log(`Wrote ${Object.keys(results).length * 2} BPMN files to ${outDir}`);
  } finally {
    await browser.close();
    killVite(vite);
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });