import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Session, User } from './models.js';

const scryptAsync = promisify(scrypt);
const SESSION_DAYS = 7;
const SESSION_COOKIE = 'expense_session';
const PASSWORD_BYTES = 64;
const DUMMY_SALT = 'expense-tracker-invalid-user-salt';
const DUMMY_HASH = '0'.repeat(PASSWORD_BYTES * 2);

export const normalizeEmail = (email) => email.trim().toLowerCase();

export function validCredentials(email, password) {
  return (
    typeof email === 'string' &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    typeof password === 'string' &&
    password.length >= 8 &&
    password.length <= 128 &&
    Buffer.byteLength(password, 'utf8') <= 512
  );
}

async function hashPassword(password, salt) {
  return (await scryptAsync(password, salt, PASSWORD_BYTES)).toString('hex');
}

export async function createPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return { passwordSalt: salt, passwordHash: await hashPassword(password, salt) };
}

export async function verifyPassword(user, password) {
  const salt = user?.passwordSalt || DUMMY_SALT;
  const expected = user?.passwordHash || DUMMY_HASH;
  const actual = Buffer.from(await hashPassword(password, salt), 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  return Boolean(user) && actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export function sessionCookie(token) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  return `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${maxAge}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}

export const clearSessionCookie = () =>
  `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

function readSessionToken(req) {
  const cookie = req.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie?.slice(SESSION_COOKIE.length + 1) || '';
}

export async function createSession(user, res) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await Session.create({ userId: user._id, tokenHash: hashToken(token), expiresAt });
  res.setHeader('Set-Cookie', sessionCookie(token));
}

export async function authenticate(req, res, next) {
  const token = readSessionToken(req);
  if (!/^[\da-f]{64}$/i.test(token)) {
    return res.status(401).json({ message: 'Please log in to continue' });
  }

  const session = await Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  }).populate('userId', 'email');

  if (!session?.userId) {
    return res.status(401).json({ message: 'Please log in to continue' });
  }

  req.user = session.userId;
  req.sessionId = session._id;
  return next();
}

export async function destroySession(req, res) {
  const token = readSessionToken(req);
  if (/^[\da-f]{64}$/i.test(token)) {
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  res.setHeader('Set-Cookie', clearSessionCookie());
}

export async function findUserByEmail(email) {
  return User.findOne({ email: normalizeEmail(email) }).select('+passwordHash +passwordSalt');
}
