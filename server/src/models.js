import mongoose from 'mongoose';
import { CATEGORIES, PAYMENT_METHODS } from './constants.js';

const isRealDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
};

const expenseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be more than 0'],
      max: [100000000, 'Amount is too large'],
      set: (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v),
    },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 120 },
    category: { type: String, required: true, enum: CATEGORIES },
    // Stored as a plain calendar date (YYYY-MM-DD) so time zones can never move an expense to another day.
    date: { type: String, required: true, validate: [isRealDate, 'Date is not valid'] },
    paymentMethod: { type: String, required: true, enum: PAYMENT_METHODS },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);
expenseSchema.index({ date: -1, createdAt: -1 });

const settingsSchema = new mongoose.Schema({
  monthlyBudget: { type: Number, default: 0, min: 0, max: 1000000000 },
  seeded: { type: Boolean, default: false },
});

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    passwordSalt: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const Expense = mongoose.model('Expense', expenseSchema);
export const Settings = mongoose.model('Settings', settingsSchema);
export const User = mongoose.model('User', userSchema);
export const Session = mongoose.model('Session', sessionSchema);
