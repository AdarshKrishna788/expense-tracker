// Needs a running MongoDB. Uses its own database, which is dropped before and after.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { seedIfFirstRun } from '../src/seed.js';

let server;
let base;
let session;
const call = async (path, method = 'GET', body, cookie = session) => {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(base + path, {
    method,
    headers,
    body: typeof body === 'string' ? body : body && JSON.stringify(body),
  });
  const setCookie = res.headers.get('set-cookie');
  return {
    status: res.status,
    body: res.status === 204 ? null : await res.json(),
    cookie: setCookie?.split(';')[0],
    setCookie,
  };
};
const valid = { amount: 120.5, description: 'Lunch', category: 'Food', date: '2026-02-28', paymentMethod: 'UPI' };
const credentials = { email: 'tester@example.com', password: 'a-unique-test-password' };

before(async () => {
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/expense_tracker_test');
  await mongoose.connection.dropDatabase();
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
  const signup = await call('/auth/signup', 'POST', credentials, '');
  assert.equal(signup.status, 201);
  session = signup.cookie;
});
after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('requires authentication and seeds a private account', async () => {
  assert.equal((await call('/expenses', 'GET', undefined, '')).status, 401);
  assert.ok((await call('/expenses')).body.length > 50);
  assert.equal(await seedIfFirstRun((await call('/auth/me')).body.user.id, true), false);
});

test('signup validates credentials and prevents duplicate email addresses', async () => {
  assert.equal((await call('/auth/signup', 'POST', { email: 'bad', password: 'short', }, '')).status, 400);
  assert.equal((await call('/auth/signup', 'POST', credentials, '')).status, 409);
  assert.equal((await call('/auth/login', 'POST', { ...credentials, password: 'wrong-password' }, '')).status, 401);
  const login = await call('/auth/login', 'POST', credentials, '');
  assert.equal(login.status, 200);
  assert.match(login.setCookie, /HttpOnly/);
  assert.match(login.setCookie, /SameSite=Strict/);
  assert.equal(login.body.user.email, credentials.email);
});

test('accounts cannot read or modify each other’s expenses', async () => {
  const owned = await call('/expenses', 'POST', valid);
  assert.equal(owned.status, 201);
  const signup = await call('/auth/signup', 'POST', {
    email: 'other@example.com',
    password: 'another-unique-password',
  }, '');
  assert.equal(signup.status, 201);
  const otherSession = signup.cookie;
  assert.equal((await call(`/expenses/${owned.body._id}`, 'PUT', { amount: 50 }, otherSession)).status, 404);
  assert.ok(!(await call('/expenses', 'GET', undefined, otherSession)).body.some((item) => item._id === owned.body._id));
  assert.equal((await call(`/expenses/${owned.body._id}`, 'DELETE')).status, 204);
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

test('logout invalidates the session cookie', async () => {
  assert.equal((await call('/auth/logout', 'POST', {})).status, 204);
  assert.equal((await call('/expenses', 'GET', undefined, session)).status, 401);
});
