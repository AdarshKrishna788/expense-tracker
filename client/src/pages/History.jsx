import { useState } from 'react';
import { Search } from 'lucide-react';
import { Empty, ExpenseRow } from '../components/ui.jsx';
import { CATEGORIES } from '../lib/categories.js';
import { dayHeading, money, monthLabel } from '../lib/format.js';
import { total } from '../lib/stats.js';

const NONE = { query: '', month: '', date: '', category: '' };
const PAGE = 50;

export default function History({ expenses, onEdit, onDelete }) {
  const [filters, setFilters] = useState(NONE);
  const [limit, setLimit] = useState(PAGE);
  const update = (changes) => {
    setFilters((f) => ({ ...f, ...changes }));
    setLimit(PAGE);
  };

  const months = [...new Set(expenses.map((e) => e.date.slice(0, 7)))];
  const query = filters.query.trim().toLowerCase();
  const matches = expenses.filter(
    (e) =>
      (!query || e.description.toLowerCase().includes(query)) &&
      (!filters.month || e.date.startsWith(filters.month)) &&
      (!filters.date || e.date === filters.date) &&
      (!filters.category || e.category === filters.category)
  );

  const days = new Map();
  for (const e of matches.slice(0, limit)) {
    if (!days.has(e.date)) days.set(e.date, []);
    days.get(e.date).push(e);
  }
  const filtering = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-4">
      <div className="card grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="relative col-span-2 lg:col-span-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input type="search" className="field pl-9" placeholder="Search description" aria-label="Search description" value={filters.query} onChange={(e) => update({ query: e.target.value })} />
        </label>
        <select className="field" aria-label="Filter by month" value={filters.month} onChange={(e) => update({ month: e.target.value, date: '' })}>
          <option value="">All months</option>
          {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
        </select>
        <select className="field" aria-label="Filter by category" value={filters.category} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {Object.keys(CATEGORIES).map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="col-span-2 flex items-center gap-2 text-sm text-slate-500 lg:col-span-1">
          Date
          <input type="date" className="field" value={filters.date} onChange={(e) => update({ date: e.target.value, month: '' })} />
        </label>
      </div>

      <div className="flex items-center justify-between gap-2 px-1 text-sm">
        <p className="text-slate-500">
          {matches.length} {matches.length === 1 ? 'expense' : 'expenses'} · <span className="font-semibold text-slate-900">{money(total(matches))}</span>
        </p>
        {filtering && <button type="button" className="font-semibold text-indigo-600" onClick={() => update(NONE)}>Clear filters</button>}
      </div>

      {matches.length === 0 && <div className="card"><Empty>{filtering ? 'Nothing matches these filters.' : 'No expenses yet.'}</Empty></div>}

      {[...days].map(([date, items]) => (
        <section key={date} className="card py-2 sm:py-3">
          <h2 className="flex justify-between border-b border-slate-100 py-2 text-sm font-semibold text-slate-500">
            <span>{dayHeading(date)}</span>
            {/* day total covers every match on that day, even past the page limit */}
            <span>{money(total(matches.filter((e) => e.date === date)))}</span>
          </h2>
          <ul className="divide-y divide-slate-100">
            {items.map((e) => <ExpenseRow key={e._id} expense={e} onEdit={onEdit} onDelete={onDelete} />)}
          </ul>
        </section>
      ))}

      {matches.length > limit && (
        <button type="button" className="btn-ghost w-full" onClick={() => setLimit(limit + PAGE)}>Show more</button>
      )}
    </div>
  );
}
