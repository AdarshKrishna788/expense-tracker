import { CalendarDays, IndianRupee, PiggyBank, Sparkles } from 'lucide-react';
import { BudgetAlert, BudgetBar, CategoryBreakdown, Empty, ExpenseRow, StatCard } from '../components/ui.jsx';
import { dayHeading, money, monthLabel, todayISO } from '../lib/format.js';
import { budgetStatus, byCategory, inMonth, total } from '../lib/stats.js';

export default function Dashboard({ expenses, budget, onClearSamples }) {
  const today = todayISO();
  const monthList = inMonth(expenses, today.slice(0, 7));
  const todayList = expenses.filter((e) => e.date === today);
  const spent = total(monthList);
  const remaining = Math.round((budget - spent) * 100) / 100;
  const { level } = budgetStatus(spent, budget);
  const count = (n) => `${n} ${n === 1 ? 'expense' : 'expenses'}`;

  return (
    <div className="space-y-4">
      {expenses.some((e) => e.isSample) && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-indigo-50 px-4 py-2 text-sm text-indigo-900">
          <Sparkles className="size-4" aria-hidden />
          <span>You are looking at sample data.</span>
          <button type="button" className="ml-auto rounded-lg px-2 py-1 font-semibold underline" onClick={onClearSamples}>Clear sample data</button>
        </div>
      )}
      <BudgetAlert spent={spent} budget={budget} />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="This month" value={money(spent)} hint={`${count(monthList.length)} in ${monthLabel(today.slice(0, 7))}`} icon={IndianRupee} />
        <StatCard label="Today" value={money(total(todayList))} hint={count(todayList.length)} icon={CalendarDays} tone="amber" />
        {budget ? (
          <StatCard label={remaining < 0 ? 'Over budget' : 'Budget left'} value={money(Math.abs(remaining))} hint={`Monthly budget ${money(budget)}`} icon={PiggyBank} tone={level === 'over' ? 'red' : 'emerald'} />
        ) : (
          <StatCard label="Budget left" value="—" hint={<a href="#budget" className="font-semibold text-indigo-600 underline">Set a monthly budget</a>} icon={PiggyBank} tone="emerald" />
        )}
      </div>

      {budget > 0 && <div className="card"><BudgetBar spent={spent} budget={budget} /></div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-4 font-semibold">Where your money went this month</h2>
          <CategoryBreakdown rows={byCategory(monthList)} />
        </section>
        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent expenses</h2>
            <a href="#history" className="text-sm font-semibold text-indigo-600">See all</a>
          </div>
          {expenses.length ? (
            <ul className="divide-y divide-slate-100">
              {expenses.filter((e) => e.date <= today).slice(0, 5).map((e) => <ExpenseRow key={e._id} expense={e} showDate={dayHeading(e.date)} />)}
            </ul>
          ) : (
            <Empty>No expenses yet. Tap “Add” to record your first one.</Empty>
          )}
        </section>
      </div>
    </div>
  );
}
