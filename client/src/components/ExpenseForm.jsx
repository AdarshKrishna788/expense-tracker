import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CATEGORIES, PAYMENT_METHODS } from '../lib/categories.js';
import { todayISO } from '../lib/format.js';

const LAST_PAYMENT = 'expense-tracker:last-payment';
const lastPayment = () => {
  try {
    const value = localStorage.getItem(LAST_PAYMENT);
    return value in PAYMENT_METHODS ? value : 'UPI';
  } catch {
    return 'UPI';
  }
};

export default function ExpenseForm({ expense, onSave, onClose }) {
  const dialog = useRef(null);
  const [form, setForm] = useState(() =>
    expense
      ? { ...expense, amount: String(expense.amount) }
      : { amount: '', description: '', category: 'Food', date: todayISO(), paymentMethod: lastPayment(), notes: '' }
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!(amount >= 0.01)) return setError('Enter an amount greater than 0');
    setSaving(true);
    setError('');
    try {
      await onSave({
        amount,
        description: form.description.trim() || form.category,
        category: form.category,
        date: form.date,
        paymentMethod: form.paymentMethod,
        notes: form.notes,
      });
      try {
        localStorage.setItem(LAST_PAYMENT, form.paymentMethod);
      } catch { /* remembering the payment method is optional */ }
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  }

  const chip = (active) =>
    `flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition has-focus-visible:ring-2 has-focus-visible:ring-indigo-400 ${active ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`;

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="form-title"
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-white p-0 text-slate-800 backdrop:bg-slate-900/50 sm:m-auto sm:max-w-lg sm:rounded-3xl">
      <form onSubmit={submit} className="space-y-4 p-5" noValidate>
        <div className="flex items-center justify-between">
          <h2 id="form-title" className="text-lg font-bold">{expense ? 'Edit expense' : 'Add expense'}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close"><X className="size-5" /></button>
        </div>

        <label className="flex items-center gap-2 border-b-2 border-slate-200 pb-1 focus-within:border-indigo-600">
          <span className="text-3xl font-semibold text-slate-400">₹</span>
          <input autoFocus inputMode="decimal" placeholder="0" aria-label="Amount" value={form.amount}
            onChange={(e) => /^\d*\.?\d{0,2}$/.test(e.target.value) && set('amount')(e)}
            className="w-full min-w-0 text-4xl font-bold outline-none placeholder:text-slate-300" />
        </label>

        <input className="field" placeholder="What was it for? (optional)" aria-label="Description" maxLength={120} value={form.description} onChange={set('description')} />

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-600">Category</legend>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(CATEGORIES).map(([name, { icon: Icon }]) => (
              <label key={name} className={`${chip(form.category === name)} cursor-pointer`}>
                <input type="radio" name="category" value={name} checked={form.category === name} onChange={set('category')} className="sr-only" />
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-600">Paid by</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries(PAYMENT_METHODS).map(([name, Icon]) => (
              <label key={name} className={`${chip(form.paymentMethod === name)} cursor-pointer whitespace-nowrap`}>
                <input type="radio" name="payment" value={name} checked={form.paymentMethod === name} onChange={set('paymentMethod')} className="sr-only" />
                <Icon className="size-4 shrink-0" aria-hidden />
                {name}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-sm font-medium text-slate-600">
          Date
          <input type="date" required className="field mt-1" value={form.date} onChange={set('date')} />
        </label>
        <textarea className="field resize-none" rows={2} maxLength={500} placeholder="Notes (optional)" aria-label="Notes" value={form.notes} onChange={set('notes')} />

        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
        <button type="submit" className="btn-primary sticky bottom-3 w-full py-3" disabled={saving}>
          {saving ? 'Saving…' : expense ? 'Save changes' : 'Add expense'}
        </button>
      </form>
    </dialog>
  );
}
