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
On the first account registration, sample expenses and a ₹30,000 budget are added for that account. Use **Clear sample data** on the Home screen to remove them (your own entries are kept). They never come back.

## Run as one app (production)
```bash
npm run build
npm start        # everything on http://localhost:5000
```

## Features
- **Accounts:** email signup, login and logout with private, account-scoped expenses and budgets
- **Home:** this month, today, budget left, category donut, recent expenses, budget alerts (at 80% and when over)
- **Add / edit:** amount, description, 9 categories, date, payment method, notes. Remembers your last payment method.
- **History:** search, filter by month, date and category, edit, delete
- **Reports:** daily (14 days), weekly (8 weeks), monthly (6 months) bar charts, with category breakdown per period
- **Budget:** set the monthly budget, progress bar and a suggested daily limit

Data is saved in MongoDB on every change, so it stays when you close and reopen the app.
Passwords are stored as scrypt hashes, and login sessions use HttpOnly cookies. Existing anonymous expenses created before enabling accounts are not automatically assigned to any account.

## Tests
`npm test` runs the API tests. It needs MongoDB and uses its own `expense_tracker_test` database.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import it in Vercel, keep the root directory at the repository root, and use **Services** to deploy the detected `client` and `server` apps together.
3. In **Project Settings > Environment Variables**, set `MONGODB_URI` to a MongoDB Atlas connection string.
4. Optionally set `SEED_SAMPLE_DATA=true` to seed sample data on first account registration.
5. Deploy. Vercel routes `/api/*` to Express and other paths to the Vite frontend as configured in `vercel.json`.

In MongoDB Atlas, allow network access from `0.0.0.0/0` or add Vercel's current outbound IP ranges. Database credentials must be environment variables and must never be committed.

## Notes
- Password recovery and email verification are not included. Use a unique password for this app.
- Keep `HOST=127.0.0.1` (default) unless you are on a network you trust.
- Dates are stored as plain `YYYY-MM-DD`, so time zones can't move an expense to another day.
