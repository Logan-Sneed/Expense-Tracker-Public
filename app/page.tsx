'use client';

import { useCallback, useEffect, useState } from 'react';
import ExpenseForm from '@/components/ExpenseForm';
import ExpenseList from '@/components/ExpenseList';
import SpendingChart from '@/components/SpendingChart';
import SummaryCards from '@/components/SummaryCards';
import ConfirmDialog from '@/components/ConfirmDialog';
import { createDemoExpenses } from '@/fixtures/demo';
import { addExpense, deleteExpense, getExpenses, initializeDemoExpenses, StorageError, STORAGE_KEY, updateExpense } from '@/lib/storage';
import { downloadCSV, exportToCSV } from '@/lib/utils';
import type { Expense } from '@/types/expense';

function safeStorageMessage(error: unknown): string {
  return error instanceof StorageError ? error.message : 'Your changes could not be saved. Please try again.';
}

export default function Home() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [readable, setReadable] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [showDemoConfirmation, setShowDemoConfirmation] = useState(false);

  const refresh = useCallback(() => {
    try {
      setExpenses(getExpenses());
      setReadable(true);
      setError('');
    } catch (caught) {
      setReadable(false);
      setError(safeStorageMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Read browser storage after hydration; subscribe to saves in other tabs.
    const initialization = window.setTimeout(refresh, 0);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        refresh();
        setNotice('Expenses refreshed from browser storage.');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearTimeout(initialization);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  const handleSave = (expense: Expense): boolean => {
    try {
      setExpenses(editingExpense ? updateExpense(editingExpense.id, expense) : addExpense(expense));
      setSubmitError('');
      setError('');
      setNotice(editingExpense ? 'Expense updated.' : 'Expense added.');
      return true;
    } catch (caught) {
      const message = safeStorageMessage(caught);
      setSubmitError(message);
      setError(message);
      return false;
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    try {
      setExpenses(deleteExpense(deleteTarget.id));
      setError('');
      setNotice('Expense deleted.');
    } catch (caught) {
      setError(safeStorageMessage(caught));
    }
    setDeleteTarget(null);
  };

  const handleDemo = () => {
    try {
      setExpenses(initializeDemoExpenses(createDemoExpenses()));
      setError('');
      setNotice('30 fictional demo expenses loaded. Your browser now contains demonstration data.');
    } catch (caught) {
      setError(safeStorageMessage(caught));
    }
    setShowDemoConfirmation(false);
  };

  const openForm = (expense: Expense | null = null) => {
    setEditingExpense(expense);
    setSubmitError('');
    setShowForm(true);
  };
  const closeForm = () => {
    setShowForm(false);
    setEditingExpense(null);
    setSubmitError('');
  };
  const handleExport = () => {
    downloadCSV(exportToCSV(expenses), 'expense-tracker.csv');
    setNotice('CSV downloaded with all ' + expenses.length + ' expenses. Search and filters do not change the export.');
  };

  return (
    <div className="application">
      <a className="skip-link" href="#main-content">Skip to dashboard</a>
      <header className="app-header">
        <div className="app-container header-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">ET</span>
            <div><h1 className="brand-name">Expense Tracker</h1><p className="brand-caption">Everyday spending, clearly.</p></div>
          </div>
          <div className="header-actions">
            <button type="button" className="button button-secondary" onClick={handleExport} disabled={!readable || expenses.length === 0}>Export CSV</button>
            <button type="button" className="button button-primary" onClick={() => openForm()} disabled={!readable}>+ Add Expense</button>
          </div>
        </div>
      </header>

      <main id="main-content" className="app-container dashboard" tabIndex={-1}>
        <div className="intro">
          <div className="intro-copy"><p className="eyebrow">YOUR SPENDING AT A GLANCE</p><h2>A little clarity goes a long way.</h2><p>Track expenses, spot patterns, and see where your money goes.</p></div>
          <span className="status-badge"><span aria-hidden="true">●</span> Stored in this browser</span>
        </div>
        {error && <div className="notice notice-error" role="alert"><strong>Browser storage needs attention</strong><p>{error}</p><p>Your saved data has not been automatically cleared or replaced.</p><button type="button" className="button button-secondary" onClick={refresh}>Retry reading saved expenses</button></div>}
        <p className="status-message" role="status" aria-live="polite">{notice}</p>
        {loading ? <div className="loading-state" role="status">Loading your expenses…</div> : readable ? <>
          {expenses.length === 0 && <section className="onboarding-card welcome-panel" aria-labelledby="welcome-title"><div><p className="eyebrow">A FRESH START</p><h2 id="welcome-title">Your first expense starts the picture.</h2><p>Add an expense of your own, or explore with 30 fictional records. Demo data loads only into an empty tracker.</p></div><button type="button" className="button button-secondary" onClick={() => setShowDemoConfirmation(true)}>Load fictional demo</button></section>}
          <SummaryCards expenses={expenses} />
          <SpendingChart expenses={expenses} />
          <ExpenseList expenses={expenses} onDelete={(id) => setDeleteTarget(expenses.find((expense) => expense.id === id) ?? null)} onEdit={openForm} />
        </> : <section className="welcome-panel"><h2>Your expenses are protected from accidental overwrite.</h2><p>Allow browser storage or restore valid saved data, then retry. Use a separate browser profile to explore fictional data without altering existing records.</p></section>}
        <footer className="page-footer"><p>Personal expense tracking · USD · No account or bank connection</p><p>Data stays in this browser. Export a copy before clearing browser data.</p></footer>
      </main>
      {showForm && <ExpenseForm key={editingExpense?.id ?? 'new'} initialExpense={editingExpense} onAdd={handleSave} onClose={closeForm} submitError={submitError} />}
      {deleteTarget && <ConfirmDialog title="Delete this expense?" description={'“' + deleteTarget.description + '” will be permanently removed from this browser. This cannot be undone.'} confirmLabel="Delete expense" onConfirm={handleDelete} onClose={() => setDeleteTarget(null)} danger />}
      {showDemoConfirmation && <ConfirmDialog title="Explore with fictional expenses?" description="Load 30 demonstration records across this month and last month. This is fictional data. Loading is allowed only when the tracker is empty; existing saved expenses will not be replaced." confirmLabel="Load demo expenses" onConfirm={handleDemo} onClose={() => setShowDemoConfirmation(false)} />}
    </div>
  );
}
