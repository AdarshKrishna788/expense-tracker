import { addDays, formatDate, toISO } from './format.js';

// Add in paise so decimals never drift (0.1 + 0.2 problems).
export const total = (list) => list.reduce((sum, e) => sum + Math.round(e.amount * 100), 0) / 100;

export const byCategory = (list) => {
  const groups = {};
  for (const e of list) (groups[e.category] ||= []).push(e);
  const all = total(list);
  return Object.entries(groups)
    .map(([category, items]) => ({ category, amount: total(items), share: all ? total(items) / all : 0 }))
    .sort((a, b) => b.amount - a.amount);
};

export const inMonth = (list, monthKey) => list.filter((e) => e.date.startsWith(monthKey));

export function budgetStatus(spent, budget) {
  if (!budget) return { level: 'none', percent: 0 };
  const percent = (spent / budget) * 100;
  const level = spent > budget ? 'over' : percent >= 100 ? 'full' : percent >= 80 ? 'near' : 'ok';
  return { level, percent };
}

/** Consecutive periods ending with the current one, oldest first. */
export function periods(list, type, now = new Date()) {
  const count = { daily: 14, weekly: 8, monthly: 6 }[type];
  return Array.from({ length: count }, (_, i) => {
    const back = count - 1 - i;
    let start, end, label, title;
    if (type === 'daily') {
      start = end = addDays(now, -back);
      label = String(start.getDate());
      title = formatDate(toISO(start), { weekday: 'long', day: 'numeric', month: 'short' });
    } else if (type === 'weekly') {
      start = addDays(now, -((now.getDay() + 6) % 7) - back * 7); // weeks start on Monday
      end = addDays(start, 6);
      label = formatDate(toISO(start), { day: 'numeric', month: 'short' });
      title = `${label} – ${formatDate(toISO(end), { day: 'numeric', month: 'short' })}`;
    } else {
      start = new Date(now.getFullYear(), now.getMonth() - back, 1);
      end = new Date(now.getFullYear(), now.getMonth() - back + 1, 0);
      label = formatDate(toISO(start), { month: 'short' });
      title = formatDate(toISO(start), { month: 'long', year: 'numeric' });
    }
    const [from, to] = [toISO(start), toISO(end)];
    const items = list.filter((e) => e.date >= from && e.date <= to);
    return { key: from, label, title, items, amount: total(items) };
  });
}
