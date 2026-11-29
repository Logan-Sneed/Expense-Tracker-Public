import { test, expect, chromium, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import type { Expense } from '../../types/expense';

const KEY = 'expense-tracker-data';
const REFERENCE = new Date('2026-11-28T18:00:00Z');
const record = (id = 'original', amount = 12.3, date = '2026-11-01', category: Expense['category'] = 'Food', description = 'Fictional groceries'): Expense => ({ id, amount, date, category, description });
const filterRecords = [
  record('a', 50, '2026-11-01', 'Food', 'Groceries market'),
  record('b', 12.3, '2026-11-15', 'Food', 'Café lunch'),
  record('c', 64, '2026-11-30', 'Transportation', 'Monthly transit'),
  record('d', 20, '2026-10-31', 'Food', 'Groceries refill'),
  record('e', 100, '2026-11-20', 'Bills', 'Utilities'),
];

async function start(page: Page, records: Expense[] = [], raw?: string) {
  await page.clock.install({ time: REFERENCE });
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem('expense-test-seeded')) {
      localStorage.setItem(key, value);
      sessionStorage.setItem('expense-test-seeded', 'yes');
    }
  }, { key: KEY, value: raw ?? JSON.stringify(records) });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Expense Tracker', exact: true })).toBeVisible();
  await expect(page.getByText('Loading your expenses…', { exact: true })).toBeHidden();
}

async function stored(page: Page): Promise<Expense[]> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]') as Expense[], KEY);
}

async function openAdd(page: Page) {
  await page.getByRole('button', { name: '+ Add Expense', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add expense', exact: true });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function fillExpense(page: Page, description = 'Coffee test purchase', amount = '4.25', date = '2026-11-28', category = 'Food') {
  const dialog = page.getByRole('dialog', { name: /Add expense|Edit expense/ });
  await dialog.getByLabel('Description', { exact: true }).fill(description);
  await dialog.getByLabel('Amount (USD)', { exact: true }).fill(amount);
  await dialog.getByLabel('Transaction date', { exact: true }).fill(date);
  await dialog.getByLabel('Category', { exact: true }).selectOption(category);
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], value = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && ch === ',') { row.push(value); value = ''; }
    else if (!quoted && (ch === '\r' || ch === '\n')) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(value); rows.push(row); row = []; value = '';
    } else value += ch;
  }
  if (quoted) throw new Error('Unterminated CSV quoted field');
  row.push(value); rows.push(row);
  return rows;
}

async function axeCheck(page: Page, testInfo: TestInfo) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  await testInfo.attach('axe-results', { body: JSON.stringify(results, null, 2), contentType: 'application/json' });
  const material = results.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact || '') || violation.id === 'color-contrast');
  expect(material, JSON.stringify(material.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })))).toEqual([]);
}

test('E2E-001 empty initialization shows zero totals, empty state and disabled export', async ({ page }) => {
  await start(page);
  await expect(page.getByTestId('total-spending')).toHaveText('$0.00');
  await expect(page.getByTestId('month-spending')).toHaveText('$0.00');
  await expect(page.getByTestId('top-category')).toHaveText('No expenses yet');
  await expect(page.getByRole('button', { name: 'Export CSV', exact: true })).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'A clear picture starts with one expense' })).toBeVisible();
  expect(await stored(page)).toEqual([]);
});

test('E2E-002 create expense displays and persists validated values', async ({ page }) => {
  await start(page);
  const dialog = await openAdd(page);
  await fillExpense(page);
  await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('expense-row')).toHaveCount(1);
  await expect(page.getByTestId('expense-row')).toContainText('Coffee test purchase');
  await expect(page.getByTestId('expense-row')).toContainText('$4.25');
  const records = await stored(page);
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({ description: 'Coffee test purchase', amount: 4.25, date: '2026-11-28', category: 'Food' });
  expect(records[0].id).toMatch(/^[0-9a-f-]{36}$/);
});

test('E2E-003 edit prepopulates all values and preserves the original identity', async ({ page }) => {
  await start(page, [record()]);
  await page.getByRole('button', { name: 'Edit Fictional groceries', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit expense', exact: true });
  await expect(dialog.getByLabel('Description', { exact: true })).toHaveValue('Fictional groceries');
  await expect(dialog.getByLabel('Amount (USD)', { exact: true })).toHaveValue('12.30');
  await expect(dialog.getByLabel('Transaction date', { exact: true })).toHaveValue('2026-11-01');
  await expect(dialog.getByLabel('Category', { exact: true })).toHaveValue('Food');
  await fillExpense(page, 'Updated grocery purchase', '18.45', '2026-11-05', 'Shopping');
  await dialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(dialog).toBeHidden();
  const records = await stored(page);
  expect(records).toEqual([record('original', 18.45, '2026-11-05', 'Shopping', 'Updated grocery purchase')]);
  await expect(page.getByTestId('expense-row')).toHaveAttribute('data-expense-id', 'original');
});

test('E2E-004 confirmed deletion removes only the chosen record and updates totals', async ({ page }) => {
  await start(page, [record('a', 12.3, '2026-11-01', 'Food', 'Delete target'), record('b', 5, '2026-11-02', 'Other', 'Keep target')]);
  await page.getByRole('button', { name: 'Delete Delete target', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete this expense?', exact: true });
  await expect(dialog).toContainText('This cannot be undone');
  await dialog.getByRole('button', { name: 'Delete expense', exact: true }).click();
  await expect(page.getByTestId('expense-row')).toHaveCount(1);
  expect((await stored(page)).map((expense) => expense.id)).toEqual(['b']);
  await expect(page.getByTestId('total-spending')).toHaveText('$5.00');
});

test('E2E-005 cancel deletion preserves the original record', async ({ page }) => {
  await start(page, [record()]);
  await page.getByRole('button', { name: 'Delete Fictional groceries', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await stored(page)).toEqual([record()]);
});

test('E2E-006 cancel expense entry leaves storage unchanged', async ({ page }) => {
  await start(page);
  const dialog = await openAdd(page);
  await fillExpense(page);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(await stored(page)).toEqual([]);
  await expect(page.getByRole('button', { name: '+ Add Expense', exact: true })).toBeFocused();
});

test('E2E-007 Escape closes expense dialog without saving and restores focus', async ({ page }) => {
  await start(page);
  const dialog = await openAdd(page);
  await expect(dialog.getByLabel('Description', { exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: '+ Add Expense', exact: true })).toBeFocused();
  expect(await stored(page)).toEqual([]);
});

test('E2E-008 keyboard tab navigation remains inside the modal with visible focus', async ({ page }) => {
  await start(page, [record()]);
  const dialog = await openAdd(page);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const active = await dialog.evaluate((element) => ({ inside: element.contains(document.activeElement), tag: document.activeElement?.tagName, id: document.activeElement?.id }));
    expect(active.inside, `Tab ${i + 1}: focused ${active.tag}#${active.id}`).toBe(true);
  }
  const focus = await page.evaluate(() => {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement)) return null;
    const style = getComputedStyle(element);
    return { outline: style.outlineStyle, width: parseFloat(style.outlineWidth), shadow: style.boxShadow };
  });
  expect(focus).not.toBeNull();
  expect((focus!.outline !== 'none' && focus!.width > 0) || focus!.shadow !== 'none').toBe(true);
  await dialog.getByRole('button', { name: 'Close expense form', exact: true }).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Add expense', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Close expense form', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Delete Fictional groceries', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: 'Delete this expense?', exact: true });
  const first = confirmation.getByRole('button', { name: 'Close confirmation', exact: true });
  const last = confirmation.getByRole('button', { name: 'Delete expense', exact: true });
  await first.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(confirmation).toBeHidden();
  await expect(page.getByRole('button', { name: 'Delete Fictional groceries', exact: true })).toBeFocused();
  expect(await stored(page)).toEqual([record()]);
});

test('E2E-009 exact summaries independently reconcile totals, local month and top category', async ({ page }) => {
  await start(page, [record('a', 0.1), record('b', 0.2), record('c', 12.3, '2026-11-30', 'Bills', 'Internet'), record('d', 5, '2026-10-31', 'Other', 'Donation')]);
  await expect(page.getByTestId('total-spending')).toHaveText('$17.60');
  await expect(page.getByTestId('month-spending')).toHaveText('$12.60');
  await expect(page.getByTestId('top-category')).toHaveText('Bills');
  const chart = page.getByRole('list', { name: 'Category spending totals', exact: true });
  await expect(chart.locator('li').filter({ hasText: 'Food' })).toContainText('$0.30');
  await expect(chart.locator('li').filter({ hasText: 'Bills' })).toContainText('$12.30');
  await expect(chart.locator('li').filter({ hasText: 'Other' })).toContainText('$5.00');
  await expect(page.getByTestId('expense-row').filter({ hasText: 'Internet' }).locator('time')).toHaveText('Nov 30, 2026');
});

test('E2E-010 description search is case-insensitive and overview totals stay unfiltered', async ({ page }) => {
  await start(page, filterRecords);
  await page.getByLabel('Search description', { exact: true }).fill('GROCERIES');
  await expect(page.getByTestId('expense-row')).toHaveCount(2);
  await expect(page.getByTestId('total-spending')).toHaveText('$246.30');
});

test('E2E-011 category filter displays only the selected category', async ({ page }) => {
  await start(page, filterRecords);
  await page.locator('#category-filter').selectOption('Food');
  await expect(page.getByTestId('expense-row')).toHaveCount(3);
  for (const row of await page.getByTestId('expense-row').all()) await expect(row).toContainText('Food');
});

test('E2E-012 date filters include both calendar boundaries', async ({ page }) => {
  await start(page, filterRecords);
  await page.getByLabel('From date', { exact: true }).fill('2026-11-01');
  await page.getByLabel('To date', { exact: true }).fill('2026-11-15');
  await expect(page.getByTestId('expense-row')).toHaveCount(2);
  expect(await page.getByTestId('expense-row').first().getAttribute('data-expense-id')).toBe('b');
  await expect(page.getByTestId('expense-row').filter({ hasText: 'Groceries market' })).toBeVisible();
});

test('E2E-013 combined search/category/date filtering and clear filters work', async ({ page }) => {
  await start(page, filterRecords);
  await page.getByLabel('Search description', { exact: true }).fill('groceries');
  await page.locator('#category-filter').selectOption('Food');
  await page.getByLabel('From date', { exact: true }).fill('2026-11-01');
  await page.getByLabel('To date', { exact: true }).fill('2026-11-01');
  await expect(page.getByTestId('expense-row')).toHaveCount(1);
  await expect(page.getByTestId('expense-row')).toContainText('Groceries market');
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(page.getByTestId('expense-row')).toHaveCount(5);
});

test('E2E-014 unmatched search shows a useful empty state without deleting data', async ({ page }) => {
  await start(page, filterRecords);
  await page.getByLabel('Search description', { exact: true }).fill('nonexistent transaction');
  await expect(page.getByRole('heading', { name: 'No matching expenses', exact: true })).toBeVisible();
  await expect(page.getByTestId('expense-row')).toHaveCount(0);
  expect(await stored(page)).toHaveLength(5);
});

test('E2E-015 reversed date range shows an associated error and no results', async ({ page }) => {
  await start(page, filterRecords);
  await page.getByLabel('From date', { exact: true }).fill('2026-11-30');
  await page.getByLabel('To date', { exact: true }).fill('2026-11-01');
  await expect(page.getByRole('alert').filter({ hasText: 'From date must be on or before To date.' })).toHaveText('From date must be on or before To date.');
  await expect(page.getByLabel('From date', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByTestId('expense-row')).toHaveCount(0);
});

test('E2E-016 refresh preserves an edited record and its identity', async ({ page }) => {
  await start(page, [record()]);
  await page.getByRole('button', { name: 'Edit Fictional groceries', exact: true }).click();
  await fillExpense(page, 'Persisted edit', '6.99');
  await page.getByRole('dialog').getByRole('button', { name: 'Save changes', exact: true }).click();
  await page.reload();
  await expect(page.getByTestId('expense-row')).toContainText('Persisted edit');
  await expect(page.getByTestId('expense-row')).toHaveAttribute('data-expense-id', 'original');
  expect((await stored(page))[0].amount).toBe(6.99);
});

test('E2E-017 a real persistent browser restart preserves localStorage', async ({}, testInfo) => {
  const profile = path.resolve(testInfo.outputPath('restart-profile'));
  const outputDirectory = path.resolve(testInfo.outputDir);
  expect(profile.startsWith(outputDirectory + path.sep)).toBe(true);
  const options = { channel: process.env.CI ? undefined : 'chrome', headless: true, baseURL: 'http://127.0.0.1:4321', timezoneId: 'America/Guatemala' };
  let context = await chromium.launchPersistentContext(profile, options);
  try {
    let page = context.pages()[0] || await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('button', { name: '+ Add Expense', exact: true })).toBeEnabled();
    const dialog = await openAdd(page);
    await fillExpense(page, 'Browser restart fixture', '11.45');
    await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
    const before = await stored(page);
    await context.close();
    context = await chromium.launchPersistentContext(profile, options);
    page = context.pages()[0] || await context.newPage();
    await page.goto('/');
    await expect(page.getByTestId('expense-row')).toContainText('Browser restart fixture');
    expect(await stored(page)).toEqual(before);
  } finally {
    await context.close();
    // The profile is a test-created child of the resolved test output directory.
    await rm(profile, { recursive: true, force: true });
  }
});

test('E2E-018 malformed JSON storage shows a safe error and is never overwritten', async ({ page }) => {
  await start(page, [], '{broken');
  await expect(page.getByRole('alert').filter({ hasText: 'Browser storage needs attention' })).toContainText('Saved expenses could not be read safely');
  await expect(page.getByRole('button', { name: '+ Add Expense', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Export CSV', exact: true })).toBeDisabled();
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('{broken');
  await expect(page.getByRole('button', { name: 'Load fictional demo', exact: true })).toBeHidden();
});

test('E2E-019 invalid stored schema, category and calendar date do not enter UI', async ({ page }) => {
  await start(page, [], JSON.stringify([{ ...record(), date: '2026-02-30', category: 'Injected category' }]));
  await expect(page.getByRole('alert').filter({ hasText: 'Browser storage needs attention' })).toContainText('Saved expenses could not be read safely');
  await expect(page.getByTestId('expense-row')).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toContain('2026-02-30');
});

test('E2E-020 denied storage getter has no unhandled error or internal diagnostic disclosure', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('PRIVATE_TEST_DIAGNOSTIC', 'SecurityError'); } }));
  await page.goto('/');
  await expect(page.getByRole('alert').filter({ hasText: 'Browser storage needs attention' })).toContainText('Saved expenses are unavailable');
  await expect(page.getByRole('button', { name: '+ Add Expense', exact: true })).toBeDisabled();
  await expect(page.locator('body')).not.toContainText('PRIVATE_TEST_DIAGNOSTIC');
  expect(errors).toEqual([]);
});

test('E2E-021 failed storage write preserves previous data and leaves the form open', async ({ page }) => {
  await start(page, [record()]);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'expense-tracker-data') throw new DOMException('PRIVATE_TEST_DIAGNOSTIC', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
  const dialog = await openAdd(page);
  await fillExpense(page, 'Unsaved expense', '2.50');
  await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText('Expenses were not saved');
  await expect(dialog.getByLabel('Description', { exact: true })).toHaveValue('Unsaved expense');
  expect(await stored(page)).toEqual([record()]);
  await expect(page.locator('body')).not.toContainText('PRIVATE_TEST_DIAGNOSTIC');
});

test('E2E-022 missing fields produce labelled errors and focus the first invalid field', async ({ page }) => {
  await start(page);
  const dialog = await openAdd(page);
  await dialog.getByLabel('Transaction date', { exact: true }).fill('');
  await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
  await expect(dialog.getByText('Enter a description.', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Enter a valid calendar date.', { exact: true })).toBeVisible();
  await expect(dialog.getByLabel('Description', { exact: true })).toBeFocused();
  await expect(dialog.getByLabel('Description', { exact: true })).toHaveAttribute('aria-describedby', 'description-error');
  expect(await stored(page)).toEqual([]);
});

for (const [id, amount] of [['023', '-1'], ['024', '0'], ['025', 'NaN'], ['026', '0.001'], ['027', '90071992547409.92']] as const) {
  test(`E2E-${id} invalid amount ${amount} is refused without persistence`, async ({ page }) => {
    await start(page);
    const dialog = await openAdd(page);
    await fillExpense(page, 'Invalid amount case', amount);
    await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
    await expect(dialog.getByLabel('Amount (USD)', { exact: true })).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog).toBeVisible();
    expect(await stored(page)).toEqual([]);
  });
}

test('E2E-028 one-cent boundary is accepted and correctly formatted', async ({ page }) => {
  await start(page);
  const dialog = await openAdd(page);
  await fillExpense(page, 'One cent fixture', '0.01');
  await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
  await expect(page.getByTestId('total-spending')).toHaveText('$0.01');
  expect((await stored(page))[0].amount).toBe(0.01);
});

test('E2E-029 actual downloaded CSV independently parses headers, escaped values and literal formulas', async ({ page }, testInfo) => {
  const records = [
    record('csv1', 12.3, '2026-11-01', 'Food', 'Café, "bakery"\nnext line'),
    record('csv2', 0.1, '2026-11-02', 'Other', '  =SUM(A1:A2)'),
    record('csv3', 2, '2026-11-03', 'Other', '+danger'),
    record('csv4', 3, '2026-11-04', 'Other', '\t@danger'),
    record('csv5', 4, '2026-11-05', 'Other', '-danger'),
  ];
  await start(page, records);
  await page.getByLabel('Search description', { exact: true }).fill('no list matches');
  const promise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  const download = await promise;
  expect(download.suggestedFilename()).toBe('expense-tracker.csv');
  const target = testInfo.outputPath('actual-expense-export.csv');
  await download.saveAs(target);
  const csv = await readFile(target, 'utf8');
  const rows = parseCSV(csv);
  expect(rows).toEqual([
    ['Date', 'Category', 'Description', 'Amount'],
    ['2026-11-01', 'Food', 'Café, "bakery"\nnext line', '12.30'],
    ['2026-11-02', 'Other', "'  =SUM(A1:A2)", '0.10'],
    ['2026-11-03', 'Other', "'+danger", '2.00'],
    ['2026-11-04', 'Other', "'\t@danger", '3.00'],
    ['2026-11-05', 'Other', "'-danger", '4.00'],
  ]);
  await testInfo.attach('actual-downloaded-csv', { path: target, contentType: 'text/csv' });
  await expect(page.getByRole('status').filter({ hasText: 'CSV downloaded with all 5 expenses' })).toBeVisible();
});

test('E2E-030 demo loading requires confirmation and cannot replace existing user records', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Load fictional demo', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: 'Explore with fictional expenses?', exact: true });
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(await stored(page)).toEqual([]);
  await page.getByRole('button', { name: 'Load fictional demo', exact: true }).click();
  dialog = page.getByRole('dialog', { name: 'Explore with fictional expenses?', exact: true });
  await dialog.getByRole('button', { name: 'Load demo expenses', exact: true }).click();
  await expect(page.getByTestId('expense-row')).toHaveCount(30);
  const records = await stored(page);
  expect(records).toHaveLength(30);
  expect(new Set(records.map((expense) => expense.category)).size).toBe(6);
  expect([...new Set(records.map((expense) => expense.date.slice(0, 7)))].sort()).toEqual(['2026-10', '2026-11']);
  await expect(page.getByRole('button', { name: 'Load fictional demo', exact: true })).toBeHidden();
});

for (const [id, width, height] of [['031', 1440, 1000], ['032', 768, 1024], ['033', 375, 812]] as const) {
  test(`E2E-${id} ${width}px layout has no horizontal overflow and keeps controls reachable`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await start(page, [record('long', 1250.5, '2026-11-28', 'Shopping', 'Fictional long-description wrapping check '.repeat(12))]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.getByRole('button', { name: '+ Add Expense', exact: true })).toBeVisible();
    const dialog = await openAdd(page);
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeLessThanOrEqual(width);
    await expect(dialog.getByRole('button', { name: 'Add expense', exact: true })).toBeVisible();
  });
}

test('E2E-034 dashboard passes axe serious/critical and contrast checks', async ({ page }, testInfo) => {
  await start(page, filterRecords);
  await axeCheck(page, testInfo);
});

test('E2E-035 expense modal passes axe serious/critical and contrast checks', async ({ page }, testInfo) => {
  await start(page, filterRecords);
  await openAdd(page);
  await axeCheck(page, testInfo);
});

test('E2E-036 validation state passes axe serious/critical and contrast checks', async ({ page }, testInfo) => {
  await start(page);
  const dialog = await openAdd(page);
  await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
  await axeCheck(page, testInfo);
});

test('E2E-037 external-tab changes refresh the visible list without a stale overwrite', async ({ page }) => {
  await start(page, [record()]);
  const other = await page.context().newPage();
  try {
    await other.goto('/');
    await expect(other.getByTestId('expense-row')).toHaveCount(1);
    const dialog = await openAdd(other);
    await fillExpense(other, 'Other tab fixture', '7.50');
    await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
    await expect(page.getByTestId('expense-row')).toHaveCount(2);
    await expect(page.getByTestId('expense-row').filter({ hasText: 'Other tab fixture' })).toBeVisible();
  } finally { await other.close(); }
});

test('E2E-038 calendar-day display remains correct in a western timezone', async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: 'America/Los_Angeles', baseURL: 'http://127.0.0.1:4321' });
  try {
    const page = await context.newPage();
    await start(page, [record('first-day', 2, '2026-11-01'), record('last-october', 5, '2026-10-31', 'Bills', 'Previous month')]);
    await expect(page.getByTestId('month-spending')).toHaveText('$2.00');
    await expect(page.getByTestId('expense-row').filter({ hasText: 'Fictional groceries' }).locator('time')).toHaveText('Nov 1, 2026');
  } finally { await context.close(); }
});

test('E2E-039 accepted large amount survives edit prefill, save and actual CSV download exactly', async ({ page }, testInfo) => {
  await start(page);
  let dialog = await openAdd(page);
  await fillExpense(page, 'Fictional integer boundary', '90071992547409.90');
  await dialog.getByRole('button', { name: 'Add expense', exact: true }).click();
  await expect(dialog).toBeHidden();
  const original = await stored(page);
  await expect(page.getByTestId('total-spending')).toHaveText('$90,071,992,547,409.90');
  await page.getByRole('button', { name: 'Edit Fictional integer boundary', exact: true }).click();
  dialog = page.getByRole('dialog', { name: 'Edit expense', exact: true });
  await expect(dialog.getByLabel('Amount (USD)', { exact: true })).toHaveValue('90071992547409.90');
  await dialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(await stored(page)).toEqual(original);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  const download = await pending;
  const csvPath = testInfo.outputPath('large-amount-actual-export.csv');
  await download.saveAs(csvPath);
  expect(parseCSV(await readFile(csvPath, 'utf8'))).toEqual([
    ['Date', 'Category', 'Description', 'Amount'],
    ['2026-11-28', 'Food', 'Fictional integer boundary', '90071992547409.90'],
  ]);
  await testInfo.attach('large-amount-actual-export', { path: csvPath, contentType: 'text/csv' });
});
