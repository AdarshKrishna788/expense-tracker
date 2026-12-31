const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

export const money = (n) => inr.format(n);
export const shortMoney = (n) => (n >= 1000 ? `₹${compact.format(n).replace('T', 'K')}` : `₹${Math.round(n)}`);

// Dates are handled as local "YYYY-MM-DD" strings. toISOString() is avoided on
// purpose: in India it would return yesterday's date before 5:30 AM.
const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
export const todayISO = () => toISO(new Date());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const formatDate = (s, options) => fromISO(s).toLocaleDateString('en-IN', options);
export const monthLabel = (key) => formatDate(key, { month: 'long', year: 'numeric' });

export const dayHeading = (s) => {
  if (s === todayISO()) return 'Today';
  if (s === toISO(addDays(new Date(), -1))) return 'Yesterday';
  return formatDate(s, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};
