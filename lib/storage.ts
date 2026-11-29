import { CATEGORIES, type Expense } from '../types/expense';
import { amountToCents, isValidDateString, MAX_DESCRIPTION_LENGTH, summarizeExpenses } from './utils';

export const STORAGE_KEY = 'expense-tracker-data';
export type StorageErrorCode = 'unavailable' | 'malformed' | 'validation' | 'conflict';

export class StorageError extends Error {
  readonly code: StorageErrorCode;
  constructor(code: StorageErrorCode, message: string) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
  }
}

const invalidData = () => new StorageError('malformed', 'Saved expenses could not be read safely. Your stored data has not been changed.');

export function isExpense(value: unknown): value is Expense {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const expense = value as Record<string, unknown>;
  if (typeof expense.id !== 'string' || !expense.id.trim() || expense.id.length > 128 ||
    typeof expense.date !== 'string' || !isValidDateString(expense.date) ||
    typeof expense.amount !== 'number' ||
    typeof expense.category !== 'string' || !CATEGORIES.includes(expense.category as Expense['category']) ||
    typeof expense.description !== 'string' || !expense.description.trim() || expense.description.length > MAX_DESCRIPTION_LENGTH) return false;
  try { amountToCents(expense.amount); return true; } catch { return false; }
}

export function validateExpenses(value: unknown): Expense[] {
  if (!Array.isArray(value) || !value.every(isExpense)) throw invalidData();
  const ids = new Set(value.map((expense) => expense.id));
  if (ids.size !== value.length) throw invalidData();
  const expenses = value.map(({ id, date, amount, category, description }) => ({ id, date, amount, category, description }));
  try { summarizeExpenses(expenses); } catch { throw invalidData(); }
  return expenses;
}

function browserStorage(): Storage {
  try {
    if (typeof window === 'undefined') throw new Error();
    return window.localStorage;
  } catch {
    throw new StorageError('unavailable', 'Browser storage is unavailable. Check browser permissions and try again.');
  }
}

export function getExpenses(): Expense[] {
  if (typeof window === 'undefined') return [];
  let data: string | null;
  try { data = browserStorage().getItem(STORAGE_KEY); }
  catch { throw new StorageError('unavailable', 'Saved expenses are unavailable. Check browser storage permissions and try again.'); }
  if (data === null) return [];
  let parsed: unknown;
  try { parsed = JSON.parse(data); } catch { throw invalidData(); }
  return validateExpenses(parsed);
}

export function saveExpenses(expenses: Expense[]): void {
  let validated: Expense[];
  try { validated = validateExpenses(expenses); }
  catch { throw new StorageError('validation', 'These expenses could not be saved. Check their values and try again.'); }
  try { browserStorage().setItem(STORAGE_KEY, JSON.stringify(validated)); }
  catch { throw new StorageError('unavailable', 'Expenses were not saved. Browser storage may be full or unavailable. Your last saved data is unchanged.'); }
}

export function addExpense(expense: Expense): Expense[] {
  const expenses = getExpenses();
  if (expenses.some((existing) => existing.id === expense.id)) throw new StorageError('conflict', 'This expense already exists. Reload and try again.');
  const updated = [...expenses, expense];
  saveExpenses(updated);
  return updated;
}

export function updateExpense(id: string, updated: Partial<Expense>): Expense[] {
  const expenses = getExpenses();
  if (!expenses.some((expense) => expense.id === id)) throw new StorageError('conflict', 'This expense is no longer available. Reload the list and try again.');
  const newExpenses = expenses.map((expense) => expense.id === id ? { ...expense, ...updated, id } : expense);
  saveExpenses(newExpenses);
  return newExpenses;
}

export function deleteExpense(id: string): Expense[] {
  const expenses = getExpenses();
  if (!expenses.some((expense) => expense.id === id)) throw new StorageError('conflict', 'This expense is no longer available. Reload the list and try again.');
  const updated = expenses.filter((expense) => expense.id !== id);
  saveExpenses(updated);
  return updated;
}

/** Never replace existing or unreadable user data with demonstration records. */
export function initializeDemoExpenses(records: Expense[]): Expense[] {
  if (getExpenses().length > 0) throw new StorageError('conflict', 'Demo data can only be loaded into an empty tracker. Existing expenses were not changed.');
  saveExpenses(records);
  return records;
}
