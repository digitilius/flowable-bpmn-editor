import { expect, test } from '@playwright/test';

const consoleErrors: string[] = [];
const pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  consoleErrors.length = 0;
  pageErrors.length = 0;

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
});

test.afterEach(() => {
  expect(consoleErrors, `console errors: ${consoleErrors.join('\n')}`).toEqual([]);
  expect(pageErrors, `page errors: ${pageErrors.join('\n')}`).toEqual([]);
});

test('demo stand smoke', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('#canvas')).toBeVisible();
  await expect(page.locator('#properties')).toBeVisible();
  await expect(page.locator('.bjs-powered-by')).toBeVisible();

  await page.selectOption('#lang-select', 'ru');
  await expect(page.locator('#btn-new')).toContainText('Новый');

  await page.selectOption('#lang-select', 'en');
  await page.selectOption('#sample-select', 'simple-approval');
  await page.waitForTimeout(300);

  await page.selectOption('#mode-select', 'extended');
  await page.waitForTimeout(500);
  await page.selectOption('#sample-select', 'extension');

  await page.evaluate(() => {
    const editor = (window as unknown as { __demoEditor: { get: (n: string) => unknown } })
      .__demoEditor;
    const registry = editor.get('elementRegistry') as {
      getAll: () => Array<{ type: string; id: string }>;
    };
    const modeling = editor.get('modeling') as {
      updateProperties: (el: unknown, props: object) => void;
    };
    const start = registry.getAll().find((el) => el.type === 'bpmn:StartEvent');
    if (!start) {
      throw new Error('no start event');
    }
    modeling.updateProperties(start, { name: 'Smoke test edit' });
  });
  await expect(page.locator('#btn-undo')).toBeEnabled();
  await page.locator('#btn-undo').click();
  await expect(page.locator('#btn-redo')).toBeEnabled();
  await page.locator('#btn-redo').click();

  await page.locator('#btn-export-xml').click();
  await page.locator('#btn-export-svg').click();
  await page.locator('#btn-fit').click();

  await page.selectOption('#mode-select', 'standard');
  await page.waitForTimeout(300);

  const diagnosticsItem = page.locator('#diagnostics-list li').first();
  if (await diagnosticsItem.getAttribute('data-element-id')) {
    await diagnosticsItem.click();
  }

  await expect(page.locator('.djs-container')).toBeVisible();
});