#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const editorPkg = resolve(root, 'packages/editor');
const hostDir = resolve(root, 'verify/standalone-host');
const packDir = resolve(hostDir, '.embed-pack');
const expectedPackPrefix = 'digitilius-flowable-bpmn-editor-';

function run(cmd, opts = {}) {
  execSync(cmd, { stdio: 'inherit', cwd: root, ...opts });
}

console.log('▶ build @digitilius/flowable-bpmn-editor');
run('npm run build -w packages/editor');

rmSync(packDir, { recursive: true, force: true });
mkdirSync(packDir, { recursive: true });

console.log('▶ npm pack packages/editor');
const packLog = execSync(`npm pack --pack-destination "${packDir}"`, {
  cwd: editorPkg,
  encoding: 'utf8'
});
const tarballName = packLog
  .trim()
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .pop();
if (!tarballName?.endsWith('.tgz')) {
  throw new Error(`Unexpected npm pack output:\n${packLog}`);
}
if (!tarballName.startsWith(expectedPackPrefix)) {
  throw new Error(
    `Expected packed tarball name to start with "${expectedPackPrefix}", got: ${tarballName}`
  );
}
const tarballPath = resolve(packDir, tarballName);

const tarListing = execSync(`tar -tzf "${tarballPath}"`, { encoding: 'utf8' });
for (const required of ['package/LICENSE', 'package/NOTICE']) {
  if (!tarListing.split('\n').some((line) => line === required || line === `${required}/`)) {
    throw new Error(`Packed tarball missing ${required}:\n${tarListing}`);
  }
}
console.log('✓ packed tarball includes LICENSE and NOTICE');

rmSync(resolve(hostDir, 'node_modules'), { recursive: true, force: true });
rmSync(resolve(hostDir, 'dist'), { recursive: true, force: true });

console.log(`▶ install packed tarball in standalone host (${tarballName})`);
run(`npm install --no-save "file:${tarballPath}"`, { cwd: hostDir });

console.log('▶ build standalone host');
run('npm run build', { cwd: hostDir });

console.log('▶ playwright embed e2e');
run('npx playwright test', {
  cwd: hostDir,
  env: { ...process.env, CI: process.env.CI ?? '1' }
});

console.log('✓ embed verification passed');