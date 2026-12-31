import { useState } from 'react';
import { BarChart, CategoryBreakdown } from '../components/ui.jsx';
import { money } from '../lib/format.js';
import { byCategory, periods, total } from '../lib/stats.js';

const TYPES = {
  daily: { label: 'Daily', span: 'Last 14 days', unit: 'day' },
  weekly: { label: 'Weekly', span: 'Last 8 weeks', unit: 'week' },
  monthly: { label: 'Monthly', span: 'Last 6 months', unit: 'month' },
};

export default function Reports({ expenses }) {
  const [type, setType] = useState('daily');
  const [picked, setPicked] = useState(null);
  const data = periods(expenses, type);
  const current = data.find((d) => d.key === picked) || data[data.length - 1];
  const sum = total(data.flatMap((d) => d.items));
  const { span, unit } = TYPES[type];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/60 p-1">
        {Object.entries(TYPES).map(([key, t]) => (
          <button key={key} type="button" aria-pressed={type === key} onClick={() => { setType(key); setPicked(null); }}
            className={`rounded-xl py-2 text-sm font-semibold ${type === key ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <section className="card">
        <h2 className="font-semibold">{span}</h2>
        <p className="mb-3 text-sm text-slate-500">{money(sum)} spent · average {money(Math.round(sum / data.length))} per {unit}</p>
        <BarChart data={data} selected={current.key} onSelect={setPicked} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="font-semibold">{current.title}</h2>
          <p className="mb-4 text-sm text-slate-500">{money(current.amount)} · {current.items.length} {current.items.length === 1 ? 'expense' : 'expenses'}</p>
          <CategoryBreakdown rows={byCategory(current.items)} />
        </section>
        <section className="card">
          <h2 className="mb-2 font-semibold">{TYPES[type].label} summary</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-400">
              <tr><th className="py-1 font-medium">Period</th><th className="font-medium">Top category</th><th className="text-right font-medium">Spent</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...data].reverse().map((d) => (
                <tr key={d.key} onClick={() => setPicked(d.key)} className={`cursor-pointer ${d.key === current.key ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}>
                  <td className="py-2 pl-1">{d.title}</td>
                  <td className="text-slate-500">{byCategory(d.items)[0]?.category || '—'}</td>
                  <td className="pr-1 text-right font-semibold">{money(d.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
