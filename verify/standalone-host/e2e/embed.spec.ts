import { expect, test } from '@playwright/test';

type EmbedHost = {
  getSingleMount: () => { canvas: HTMLElement; properties: HTMLElement } | null;
  runSingleEmbedCheck: (
    canvas: HTMLElement,
    properties: HTMLElement
  ) => Promise<{ ok: boolean; error?: string }>;
  getTwoMounts: () => {
    a: { canvas: HTMLElement; properties: HTMLElement };
    b: { canvas: HTMLElement; properties: HTMLElement };
  } | null;
  runTwoInstanceIsolationCheck: (
    a: { canvas: HTMLElement; properties: HTMLElement },
    b: { canvas: HTMLElement; properties: HTMLElement }
  ) => Promise<{ ok: boolean; error?: string }>;
};

test('packed tarball: single-instance lifecycle', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const host = (window as unknown as { __embedHost: EmbedHost }).__embedHost;
    const mount = host.getSingleMount();
    if (!mount) {
      return { ok: false, error: 'single mount missing' };
    }
    return host.runSingleEmbedCheck(mount.canvas, mount.properties);
  });
  expect(result.ok, JSON.stringify(result)).toBe(true);
});

test('packed tarball: two-instance isolation and partial destroy', async ({ page }) => {
  await page.goto('/#two');
  const result = await page.evaluate(async () => {
    const host = (window as unknown as { __embedHost: EmbedHost }).__embedHost;
    const mounts = host.getTwoMounts();
    if (!mounts) {
      return { ok: false, error: 'two mounts missing' };
    }
    return host.runTwoInstanceIsolationCheck(mounts.a, mounts.b);
  });
  expect(result.ok, JSON.stringify(result)).toBe(true);
});