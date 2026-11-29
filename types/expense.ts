export type Category = 'Food' | 'Transportation' | 'Entertainment' | 'Shopping' | 'Bills' | 'Other';

export interface Expense {
  id: string;
  date: string;
  amount: number;
  category: Category;
  description: string;
}

export const CATEGORIES: Category[] = ['Food', 'Transportation', 'Entertainment', 'Shopping', 'Bills', 'Other'];

export const CATEGORY_COLORS: Record<Category, string> = {
  Food: '#3b82f6',
  Transportation: '#8b5cf6',
  Entertainment: '#ec4899',
  Shopping: '#f59e0b',
  Bills: '#ef4444',
  Other: '#6b7280',
};