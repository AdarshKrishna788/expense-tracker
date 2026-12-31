import { useCallback, useEffect, useState } from 'react';
import { BarChart3, History as HistoryIcon, LayoutDashboard, LogOut, Plus, Target, Wallet } from 'lucide-react';
import AuthPage from './components/AuthPage.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import { api } from './lib/api.js';
import { money, todayISO } from './lib/format.js';
import { budgetStatus, inMonth, total } from './lib/stats.js';
import Budget from './pages/Budget.jsx';
import Dashboard from './pages/Dashboard.jsx';
import History from './pages/History.jsx';
import Reports from './pages/Reports.jsx';

const TABS = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'history', label: 'History', icon: HistoryIcon },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'budget', label: 'Budget', icon: Target },
];

const readTab = () => TABS.find((t) => `#${t.id}` === window.location.hash)?.id || 'dashboard';
const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tab, setTab] = useState(readTab);
  const [expenses, setExpenses] = useState([]);
  const [budget, setBudget] = useState(0);
  const [status, setStatus] = useState('loading');
  const [editing, setEditing] = useState(null); // null = closed, 'new' or an expense
  const [toast, setToast] = useState('');
  const [, setDay] = useState(todayISO);

  const load = useCallback(async () => {
    try {
      const [list, settings] = await Promise.all([api.list(), api.getBudget()]);
      setExpenses(list);
      setBudget(settings.monthlyBudget);
      setStatus('ready');
    } catch (e) {
      if (e.status === 401) {
        setUser(null);
        setExpenses([]);
        setBudget(0);
        setStatus('loading');
        return;
      }
      setStatus((s) => (s === 'ready' ? s : e.message));
    }
  }, []);

  useEffect(() => {
    api.me().then(({ user: currentUser }) => {
      setUser(currentUser);
      load();
    }).catch((error) => {
      if (error.status !== 401) setStatus(error.message);
    }).finally(() => setAuthLoading(false));
    const onHash = () => { setTab(readTab()); window.scrollTo(0, 0); };
    // Coming back to the app: pick up a new day and changes made on another device.
    const onVisible = () => { if (!document.hidden) { setDay(todayISO()); load(); } };
    window.addEventListener('hashchange', onHash);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function logout() {
    try {
      await api.logout();
      setUser(null);
      setExpenses([]);
      setBudget(0);
      setStatus('loading');
    } catch (error) {
      setToast(error.message);
    }
  }

  if (authLoading) {
    return <p className="grid min-h-screen place-items-center text-slate-500">Loading…</p>;
  }

  if (!user) {
    return <AuthPage onAuthenticated={(authenticatedUser) => {
      setUser(authenticatedUser);
      setStatus('loading');
      load();
    }} />;
  }

  async function saveExpense(data) {
    const isNew = editing === 'new';
    const saved = isNew ? await api.create(data) : await api.update(editing._id, data);
    const next = [saved, ...expenses.filter((e) => e._id !== saved._id)].sort(newestFirst);
    setExpenses(next);
    setEditing(null);

    const month = todayISO().slice(0, 7);
    const before = budgetStatus(total(inMonth(expenses, month)), budget).level;
    const after = budgetStatus(total(inMonth(next, month)), budget).level;
    let message = `${isNew ? 'Added' : 'Updated'} ${money(saved.amount)}`;
    if (before !== after && after === 'over') message += ' · You are now over budget';
    else if (before !== after && (after === 'near' || after === 'full')) message += ' · You are close to your budget';
    setToast(message);
  }

  async function deleteExpense(expense) {
    if (!window.confirm(`Delete "${expense.description}" (${money(expense.amount)})?`)) return;
    try {
      await api.remove(expense._id);
      setExpenses((list) => list.filter((e) => e._id !== expense._id));
      setToast('Expense deleted');
    } catch (e) {
      setToast(e.message);
    }
  }

  async function clearSamples() {
    if (!window.confirm('Remove all sample expenses? Your own entries and your budget stay.')) return;
    try {
      await api.clearSamples();
      setExpenses((list) => list.filter((e) => !e.isSample));
      setToast('Sample data cleared. You can change the budget in the Budget tab.');
    } catch (e) {
      setToast(e.message);
    }
  }

  async function saveBudget(value) {
    const saved = await api.setBudget(value);
    setBudget(saved.monthlyBudget);
  }

  const link = ({ id, label, icon: Icon }, className) => (
    <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined} className={`${className} ${tab === id ? 'text-indigo-600 md:bg-indigo-50' : 'text-slate-500 hover:text-slate-800'}`}>
      <Icon className="size-5 md:size-4" aria-hidden />
      {label}
    </a>
  );
  const mobileLink = 'flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium';

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
          <span className="rounded-xl bg-indigo-600 p-2 text-white"><Wallet className="size-5" aria-hidden /></span>
          <h1 className="text-lg font-bold">Expense Tracker</h1>
          <span className="hidden max-w-48 truncate text-sm text-slate-500 sm:block">{user.email}</span>
          <nav className="ml-auto hidden gap-1 md:flex">
            {TABS.map((t) => link(t, 'flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold'))}
          </nav>
          <button type="button" className="btn-primary hidden md:inline-flex" onClick={() => setEditing('new')} disabled={status !== 'ready'}>
            <Plus className="size-4" aria-hidden /> Add expense
          </button>
          <button type="button" className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:ml-0" onClick={logout} aria-label="Log out">
            <LogOut className="size-5" aria-hidden />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-4">
        {status === 'loading' && <p className="py-16 text-center text-slate-500">Loading…</p>}
        {status !== 'loading' && status !== 'ready' && (
          <div className="card mx-auto max-w-md text-center">
            <p role="alert" className="mb-3 text-red-600">{status}</p>
            <button type="button" className="btn-primary" onClick={() => { setStatus('loading'); load(); }}>Try again</button>
          </div>
        )}
        {status === 'ready' && (
          <>
            {tab === 'dashboard' && <Dashboard expenses={expenses} budget={budget} onClearSamples={clearSamples} />}
            {tab === 'history' && <History expenses={expenses} onEdit={setEditing} onDelete={deleteExpense} />}
            {tab === 'reports' && <Reports expenses={expenses} />}
            {tab === 'budget' && <Budget expenses={expenses} budget={budget} onSave={saveBudget} />}
          </>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {TABS.slice(0, 2).map((t) => link(t, mobileLink))}
        <button type="button" onClick={() => setEditing('new')} disabled={status !== 'ready'} aria-label="Add expense"
          className="mx-auto -mt-5 grid size-14 place-items-center rounded-full bg-indigo-600 text-white shadow-lg ring-4 ring-slate-50">
          <Plus className="size-7" />
        </button>
        {TABS.slice(2).map((t) => link(t, mobileLink))}
      </nav>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center px-4 md:bottom-6">
        {toast && <p className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">{toast}</p>}
      </div>

      {editing && <ExpenseForm expense={editing === 'new' ? null : editing} onSave={saveExpense} onClose={() => setEditing(null)} />}
    </div>
  );
}
