import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { Expense, Settings, User } from './models.js';
import {
  authenticate,
  createPassword,
  createSession,
  destroySession,
  findUserByEmail,
  normalizeEmail,
  validCredentials,
  verifyPassword,
} from './auth.js';
import { seedIfFirstRun } from './seed.js';

const FIELDS = ['amount', 'description', 'category', 'date', 'paymentMethod', 'notes'];
const pick = (body = {}) =>
  Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

const notFound = (res) => res.status(404).json({ message: 'Expense not found' });

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '20kb' }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.post('/api/auth/signup', async (req, res) => {
    const { email, password } = req.body || {};
    if (!validCredentials(email, password)) {
      return res.status(400).json({ message: 'Enter a valid email and a password of 8 to 128 characters' });
    }

    try {
      const user = await User.create({
        email: normalizeEmail(email),
        ...(await createPassword(password)),
      });
      await seedIfFirstRun(user._id, process.env.SEED_SAMPLE_DATA !== 'false');
      await createSession(user, res);
      return res.status(201).json({ user: { id: user._id, email: user.email } });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
      throw error;
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || email.length > 254 || typeof password !== 'string' || password.length > 128) {
      return res.status(400).json({ message: 'Enter your email and password' });
    }

    const user = await findUserByEmail(email);
    if (!(await verifyPassword(user, password))) {
      return res.status(401).json({ message: 'Email or password is incorrect' });
    }
    await seedIfFirstRun(user._id, process.env.SEED_SAMPLE_DATA !== 'false');
    await createSession(user, res);
    return res.json({ user: { id: user._id, email: user.email } });
  });

  app.get('/api/auth/me', authenticate, (req, res) => {
    res.json({ user: { id: req.user._id, email: req.user.email } });
  });

  app.post('/api/auth/logout', authenticate, async (req, res) => {
    await destroySession(req, res);
    res.status(204).end();
  });

  app.use('/api', authenticate);

  app.get('/api/expenses', async (req, res) => {
    res.json(await Expense.find({ userId: req.user._id }).sort({ date: -1, createdAt: -1 }).lean());
  });

  app.post('/api/expenses', async (req, res) => {
    res.status(201).json(await Expense.create({ ...pick(req.body), userId: req.user._id }));
  });

  app.put('/api/expenses/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });
    if (!expense) return notFound(res);
    expense.set({ ...pick(req.body), isSample: false });
    res.json(await expense.save());
  });

  app.delete('/api/expenses/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const deleted = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return notFound(res);
    res.status(204).end();
  });

  app.delete('/api/sample-data', async (req, res) => {
    const { deletedCount } = await Expense.deleteMany({ userId: req.user._id, isSample: true });
    res.json({ deletedCount });
  });

  app.get('/api/budget', async (req, res) => {
    const settings = await Settings.findById(req.user._id).lean();
    res.json({ monthlyBudget: settings?.monthlyBudget ?? 0 });
  });

  app.put('/api/budget', async (req, res) => {
    const value = req.body?.monthlyBudget;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1000000000) {
      return res.status(400).json({ message: 'Enter a budget of 0 or more' });
    }
    await Settings.updateOne(
      { _id: req.user._id },
      { monthlyBudget: value },
      { upsert: true, setDefaultsOnInsert: true }
    );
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
