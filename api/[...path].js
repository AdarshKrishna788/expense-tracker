import mongoose from 'mongoose';
import { createApp } from '../server/src/app.js';

const app = createApp();
let ready;

async function prepareDatabase() {
  if (mongoose.connection.readyState === 1) return;

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not configured');

  if (!ready) {
    ready = mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    });
  }

  await ready;
}

export default async function handler(req, res) {
  try {
    await prepareDatabase();
  } catch (error) {
    console.error('Database connection failed:', error);
    res.status(500).json({ message: 'Database is unavailable' });
    return;
  }

  return app(req, res);
}
