import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, type Expense } from '../../types/expense';
import { createDemoExpenses } from '../../fixtures/demo';
import { amountToCents, exportToCSV, filterExpenses, formatCents, formatCurrency, formatDate, formatDecimalCents, isValidDateString, localDateString, parseAmountToCents, summarizeExpenses, validateExpenseFields } from '../../lib/utils';

const expense = (id: string, amount: number, date = '2026-11-01', category: Expense['category'] = 'Food', description = 'Groceries'): Expense => ({ id, date, amount, category, description });

test('UNIT-001 positive decimal input converts to exact integer cents', () => {
  assert.equal(parseAmountToCents('0.01'), 1);
  assert.equal(parseAmountToCents('12.30'), 1230);
  assert.equal(parseAmountToCents(' 0012.3 '), 1230);
});
test('UNIT-002 invalid, zero, negative, scientific and fractional-cent inputs are rejected', () => {
  for (const input of ['', ' ', '0', '0.00', '-1', '+1', 'NaN', 'Infinity', '1e3', '1.001', '1,000', '1x']) assert.equal(parseAmountToCents(input), null, input);
});
test('UNIT-003 unsafe or numerically unrepresentable cents are rejected', () => {
  assert.equal(parseAmountToCents('90071992547409.92'), null);
  assert.equal(parseAmountToCents('90071992547409.91'), null);
  assert.equal(parseAmountToCents('999999999999999999999999'), null);
  assert.equal(parseAmountToCents('90071992547409.90'), 9007199254740990);
});
test('UNIT-004 malformed numeric record amounts are refused', () => {
  for (const input of [NaN, Infinity, -1, 0, 0.001, 0.30000000000000004]) assert.throws(() => amountToCents(input), RangeError);
});
test('UNIT-005 dates are validated as real calendar dates, including leap years', () => {
  for (const date of ['2024-02-29', '2000-02-29', '0001-01-01', '9999-12-31']) assert.equal(isValidDateString(date), true, date);
  for (const date of ['', '2026-02-29', '1900-02-29', '2026-04-31', '2026-00-01', '2026-13-01', '2026-1-01', '0000-01-01', '2026-11-00', '2026-11-01T00:00:00Z']) assert.equal(isValidDateString(date), false, date);
});
test('UNIT-006 local date and date-only display preserve day in western timezone', () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = 'America/Los_Angeles';
    assert.equal(localDateString(new Date('2026-12-01T02:00:00Z')), '2026-11-30');
    assert.equal(formatDate('2026-12-01'), 'Dec 1, 2026');
    assert.equal(formatDate('0001-01-01'), 'Jan 1, 1');
  } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
});
test('UNIT-007 invalid date display does not throw', () => assert.equal(formatDate('not a date'), 'Invalid date'));
test('UNIT-008 currency format includes USD grouping and cents', () => {
  assert.equal(formatCurrency(1234.5), '$1,234.50');
  assert.equal(formatCents(30), '$0.30');
});
test('UNIT-009 financial summaries use cents rather than floating-point addition', () => {
  const summary = summarizeExpenses([expense('a', 0.1), expense('b', 0.2)], new Date(2026, 10, 28));
  assert.equal(summary.totalCents, 30);
  assert.equal(summary.monthCents, 30);
  assert.equal(summary.categoryTotalsCents.Food, 30);
  assert.equal(summary.topCategory, 'Food');
});
test('UNIT-010 current-month classification preserves first/last calendar day', () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = 'America/Los_Angeles';
    const summary = summarizeExpenses([expense('a', 2, '2026-11-01'), expense('b', 3, '2026-11-30'), expense('c', 9, '2026-10-31')], new Date(2026, 10, 1));
    assert.equal(summary.monthCents, 500);
    assert.equal(summary.totalCents, 1400);
  } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
});
test('UNIT-011 category totals and stable top-category ties are correct', () => {
  const summary = summarizeExpenses([expense('a', 5), expense('b', 5, '2026-11-01', 'Other')]);
  assert.deepEqual(summary.categoryTotalsCents, { Food: 500, Transportation: 0, Entertainment: 0, Shopping: 0, Bills: 0, Other: 500 });
  assert.equal(summary.topCategory, 'Food');
  assert.equal(summary.topCategoryCents, 500);
});
test('UNIT-012 empty summary has no top category and total zero', () => {
  const summary = summarizeExpenses([]);
  assert.equal(summary.count, 0);
  assert.equal(summary.totalCents, 0);
  assert.equal(summary.monthCents, 0);
  assert.equal(summary.topCategory, null);
});
test('UNIT-013 aggregation refuses safe-integer overflow', () => {
  assert.throws(() => summarizeExpenses([expense('a', 90071992547409.9), expense('b', 0.02)]), RangeError);
});
test('UNIT-014 combined filters use inclusive calendar boundaries and case-insensitive trimmed search', () => {
  const input = [expense('a', 1, '2026-11-01', 'Food', 'Morning COFFEE'), expense('b', 2, '2026-11-30', 'Food', 'Coffee beans'), expense('c', 3, '2026-10-31', 'Food', 'Coffee'), expense('d', 4, '2026-11-10', 'Other', 'Coffee gift')];
  assert.deepEqual(filterExpenses(input, { search: ' coffee ', category: 'Food', startDate: '2026-11-01', endDate: '2026-11-30' }).map((e) => e.id), ['b', 'a']);
  assert.equal(input[0].id, 'a');
});
test('UNIT-015 no-result and reversed-range filters return empty lists', () => {
  assert.deepEqual(filterExpenses([expense('a', 1)], { search: 'unmatched' }), []);
  assert.deepEqual(filterExpenses([expense('a', 1)], { startDate: '2026-11-30', endDate: '2026-11-01' }), []);
});
test('UNIT-016 CSV quotes commas, double quotes, Unicode and multiline text', () => {
  const csv = exportToCSV([expense('a', 12.3, '2026-11-01', 'Food', 'Café, "bakery"\nnext line')]);
  assert.equal(csv, '"Date","Category","Description","Amount"\r\n"2026-11-01","Food","Café, ""bakery""\nnext line","12.30"');
});
test('UNIT-017 CSV neutralizes formula/control prefixes independently of quoting', () => {
  for (const description of ['=1+1', '+SUM(A1)', '-1+1', '@SUM(A1)', '  =1+1', '\t=1', '\r=1', '\n=1', '\ttext']) {
    assert.ok(exportToCSV([expense('a', 1, '2026-11-01', 'Food', description)]).includes(`"'${description}"`), JSON.stringify(description));
  }
});
test('UNIT-018 CSV preserves benign text and correct header on empty export', () => {
  assert.equal(exportToCSV([]), '"Date","Category","Description","Amount"');
  assert.ok(exportToCSV([expense('a', 1, '2026-11-01', 'Food', 'Lunch + coffee')]).includes('"Lunch + coffee"'));
});
test('UNIT-019 field validation reports missing and unsupported values', () => {
  assert.deepEqual(Object.keys(validateExpenseFields({ date: '', amount: '-2', category: 'Unknown', description: ' ' })).sort(), ['amount', 'category', 'date', 'description']);
  assert.deepEqual(validateExpenseFields({ date: '2026-11-28', amount: '0.01', category: 'Other', description: 'A' }), {});
  assert.ok(validateExpenseFields({ date: '2026-11-28', amount: '1', category: 'Other', description: 'A'.repeat(1001) }).description);
});
test('UNIT-020 demo set is deterministic, fictional, unique and spans all six categories and two months', () => {
  const reference = new Date(2026, 10, 28);
  const records = createDemoExpenses(reference);
  assert.equal(records.length, 30);
  assert.equal(new Set(records.map((e) => e.id)).size, 30);
  assert.deepEqual(createDemoExpenses(reference), records);
  assert.deepEqual([...new Set(records.map((e) => e.category))].sort(), [...CATEGORIES].sort());
  assert.deepEqual([...new Set(records.map((e) => e.date.slice(0, 7)))].sort(), ['2026-10', '2026-11']);
  assert.ok(records.every((e) => isValidDateString(e.date) && amountToCents(e.amount) > 0));
});
test('UNIT-021 January demo generation correctly rolls previous month into prior year', () => {
  const records = createDemoExpenses(new Date(2027, 0, 5));
  assert.deepEqual([...new Set(records.map((e) => e.date.slice(0, 7)))].sort(), ['2026-12', '2027-01']);
  assert.throws(() => createDemoExpenses(new Date('invalid')), RangeError);
});

test('UNIT-036 maximum safe aggregate cents format without floating-point rounding', () => {
  assert.equal(formatCents(Number.MAX_SAFE_INTEGER), '$90,071,992,547,409.91');
  assert.equal(formatDecimalCents(Number.MAX_SAFE_INTEGER), '90071992547409.91');
  const summary = summarizeExpenses([expense('large', 90071992547409.9), expense('cent', 0.01)]);
  assert.equal(summary.totalCents, Number.MAX_SAFE_INTEGER);
  assert.equal(formatCents(summary.totalCents), '$90,071,992,547,409.91');
});

test('UNIT-037 accepted large expense retains exact decimal cents in CSV and edit formatting', () => {
  const cents = parseAmountToCents('90071992547409.90');
  assert.equal(cents, 9007199254740990);
  assert.equal(formatDecimalCents(cents!), '90071992547409.90');
  assert.equal(formatCurrency(90071992547409.9), '$90,071,992,547,409.90');
  assert.equal(exportToCSV([expense('large', 90071992547409.9)]), '"Date","Category","Description","Amount"\r\n"2026-11-01","Food","Groceries","90071992547409.90"');
});
