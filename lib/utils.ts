import { CATEGORIES, type Category, type Expense } from '../types/expense';

export const MAX_DESCRIPTION_LENGTH = 1000;

/** Calendar-only values never pass through UTC parsing. */
export function localDateString(date = new Date()): string {
  return `${date.getFullYear().toString().padStart(4, '0')}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

function decimalCents(value: string): bigint | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  if (whole.length > 16) return null;
  return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, '0'));
}

/** Exact cents only when the existing numeric Expense schema preserves them. */
export function parseAmountToCents(input: string): number | null {
  const cents = decimalCents(input.trim());
  if (cents === null || cents <= BigInt(0) || cents > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  const value = Number(cents);
  if (decimalCents(String(value / 100)) !== cents) return null;
  return value;
}

export function amountToCents(amount: number): number {
  const cents = Number.isFinite(amount) ? parseAmountToCents(String(amount)) : null;
  if (cents === null) throw new RangeError('Amount must be positive, precise to cents and within the supported range.');
  return cents;
}

export function formatCurrency(amount: number): string {
  return formatCents(amount === 0 ? 0 : amountToCents(amount));
}

/** Format cents without converting back through a fractional binary number. */
export function formatDecimalCents(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new RangeError('Unsupported cents value.');
  const exact = BigInt(cents);
  return `${exact / BigInt(100)}.${(exact % BigInt(100)).toString().padStart(2, '0')}`;
}

export function formatCents(cents: number): string {
  const [whole, fraction] = formatDecimalCents(cents).split('.');
  return `$${new Intl.NumberFormat('en-US').format(BigInt(whole))}.${fraction}`;
}

export function formatDate(value: string): string {
  if (!isValidDateString(value)) return 'Invalid date';
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(2000, month - 1, day, 12);
  date.setFullYear(year);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function generateId(): string {
  return crypto.randomUUID();
}

export interface ExpenseFields {
  date: string;
  amount: string;
  category: string;
  description: string;
}

export type ExpenseFieldErrors = Partial<Record<keyof ExpenseFields, string>>;

export function validateExpenseFields(fields: ExpenseFields): ExpenseFieldErrors {
  const errors: ExpenseFieldErrors = {};
  if (!isValidDateString(fields.date)) errors.date = 'Enter a valid calendar date.';
  if (parseAmountToCents(fields.amount) === null) errors.amount = 'Enter an amount greater than $0 with no more than 2 decimal places, within the supported range.';
  if (!CATEGORIES.includes(fields.category as Category)) errors.category = 'Choose an available category.';
  if (!fields.description.trim()) errors.description = 'Enter a description.';
  else if (fields.description.trim().length > MAX_DESCRIPTION_LENGTH) errors.description = `Use ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
  return errors;
}

export interface ExpenseFilters {
  search?: string;
  category?: Category | 'All';
  startDate?: string;
  endDate?: string;
}

export function filterExpenses(expenses: Expense[], filters: ExpenseFilters): Expense[] {
  const search = (filters.search || '').trim().toLocaleLowerCase('en-US');
  return expenses.filter((expense) => expense.description.toLocaleLowerCase('en-US').includes(search))
    .filter((expense) => !filters.category || filters.category === 'All' || expense.category === filters.category)
    .filter((expense) => !filters.startDate || expense.date >= filters.startDate)
    .filter((expense) => !filters.endDate || expense.date <= filters.endDate)
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export interface ExpenseSummary {
  totalCents: number;
  monthCents: number;
  categoryTotalsCents: Record<Category, number>;
  topCategory: Category | null;
  topCategoryCents: number;
  count: number;
}

function addCents(a: number, b: number): number {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) throw new RangeError('Expense total exceeds the supported range.');
  return sum;
}

export function summarizeExpenses(expenses: Expense[], now = new Date()): ExpenseSummary {
  const categoryTotalsCents = Object.fromEntries(CATEGORIES.map((category) => [category, 0])) as Record<Category, number>;
  const month = localDateString(now).slice(0, 7);
  let totalCents = 0;
  let monthCents = 0;
  for (const expense of expenses) {
    const cents = amountToCents(expense.amount);
    totalCents = addCents(totalCents, cents);
    categoryTotalsCents[expense.category] = addCents(categoryTotalsCents[expense.category], cents);
    if (expense.date.slice(0, 7) === month) monthCents = addCents(monthCents, cents);
  }
  const topCategory = expenses.length ? CATEGORIES.reduce((top, category) => categoryTotalsCents[category] > categoryTotalsCents[top] ? category : top, CATEGORIES[0]) : null;
  return { totalCents, monthCents, categoryTotalsCents, topCategory, topCategoryCents: topCategory ? categoryTotalsCents[topCategory] : 0, count: expenses.length };
}

function csvCell(value: string): string {
  // CSV quoting is not formula protection: neutralize prefixes separately.
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportToCSV(expenses: Pick<Expense, 'date' | 'category' | 'description' | 'amount'>[]): string {
  const rows = expenses.map((expense) => [expense.date, expense.category, expense.description, formatDecimalCents(amountToCents(expense.amount))]);
  return [['Date', 'Category', 'Description', 'Amount'], ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function downloadCSV(content: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
