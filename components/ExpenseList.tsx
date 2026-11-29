'use client';
import { useState } from 'react';
import { Expense, Category, CATEGORIES, CATEGORY_COLORS } from '@/types/expense';
import { filterExpenses, formatCurrency, formatDate } from '@/lib/utils';
interface ExpenseListProps { expenses: Expense[]; onDelete: (id: string) => void; onEdit: (expense: Expense) => void; }
export default function ExpenseList({ expenses, onDelete, onEdit }: ExpenseListProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'All'>('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const invalidRange = Boolean(startDate && endDate && startDate > endDate);
  const filtered = invalidRange ? [] : filterExpenses(expenses, { search, category: categoryFilter, startDate, endDate });
  const hasFilters = Boolean(search || categoryFilter !== 'All' || startDate || endDate);
  const resetFilters = () => { setSearch(''); setCategoryFilter('All'); setStartDate(''); setEndDate(''); };
  return (
    <section className="surface expense-section" aria-labelledby="expenses-title">
      <div className="section-heading"><div><p className="eyebrow">Your transactions</p><h2 id="expenses-title">Expenses</h2></div><span className="record-count" role="status">{filtered.length} of {expenses.length} records</span></div>
      <div className="expense-filters" role="search" aria-label="Filter expenses">
        <div className="form-field search-field"><label htmlFor="expense-search">Search description</label><input id="expense-search" type="search" placeholder="Search your expenses" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <div className="form-field"><label htmlFor="category-filter">Category</label><select id="category-filter" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as Category | 'All')}><option value="All">All categories</option>{CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select></div>
        <div className="form-field"><label htmlFor="start-date">From date</label><input id="start-date" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} aria-invalid={invalidRange} aria-describedby={invalidRange ? 'filter-date-error' : undefined} /></div>
        <div className="form-field"><label htmlFor="end-date">To date</label><input id="end-date" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} aria-invalid={invalidRange} aria-describedby={invalidRange ? 'filter-date-error' : undefined} /></div>
      </div>
      {invalidRange && <p id="filter-date-error" className="field-error filter-feedback" role="alert">From date must be on or before To date.</p>}
      {hasFilters && <div className="filter-toolbar"><span>Filters apply to this list. Overview totals include all expenses.</span><button type="button" className="text-button" onClick={resetFilters}>Clear filters</button></div>}
      {filtered.length === 0 ? <div className="empty-state"><div className="empty-state-icon" aria-hidden="true">{expenses.length ? '⌕' : '+'}</div><h3>{invalidRange ? 'Check your date range' : expenses.length ? 'No matching expenses' : 'A clear picture starts with one expense'}</h3><p>{invalidRange ? 'Choose a valid range to see your transactions.' : expenses.length ? 'Try another description, category or date range.' : 'Add your first expense or load fictional demo data to explore the dashboard.'}</p></div> : (
        <ul className="expense-list" aria-label="Expense records">
          {filtered.map((expense) => <li key={expense.id} className="expense-row" data-testid="expense-row" data-expense-id={expense.id}><span className="category-symbol" style={{ '--category-color': CATEGORY_COLORS[expense.category] } as React.CSSProperties} aria-hidden="true"><span /></span><div className="expense-details"><h3>{expense.description}</h3><p><span>{expense.category}</span><span className="meta-divider" aria-hidden="true">·</span><time dateTime={expense.date}>{formatDate(expense.date)}</time></p></div><div className="expense-amount">{formatCurrency(expense.amount)}</div><div className="expense-actions"><button type="button" className="row-action" aria-label={'Edit ' + expense.description} onClick={() => onEdit(expense)}>Edit</button><button type="button" className="row-action row-action-danger" aria-label={'Delete ' + expense.description} onClick={() => onDelete(expense.id)}>Delete</button></div></li>)}
        </ul>
      )}
    </section>
  );
}

