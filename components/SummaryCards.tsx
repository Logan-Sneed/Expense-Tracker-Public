import { Expense } from '@/types/expense';
import { formatCents, summarizeExpenses } from '@/lib/utils';
interface SummaryCardsProps { expenses: Expense[]; }
export default function SummaryCards({ expenses }: SummaryCardsProps) {
  const summary = summarizeExpenses(expenses);
  return <section className="summary-grid" aria-label="Spending overview">
    <article className="summary-card summary-card-featured"><div className="summary-label"><span>Total spending</span><span className="summary-icon" aria-hidden="true">$</span></div><p className="summary-value" data-testid="total-spending">{formatCents(summary.totalCents)}</p><p className="summary-caption">Across {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'}</p></article>
    <article className="summary-card"><div className="summary-label"><span>This month</span><svg className="summary-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 11h16"/></svg></div><p className="summary-value" data-testid="month-spending">{formatCents(summary.monthCents)}</p><p className="summary-caption">Based on your local calendar month</p></article>
    <article className="summary-card"><div className="summary-label"><span>Top category</span><svg className="summary-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 20V12m8 8V4m8 16v-12"/></svg></div><p className="summary-value category-value" data-testid="top-category">{summary.topCategory ?? 'No expenses yet'}</p><p className="summary-caption">{summary.topCategory ? formatCents(summary.topCategoryCents) + ' in total spending' : 'Your leading category will appear here'}</p></article>
  </section>;
}
