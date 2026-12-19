import { expect, test } from '@playwright/test';

test.describe('FlowableBpmnEditor integration', () => {
  test('core lifecycle', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async () => {
      const api = (window as unknown as { __harness: { runCoreLifecycle: () => Promise<{ ok: boolean }> } }).__harness;
      return api.runCoreLifecycle();
    });
    expect(result.ok, JSON.stringify(result)).toBe(true);
  });

  test('two isolated instances', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async () => {
      return (window as unknown as { __harness: { runTwoInstances: () => Promise<{ ok: boolean }> } }).__harness.runTwoInstances();
    });
    expect(result.ok, JSON.stringify(result)).toBe(true);
  });

  test('sample extension wiring', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async () => {
      return (window as unknown as { __harness: { runExtension: () => Promise<{ ok: boolean }> } }).__harness.runExtension();
    });
    expect(result.ok, JSON.stringify(result)).toBe(true);
  });

  test('russian properties panel labels', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async () => {
      return (
        window as unknown as {
          __harness: { runRussianPropertiesPanel: () => Promise<{ ok: boolean }> };
        }
      ).__harness.runRussianPropertiesPanel();
    });
    expect(result.ok, JSON.stringify(result)).toBe(true);
  });

  test('failed import does not corrupt diagram', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async () => {
      return (
        window as unknown as {
          __harness: { runImportRollback: () => Promise<{ ok: boolean }> };
        }
      ).__harness.runImportRollback();
    });
    expect(result.ok, JSON.stringify(result)).toBe(true);
  });
});