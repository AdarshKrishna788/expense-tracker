import { useState } from 'react';
import { BudgetAlert, BudgetBar, Empty } from '../components/ui.jsx';
import { money, monthLabel, todayISO } from '../lib/format.js';
import { inMonth, periods, total } from '../lib/stats.js';

export default function Budget({ expenses, budget, onSave }) {
  const [value, setValue] = useState(budget ? String(budget) : '');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const monthKey = todayISO().slice(0, 7);
  const spent = total(inMonth(expenses, monthKey));
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const remaining = budget - spent;

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave(Number(value) || 0);
      setMessage('Budget saved');
    } catch (e) {
      setMessage(e.message);
    }
    setSaving(false);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <form onSubmit={submit} className="card">
        <label htmlFor="budget" className="font-semibold">Monthly budget</label>
        <p className="mb-3 text-sm text-slate-500">You will be alerted at 80% and when you go over.</p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400">₹</span>
            <input id="budget" className="field pl-7" inputMode="numeric" placeholder="30000" value={value}
              onChange={(e) => { if (/^\d{0,9}$/.test(e.target.value)) { setValue(e.target.value); setMessage(''); } }} />
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>Save</button>
        </div>
        <p role="status" className="mt-2 text-sm text-slate-600">{message}</p>
      </form>

      <BudgetAlert spent={spent} budget={budget} />

      <section className="card">
        <h2 className="mb-3 font-semibold">{monthLabel(monthKey)}</h2>
        {budget ? (
          <>
            <BudgetBar spent={spent} budget={budget} />
            {remaining > 0 && (
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                Spend up to <strong>{money(Math.floor(remaining / daysLeft))}</strong> a day for the remaining {daysLeft} {daysLeft === 1 ? 'day' : 'days'} to stay within budget.
              </p>
            )}
          </>
        ) : (
          <Empty>Set a budget above to track your progress.</Empty>
        )}
      </section>

      {budget > 0 && (
        <section className="card">
          <h2 className="font-semibold">Previous months</h2>
          <p className="mb-2 text-xs text-slate-500">Compared with your current budget</p>
          <ul className="divide-y divide-slate-100 text-sm">
            {periods(expenses, 'monthly').slice(0, -1).reverse().filter((m) => m.items.length).map((m) => (
              <li key={m.key} className="flex justify-between gap-2 py-2">
                <span>{m.title}</span>
                <span className="ml-auto font-semibold">{money(m.amount)}</span>
                <span className={`w-20 text-right ${m.amount > budget ? 'text-red-600' : 'text-emerald-600'}`}>{m.amount > budget ? 'Over' : 'Within'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
