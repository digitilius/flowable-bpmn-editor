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

const VITE_URL = 'http://127.0.0.1:5197/';
const VITE_READY_TIMEOUT_MS = 60_000;
const VITE_POLL_MS = 200;

function startVite() {
  return new Promise((resolvePromise, reject) => {
    let settled = false;
    let log = '';
    const appendLog = (chunk) => {
      log += chunk.toString();
    };

    const child = spawn(
      process.execPath,
      [viteBin, '--config', resolve(__dirname, 'vite.config.ts')],
      {
        cwd: repoRoot,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: process.platform !== 'win32',
        env: {
          ...process.env,
          NO_COLOR: '1',
          FORCE_COLOR: '0'
        }
      }
    );

    child.stdout.on('data', appendLog);
    child.stderr.on('data', appendLog);

    const fail = (message) => {
      if (settled) {
        return;
      }
      settled = true;
      clearInterval(pollTimer);
      clearTimeout(timeoutTimer);
      killVite(child);
      reject(
        new Error(
          `${message}\n--- vite stdout/stderr ---\n${log || '(empty)'}`
        )
      );
    };

    const succeed = () => {
      if (settled) {
        return;
      }
      settled = true;
      clearInterval(pollTimer);
      clearTimeout(timeoutTimer);
      resolvePromise(child);
    };

    child.on('exit', (code, signal) => {
      if (!settled) {
        fail(`Vite exited before ready (code=${code ?? 'null'}, signal=${signal ?? 'null'})`);
      }
    });

    const timeoutTimer = setTimeout(() => {
      fail('Timed out waiting for Vite dev server');
    }, VITE_READY_TIMEOUT_MS);

    const pollTimer = setInterval(async () => {
      if (settled) {
        return;
      }
      try {
        const res = await fetch(VITE_URL, { redirect: 'manual' });
        if (res.status === 200) {
          succeed();
        }
      } catch {
        /* not listening yet */
      }
    }, VITE_POLL_MS);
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
          editorPackage: '@digitilius/flowable-bpmn-editor',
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