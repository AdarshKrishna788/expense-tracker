// Needs a running MongoDB. Uses its own database, which is dropped before and after.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { seedIfFirstRun } from '../src/seed.js';

let server;
let base;
const call = async (path, method = 'GET', body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : body && JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};
const valid = { amount: 120.5, description: 'Lunch', category: 'Food', date: '2026-02-28', paymentMethod: 'UPI' };

before(async () => {
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/expense_tracker_test');
  await mongoose.connection.dropDatabase();
  await seedIfFirstRun(true);
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('sample data is added once', async () => {
  assert.ok((await call('/expenses')).body.length > 50);
  assert.equal(await seedIfFirstRun(true), false);
});

test('create, edit and delete an expense', async () => {
  const created = await call('/expenses', 'POST', valid);
  assert.equal(created.status, 201);
  const id = created.body._id;
  const edited = await call(`/expenses/${id}`, 'PUT', { amount: 99.999 });
  assert.equal(edited.body.amount, 100);
  assert.equal(edited.body.description, 'Lunch');
  assert.equal((await call(`/expenses/${id}`, 'DELETE')).status, 204);
  assert.equal((await call(`/expenses/${id}`, 'DELETE')).status, 404);
  assert.equal((await call('/expenses/nope', 'PUT', valid)).status, 404);
});

test('invalid input is rejected', async () => {
  for (const bad of [{ amount: 0 }, { amount: 'abc' }, { category: 'Cars' }, { date: '2026-02-30' }, { paymentMethod: 'Cheque' }, { description: ' ' }]) {
    assert.equal((await call('/expenses', 'POST', { ...valid, ...bad })).status, 400, JSON.stringify(bad));
  }
  assert.equal((await call('/expenses', 'POST', '{broken')).status, 400);
});

test('budget is saved and validated', async () => {
  assert.equal((await call('/budget', 'PUT', { monthlyBudget: 25000 })).status, 200);
  assert.equal((await call('/budget')).body.monthlyBudget, 25000);
  assert.equal((await call('/budget', 'PUT', { monthlyBudget: -1 })).status, 400);
});

test('removing sample data keeps your own entries', async () => {
  await call('/expenses', 'POST', valid);
  await call('/sample-data', 'DELETE');
  assert.equal((await call('/expenses')).body.length, 1);
});
