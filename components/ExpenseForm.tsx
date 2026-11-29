'use client';
import { useEffect, useRef, useState } from 'react';
import { containDialogFocus } from '@/lib/dialog';
import { Expense, Category, CATEGORIES } from '@/types/expense';
import { amountToCents, formatDecimalCents, generateId, localDateString, parseAmountToCents, validateExpenseFields, MAX_DESCRIPTION_LENGTH } from '@/lib/utils';

interface ExpenseFormProps {
  initialExpense?: Expense | null;
  onAdd: (expense: Expense) => void | boolean;
  onClose: () => void;
  submitError?: string;
}
export default function ExpenseForm({ initialExpense, onAdd, onClose, submitError }: ExpenseFormProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState(initialExpense?.date ?? localDateString());
  const [amount, setAmount] = useState(initialExpense ? formatDecimalCents(amountToCents(initialExpense.amount)) : '');
  const [category, setCategory] = useState<Category>(initialExpense?.category ?? 'Food');
  const [description, setDescription] = useState(initialExpense?.description ?? '');
  const [errors, setErrors] = useState<ReturnType<typeof validateExpenseFields>>({});
  const editing = Boolean(initialExpense);
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element?.showModal();
    element?.querySelector<HTMLInputElement>('#expense-description')?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      element?.close();
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateExpenseFields({ date, amount, category, description });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const first = ['description', 'amount', 'date', 'category'].find((key) => nextErrors[key as keyof typeof nextErrors]);
      if (first) dialog.current?.querySelector<HTMLElement>('#expense-' + first)?.focus();
      return;
    }
    const cents = parseAmountToCents(amount);
    if (cents === null) return;
    const result = onAdd({ id: initialExpense?.id ?? generateId(), date, amount: cents / 100, category, description: description.trim() });
    if (result !== false) onClose();
  };
  return (
    <dialog onKeyDown={containDialogFocus} ref={dialog} className="expense-dialog" aria-labelledby="expense-dialog-title" aria-describedby="expense-dialog-description" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="dialog-heading"><div><p className="eyebrow">{editing ? 'Update your record' : 'Keep your spending in view'}</p><h2 id="expense-dialog-title">{editing ? 'Edit expense' : 'Add expense'}</h2></div><button type="button" onClick={onClose} className="icon-button" aria-label="Close expense form"><span aria-hidden="true">×</span></button></div>
      <p className="dialog-description" id="expense-dialog-description">{editing ? 'Update the expense details below.' : 'Enter a transaction in US dollars. It stays in this browser.'}</p>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-field"><label htmlFor="expense-description">Description</label><input id="expense-description" type="text" value={description} maxLength={MAX_DESCRIPTION_LENGTH} onChange={(event) => setDescription(event.target.value)} placeholder="For example, weekly groceries" required aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'description-error' : undefined} />{errors.description && <p className="field-error" id="description-error">{errors.description}</p>}</div>
        <div className="form-columns">
          <div className="form-field"><label htmlFor="expense-amount">Amount (USD)</label><div className="amount-input"><span aria-hidden="true">$</span><input id="expense-amount" type="text" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required aria-invalid={Boolean(errors.amount)} aria-describedby={errors.amount ? 'amount-hint amount-error' : 'amount-hint'} /></div><p className="field-hint" id="amount-hint">Greater than zero, up to two decimals.</p>{errors.amount && <p className="field-error" id="amount-error">{errors.amount}</p>}</div>
          <div className="form-field"><label htmlFor="expense-date">Transaction date</label><input id="expense-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} required aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? 'date-error' : undefined} />{errors.date && <p className="field-error" id="date-error">{errors.date}</p>}</div>
        </div>
        <div className="form-field"><label htmlFor="expense-category">Category</label><select id="expense-category" value={category} onChange={(event) => setCategory(event.target.value as Category)} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? 'category-error' : undefined}>{CATEGORIES.map((value) => <option key={value} value={value}>{value}</option>)}</select>{errors.category && <p className="field-error" id="category-error">{errors.category}</p>}</div>
        {Object.keys(errors).length > 0 && <p className="sr-only" role="alert">Please correct the highlighted fields before saving.</p>}
        {submitError && <p className="notice notice-error" role="alert">{submitError}</p>}
        <div className="dialog-actions"><button type="button" onClick={onClose} className="button button-secondary">Cancel</button><button type="submit" className="button button-primary">{editing ? 'Save changes' : 'Add expense'}</button></div>
      </form>
    </dialog>
  );
}

