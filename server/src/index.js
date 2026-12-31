import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/expense_tracker';
const port = Number(process.env.PORT) || 5000;
const host = process.env.HOST || '127.0.0.1';

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
} catch (error) {
  console.error(`\nCould not connect to MongoDB: ${error.message}`);
  console.error('Start MongoDB, or set MONGODB_URI in server/.env (see README).\n');
  process.exit(1);
}

createApp().listen(port, host, () => console.log(`Expense Tracker running on http://localhost:${port}`));
