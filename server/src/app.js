import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { Expense, Settings } from './models.js';

const FIELDS = ['amount', 'description', 'category', 'date', 'paymentMethod', 'notes'];
const pick = (body = {}) =>
  Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

const notFound = (res) => res.status(404).json({ message: 'Expense not found' });

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/expenses', async (req, res) => {
    res.json(await Expense.find().sort({ date: -1, createdAt: -1 }).lean());
  });

  app.post('/api/expenses', async (req, res) => {
    res.status(201).json(await Expense.create(pick(req.body)));
  });

  app.put('/api/expenses/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const expense = await Expense.findById(req.params.id);
    if (!expense) return notFound(res);
    expense.set({ ...pick(req.body), isSample: false }); // an edited sample becomes your own entry
    res.json(await expense.save());
  });

  app.delete('/api/expenses/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) return notFound(res);
    res.status(204).end();
  });

  app.delete('/api/sample-data', async (req, res) => {
    const { deletedCount } = await Expense.deleteMany({ isSample: true });
    res.json({ deletedCount });
  });

  app.get('/api/budget', async (req, res) => {
    const settings = await Settings.findById('app').lean();
    res.json({ monthlyBudget: settings?.monthlyBudget ?? 0 });
  });

  app.put('/api/budget', async (req, res) => {
    const value = req.body?.monthlyBudget;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1000000000) {
      return res.status(400).json({ message: 'Enter a budget of 0 or more' });
    }
    await Settings.updateOne({ _id: 'app' }, { monthlyBudget: value }, { upsert: true });
    res.json({ monthlyBudget: value });
  });

  app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

  // In production the built React app is served from the same server.
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (fs.existsSync(dist)) app.use(express.static(dist));

  app.use((err, req, res, next) => {
    if (err.name === 'ValidationError') {
      const first = Object.values(err.errors)[0];
      return res.status(400).json({ message: first.message });
    }
    if (err.status && err.status < 500) return res.status(err.status).json({ message: 'Invalid request' });
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server' });
  });

  return app;
}
