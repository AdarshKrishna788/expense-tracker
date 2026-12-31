import { Expense, Settings } from './models.js';

const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// [amount, description, category, payment method]
const EVERYDAY = [
  [60, 'Chai and samosa', 'Food', 'Cash'],
  [220, 'Lunch thali', 'Food', 'UPI'],
  [145, 'Auto to office', 'Travel', 'UPI'],
  [430, 'Vegetables and fruits', 'Groceries', 'UPI'],
  [389, 'Dinner order', 'Food', 'Card'],
  [80, 'Metro recharge', 'Travel', 'UPI'],
  [185, 'Coffee with a friend', 'Food', 'UPI'],
  [315, 'Milk, bread and eggs', 'Groceries', 'Cash'],
  [260, 'Cab ride home', 'Travel', 'Card'],
];

// [day of month, amount, description, category, payment method]
const MONTHLY = [
  [1, 12000, 'House rent share', 'Bills', 'Bank Transfer'],
  [3, 1450, 'Electricity bill', 'Bills', 'UPI'],
  [5, 799, 'Broadband recharge', 'Bills', 'Card'],
  [7, 2150, 'Monthly ration', 'Groceries', 'Card'],
  [9, 649, 'Streaming subscription', 'Entertainment', 'Card'],
  [11, 560, 'Pharmacy', 'Health', 'UPI'],
  [13, 1899, 'New shoes', 'Shopping', 'Card'],
  [15, 720, 'Movie night', 'Entertainment', 'UPI'],
  [18, 999, 'Online course', 'Education', 'Card'],
  [22, 1250, 'T-shirts', 'Shopping', 'UPI'],
];

export function buildSampleExpenses(today = new Date()) {
  const rows = [];
  const add = (date, [amount, description, category, paymentMethod]) =>
    rows.push({ amount, description, category, paymentMethod, date: toISO(date), isSample: true });

  // Regular bills for the last 6 months, never in the future.
  for (let back = 5; back >= 0; back--) {
    for (const [day, ...item] of MONTHLY) {
      const date = new Date(today.getFullYear(), today.getMonth() - back, day);
      if (date <= today) add(date, item);
    }
  }
  // Small daily spends for the last 45 days.
  for (let back = 44; back >= 0; back--) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    add(date, EVERYDAY[back % EVERYDAY.length]);
    if (back % 3 === 0) add(date, EVERYDAY[(back + 4) % EVERYDAY.length]);
  }
  return rows;
}

// Runs once, on the very first start. Deleted data never comes back.
export async function seedIfFirstRun(userId, enabled = true) {
  if (await Settings.exists({ _id: userId })) return false;
  const addSamples = enabled && (await Expense.countDocuments({ userId })) === 0;
  if (addSamples) {
    await Expense.insertMany(buildSampleExpenses().map((expense) => ({ ...expense, userId })));
  }
  await Settings.create({ _id: userId, seeded: addSamples, monthlyBudget: addSamples ? 30000 : 0 });
  return addSamples;
}
