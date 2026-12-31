# Expense Tracker (MERN + Tailwind CSS)

Record a spend in seconds and see where your money goes. Amounts are in ₹.

**Stack:** MongoDB + Mongoose, Express 5, React 19 (Vite), Tailwind CSS 4.

## What you need
- Node.js 20.19+ (22 recommended)
- MongoDB running locally (https://www.mongodb.com/docs/manual/installation/), or a free MongoDB Atlas connection string

## Run it
```bash
npm run setup                          # installs everything
cp server/.env.example server/.env     # edit MONGODB_URI if you use Atlas
npm run dev                            # API on :5000, app on http://localhost:5173
```
On the first start, sample expenses and a ₹30,000 budget are added. Use **Clear sample data** on the Home screen to remove them (your own entries are kept). They never come back.

## Run as one app (production)
```bash
npm run build
npm start        # everything on http://localhost:5000
```

## Features
- **Home:** this month, today, budget left, category donut, recent expenses, budget alerts (at 80% and when over)
- **Add / edit:** amount, description, 9 categories, date, payment method, notes. Remembers your last payment method.
- **History:** search, filter by month, date and category, edit, delete
- **Reports:** daily (14 days), weekly (8 weeks), monthly (6 months) bar charts, with category breakdown per period
- **Budget:** set the monthly budget, progress bar and a suggested daily limit

Data is saved in MongoDB on every change, so it stays when you close and reopen the app.

## Tests
`npm test` runs the API tests. It needs MongoDB and uses its own `expense_tracker_test` database.

## Notes
- There is no login. Keep `HOST=127.0.0.1` (default) unless you are on a network you trust.
- Dates are stored as plain `YYYY-MM-DD`, so time zones can't move an expense to another day.
