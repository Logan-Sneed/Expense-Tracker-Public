import { test, expect, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createDemoExpenses } from '../../fixtures/demo';

const REFERENCE = new Date('2026-11-28T18:00:00Z');
const KEY = 'expense-tracker-data';
interface ScreenshotRecord {
  id: string;
  file: string;
  feature: string;
  applicationState: string;
  viewport: { width: number; height: number } | null;
  imagePixels: { width: number; height: number };
  fictionalData: boolean;
  demoReferenceDate: string;
  capturedAt: string;
}

async function screenshot(page: Page, directory: string, inventory: ScreenshotRecord[], id: string, filename: string, feature: string, applicationState: string) {
  // Real browser render only: no overlays or post-generation image changes.
  const bytes = await page.screenshot({ path: path.join(directory, filename), fullPage: false, animations: 'disabled' });
  inventory.push({ id, file: 'docs/screenshots/' + filename, feature, applicationState, viewport: page.viewportSize(), imagePixels: { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }, fictionalData: true, demoReferenceDate: '2026-11-28', capturedAt: new Date().toISOString() });
}

test('SCREENSHOTS-001 captures ten actual application states with fictional data and a reproducible inventory', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000);
  const directory = path.resolve('docs/screenshots');
  await mkdir(directory, { recursive: true });
  const inventory: ScreenshotRecord[] = [];
  const records = createDemoExpenses(new Date(2026, 10, 28, 12));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.clock.install({ time: REFERENCE });
  await page.addInitScript(({ key, records }) => {
    if (!sessionStorage.getItem('screenshot-fixture-seeded')) {
      localStorage.setItem(key, JSON.stringify(records));
      sessionStorage.setItem('screenshot-fixture-seeded', 'yes');
    }
  }, { key: KEY, records });
  await page.goto('/');
  await expect(page.getByTestId('expense-row')).toHaveCount(30);
  await screenshot(page, directory, inventory, 'SHOT-01', '01-dashboard-desktop.png', 'Populated dashboard', 'Overview and category spending for 30 fictional current/previous-month records.');

  await page.getByRole('button', { name: '+ Add Expense', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: 'Add expense', exact: true });
  await dialog.getByLabel('Description', { exact: true }).fill('Weekend groceries');
  await dialog.getByLabel('Amount (USD)', { exact: true }).fill('42.75');
  await screenshot(page, directory, inventory, 'SHOT-02', '02-add-expense.png', 'Expense entry', 'Add form filled with a fictional example; it is not submitted.');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('button', { name: 'Edit Weekly groceries', exact: true }).first().click();
  dialog = page.getByRole('dialog', { name: 'Edit expense', exact: true });
  await expect(dialog.getByLabel('Description', { exact: true })).toHaveValue('Weekly groceries');
  await screenshot(page, directory, inventory, 'SHOT-03', '03-edit-expense.png', 'Expense editing', 'Existing fictional expense initializes all fields; edit is cancelled after capture.');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.locator('#expenses-title').evaluate((element) => element.closest('section')!.scrollIntoView({ block: 'start' }));
  await screenshot(page, directory, inventory, 'SHOT-04', '04-expense-list.png', 'Expense list', 'Transaction list, search and inclusive date/category filter controls.');
  await page.locator('#category-chart-title').evaluate((element) => element.closest('section')!.scrollIntoView({ block: 'start' }));
  await screenshot(page, directory, inventory, 'SHOT-05', '05-category-spending.png', 'Category visualization', 'Labelled numeric amounts and proportions across six categories.');

  await page.getByLabel('Search description', { exact: true }).fill('groceries');
  await page.locator('#category-filter').selectOption('Food');
  await page.getByLabel('From date', { exact: true }).fill('2026-11-01');
  await page.getByLabel('To date', { exact: true }).fill('2026-11-30');
  await expect(page.getByTestId('expense-row')).toHaveCount(1);
  await page.locator('#expenses-title').evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await screenshot(page, directory, inventory, 'SHOT-06', '06-search-filtered-results.png', 'Combined filters', 'Description groceries + Food + current month yields the matching fictional record.');
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();

  await page.evaluate(() => window.scrollTo(0, 0));
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  const download = await downloadPromise;
  const exportPath = testInfo.outputPath('screenshot-workflow-actual-export.csv');
  await download.saveAs(exportPath);
  await expect(page.getByRole('status').filter({ hasText: 'CSV downloaded with all 30 expenses' })).toBeVisible();
  await screenshot(page, directory, inventory, 'SHOT-07', '07-csv-export-workflow.png', 'CSV download', 'Actual CSV download completed; app confirmation states all 30 records are exported.');
  await testInfo.attach('actual-screenshot-workflow-export', { path: exportPath, contentType: 'text/csv' });

  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await expect(page.getByTestId('expense-row')).toHaveCount(30);
  await page.evaluate(() => window.scrollTo(0, 0));
  await screenshot(page, directory, inventory, 'SHOT-08', '08-dashboard-mobile.png', 'Mobile dashboard', 'The populated dashboard rendered at a 375 × 812 CSS-pixel viewport.');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));

  await page.getByRole('button', { name: '+ Add Expense', exact: true }).click();
  dialog = page.getByRole('dialog', { name: 'Add expense', exact: true });
  await dialog.getByLabel('Amount (USD)', { exact: true }).fill('-1');
  await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
  await expect(dialog.getByLabel('Amount (USD)', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await screenshot(page, directory, inventory, 'SHOT-09', '09-validation-feedback.png', 'Validation feedback', 'Missing description and negative amount show field-associated errors; no record is saved.');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  const emptyContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Guatemala', baseURL: 'http://127.0.0.1:4321' });
  try {
    const emptyPage = await emptyContext.newPage();
    await emptyPage.clock.install({ time: REFERENCE });
    await emptyPage.goto('/');
    await expect(emptyPage.getByRole('heading', { name: 'Your first expense starts the picture.', exact: true })).toBeVisible();
    await screenshot(emptyPage, directory, inventory, 'SHOT-10', '10-empty-state.png', 'First-use empty state', 'A separate clean browser context shows zero totals and optional non-destructive fictional demo initialization.');
  } finally { await emptyContext.close(); }

  expect(inventory).toHaveLength(10);
  await writeFile(path.join(directory, 'inventory.json'), JSON.stringify(inventory, null, 2));
  await testInfo.attach('screenshot-inventory', { body: JSON.stringify(inventory, null, 2), contentType: 'application/json' });
});
