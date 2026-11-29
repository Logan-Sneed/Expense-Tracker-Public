import { Expense, CATEGORIES, CATEGORY_COLORS } from '@/types/expense';
import { formatCents, summarizeExpenses } from '@/lib/utils';
interface SpendingChartProps { expenses: Expense[]; }
export default function SpendingChart({ expenses }: SpendingChartProps) {
  const summary = summarizeExpenses(expenses);
  const maxValue = Math.max(...Object.values(summary.categoryTotalsCents), 1);
  return <section className="surface chart-section" aria-labelledby="category-chart-title">
    <div className="section-heading"><div><p className="eyebrow">Understand the breakdown</p><h2 id="category-chart-title">Spending by category</h2></div><span className="section-note">All expenses · USD</span></div>
    <ul className="category-chart" aria-label="Category spending totals">{CATEGORIES.map((category) => {
      const cents = summary.categoryTotalsCents[category];
      const percentage = summary.totalCents ? Math.round(cents / summary.totalCents * 100) : 0;
      return <li key={category} className="category-chart-item"><div className="category-chart-label"><span><span className="category-dot" style={{ backgroundColor: CATEGORY_COLORS[category] }} aria-hidden="true" />{category}</span><span><strong>{formatCents(cents)}</strong><span className="category-percent">{percentage}%</span></span></div><div className="category-track" aria-hidden="true"><div className="category-fill" style={{ width: (cents / maxValue * 100) + '%', backgroundColor: CATEGORY_COLORS[category] }} /></div></li>;
    })}</ul>
    {expenses.length === 0 && <p className="chart-empty-note">Your category totals will update as you add expenses.</p>}
  </section>;
}
