
import {
  AlertTriangle,
  Pencil,
  Trash2,
  Wallet,
  CreditCard,
} from 'lucide-react';

import { CATEGORIES, PAYMENT_METHODS } from '../lib/categories.js';
import { money, shortMoney } from '../lib/format.js';
import { budgetStatus } from '../lib/stats.js';

// Category Icon
export function CategoryIcon({ category, size = 'size-10' }) {
  const categoryData = CATEGORIES[category] || CATEGORIES.Other || {};
  const Icon = categoryData.icon || Wallet;
  const color = categoryData.color || '#6366f1';

  return (
    <span
      className={`grid shrink-0 place-items-center rounded-xl ${size}`}
      style={{
        color,
        backgroundColor: `${color}1a`,
      }}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

// Stat Card
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'indigo',
}) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };

  const SafeIcon = Icon || Wallet;

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-500">
          {label}
        </p>

        <span className={`rounded-lg p-2 ${tones[tone] || tones.indigo}`}>
          <SafeIcon className="size-4" aria-hidden />
        </span>
      </div>

      <p
        className={`mt-1 text-2xl font-bold tracking-tight sm:text-3xl ${
          tone === 'red' ? 'text-red-600' : 'text-slate-900'
        }`}
      >
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {hint}
      </p>
    </div>
  );
}

// Budget Bar
const BAR = {
  ok: 'bg-emerald-500',
  near: 'bg-amber-500',
  full: 'bg-amber-500',
  over: 'bg-red-500',
};

export function BudgetBar({ spent, budget }) {
  const { level, percent } = budgetStatus(spent, budget);

  return (
    <div>
      <div
        className="h-3 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={Math.round(percent)}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label="Budget used"
      >
        <div
          className={`h-full rounded-full transition-all ${
            BAR[level] || BAR.ok
          }`}
          style={{
            width: `${Math.min(percent, 100)}%`,
          }}
        />
      </div>

      <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm text-slate-500">
        <span>
          {money(spent)} of {money(budget)}
        </span>

        <span className="font-semibold text-slate-700">
          {Math.floor(percent)}% used
        </span>
      </p>
    </div>
  );
}

// Budget Alert
export function BudgetAlert({ spent, budget }) {
  const { level, percent } = budgetStatus(spent, budget);

  if (level === 'ok' || level === 'none') return null;

  const message = {
    near: `You have used ${Math.floor(percent)}% of this month's budget. ${money(
      budget - spent
    )} left.`,

    full: "You have used this month's whole budget.",

    over: `You are over this month's budget by ${money(
      Math.round((spent - budget) * 100) / 100
    )}.`,
  }[level];

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-2xl border p-4 text-sm font-medium ${
        level === 'over'
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-amber-200 bg-amber-50 text-amber-800'
      }`}
    >
      <AlertTriangle
        className="mt-0.5 size-4 shrink-0"
        aria-hidden
      />

      {message}
    </div>
  );
}

// Category Breakdown
export function CategoryBreakdown({ rows }) {
  if (!rows.length) {
    return <Empty>No spending in this period.</Empty>;
  }

  const sum = rows.reduce((s, r) => s + r.amount, 0);

  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
      <div className="relative size-40 shrink-0">
        <svg
          viewBox="0 0 42 42"
          className="size-full -rotate-90"
          aria-hidden
        >
          {rows.map((r) => {
            const length = r.share * 100;

            const categoryColor =
              CATEGORIES[r.category]?.color || '#6366f1';

            const circle = (
              <circle
                key={r.category}
                cx="21"
                cy="21"
                r="15.915"
                fill="none"
                strokeWidth="6"
                stroke={categoryColor}
                strokeDasharray={`${length} ${100 - length}`}
                strokeDashoffset={-offset}
              />
            );

            offset += length;

            return circle;
          })}
        </svg>

        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="text-lg font-bold text-slate-900">
            {shortMoney(sum)}
          </span>

          <span className="text-xs text-slate-500">
            total
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 space-y-2.5">
        {rows.map((r) => (
          <li
            key={r.category}
            className="flex items-center gap-2 text-sm"
          >
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor:
                  CATEGORIES[r.category]?.color || '#6366f1',
              }}
            />

            <span className="truncate">
              {r.category}
            </span>

            <span className="ml-auto font-semibold text-slate-900">
              {money(r.amount)}
            </span>

            <span className="w-10 text-right text-xs text-slate-500">
              {Math.round(r.share * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Bar Chart
export function BarChart({ data, selected, onSelect }) {
  const max = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div>
      <p className="mb-2 text-xs text-slate-400">
        Highest: {money(Math.max(...data.map((d) => d.amount), 0))} · Tap a bar for details
      </p>

      <div className="flex h-48 items-stretch gap-1 sm:gap-2">
        {data.map((d) => (
          <button
            key={d.key}
            type="button"
            onClick={() => onSelect(d.key)}
            aria-pressed={d.key === selected}
            aria-label={`${d.title}: ${money(d.amount)}`}
            title={`${d.title}: ${money(d.amount)}`}
            className="group flex min-w-0 flex-1 flex-col items-center gap-1"
          >
            <span className="flex w-full flex-1 items-end">
              <span
                className={`block w-full rounded-t-md transition-colors ${
                  d.key === selected
                    ? 'bg-indigo-600'
                    : 'bg-indigo-200 group-hover:bg-indigo-400'
                }`}
                style={{
                  height: `${(d.amount / max) * 100}%`,
                  minHeight: d.amount ? 4 : 1,
                }}
              />
            </span>

            <span
              className={`w-full truncate text-center text-[10px] sm:text-xs ${
                d.key === selected
                  ? 'font-bold text-indigo-700'
                  : 'text-slate-500'
              }`}
            >
              {d.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Expense Row - Fixed
export function ExpenseRow({
  expense,
  onEdit,
  onDelete,
  showDate,
}) {
  const PayIcon =
    PAYMENT_METHODS[expense.paymentMethod] || CreditCard;

  return (
    <li className="flex items-center gap-3 py-3">
      <CategoryIcon category={expense.category} />

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-900">
          {expense.description}
        </p>

        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="truncate">
            {showDate ? `${showDate} · ` : ''}
            {expense.category}
          </span>

          <span aria-hidden>·</span>

          <PayIcon
            className="size-3 shrink-0"
            aria-hidden
          />

          <span className="whitespace-nowrap">
            {expense.paymentMethod}
          </span>
        </p>

        {expense.notes && (
          <p className="truncate text-xs text-slate-400">
            {expense.notes}
          </p>
        )}
      </div>

      <p className="whitespace-nowrap font-semibold text-slate-900">
        {money(expense.amount)}
      </p>

      {onEdit && (
        <div className="flex shrink-0">
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
            onClick={() => onEdit(expense)}
            aria-label={`Edit ${expense.description}`}
          >
            <Pencil className="size-4" />
          </button>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
            onClick={() => onDelete(expense)}
            aria-label={`Delete ${expense.description}`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      )}
    </li>
  );
}

// Empty State
export const Empty = ({ children }) => (
  <p className="py-8 text-center text-sm text-slate-500">
    {children}
  </p>
);
