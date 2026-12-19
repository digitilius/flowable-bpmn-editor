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

test('extended extension sample directory user enables undo and revert', async ({ page }) => {
  await page.goto('/');

  await page.selectOption('#mode-select', 'extended');
  await page.waitForFunction(
    () => (window as unknown as { __demoEditor?: unknown }).__demoEditor != null
  );

  await page.selectOption('#sample-select', 'extension');
  await page.waitForTimeout(400);

  await page.locator('[data-element-id="assignTask"]').click();

  const directorySelect = page.locator('[data-entry-id="app-directory-user"] select');
  await expect(directorySelect).toBeEnabled({ timeout: 15_000 });
  await expect(directorySelect).toHaveValue('jdoe');

  await directorySelect.selectOption('jsmith');

  const undoBtn = page.locator('#btn-undo');
  await expect(undoBtn).toBeEnabled({ timeout: 5_000 });
  await undoBtn.click();

  await expect(directorySelect).toHaveValue('jdoe');
});

test('russian locale shows translated properties panel groups', async ({ page }) => {
  await page.goto('/');
  await page.selectOption('#lang-select', 'ru');
  await page.waitForFunction(
    () => (window as unknown as { __demoEditor?: unknown }).__demoEditor != null
  );

  await expect(page.locator('.bjsl-button')).toContainText('Нет проблем', { timeout: 15_000 });

  await page.selectOption('#mode-select', 'extended');
  await page.waitForTimeout(400);
  await page.selectOption('#sample-select', 'extension');
  await page.waitForTimeout(400);

  await page.locator('[data-element-id="assignTask"]').click();

  const header = page.locator('.bio-properties-panel-header-type');
  await expect(header).toContainText('Пользовательская задача', { timeout: 10_000 });
  await expect(header).not.toContainText('USER TASK');

  await expect(page.locator('#properties')).toContainText('Назначение из справочника', {
    timeout: 10_000
  });
  await expect(page.locator('#properties')).not.toContainText('Assignment');

  const englishLabel = page.locator('#properties label').filter({ hasText: /^Owner$/ });
  await expect(englishLabel).toHaveCount(0);

  const ownerEntry = page.locator('[data-entry-id="flowable-owner"]');
  if (await ownerEntry.count()) {
    await expect(ownerEntry).toContainText('Владелец');
  }

  await expect(page.locator('#diag-title')).toHaveText('Диагностика');
});

test('call activity sample shows call activity shape in subprocess', async ({ page }) => {
  await page.goto('/');
  await page.selectOption('#sample-select', 'call-activity');
  await page.waitForTimeout(500);
  await expect(page.locator('[data-element-id="callChild"]')).toBeVisible({ timeout: 10_000 });
});

test('extended mode directory assignment updates app and flowable assignee', async ({
  page
}) => {
  await page.goto('/');

  await page.selectOption('#mode-select', 'extended');
  await page.waitForFunction(
    () => (window as unknown as { __demoEditor?: unknown }).__demoEditor != null
  );

  await page.selectOption('#sample-select', 'extension');
  await page.waitForTimeout(400);
  await page.locator('[data-element-id="assignTask"]').click();

  const directorySelect = page.locator('[data-entry-id="app-directory-user"] select');
  await expect(directorySelect).toBeVisible({ timeout: 15_000 });
  await expect(directorySelect).toBeEnabled({ timeout: 15_000 });
  await expect(directorySelect.locator('option')).toHaveCount(4, { timeout: 15_000 });

  await directorySelect.selectOption('jdoe');

  const xml = await page.evaluate(async () => {
    const editor = (window as unknown as { __demoEditor: { exportXML: () => Promise<string> } })
      .__demoEditor;
    return editor.exportXML();
  });

  expect(xml).toContain('app:directoryUserId="jdoe"');
  expect(xml).toContain('app:directoryUserLabel="Jane Doe"');
  expect(xml).toContain('flowable:assignee="${jdoe}"');
});

test('initial load matches default sample selection', async ({ page }) => {
  await page.goto('/');

  await page.waitForFunction(
    () => (window as unknown as { __demoEditor?: unknown }).__demoEditor != null
  );

  await expect(page.locator('#sample-select')).toHaveValue('simple-approval');
  await expect(page.locator('[data-element-id="review"]')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('[data-element-id="start"]')).toBeVisible();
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