import { useState } from 'react';
import { LockKeyhole, Wallet } from 'lucide-react';
import { api } from '../lib/api.js';

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await api[mode]({ email, password });
      onAuthenticated(result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <section className="card w-full max-w-md p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="rounded-xl bg-indigo-600 p-2.5 text-white">
            <Wallet className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Expense Tracker</h1>
            <p className="text-sm text-slate-500">Your spending, kept private.</p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1" aria-label="Account options">
          {['login', 'signup'].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => changeMode(option)}
              aria-pressed={mode === option}
              className={`rounded-lg px-3 py-2 text-sm font-semibold capitalize ${
                mode === option ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
              }`}
            >
              {option === 'login' ? 'Log in' : 'Create account'}
            </button>
          ))}
        </div>

        <h2 className="text-lg font-semibold text-slate-900">
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {mode === 'login' ? 'Log in to see your expenses.' : 'Use a unique password with at least 8 characters.'}
        </p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              className="field mt-1"
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              className="field mt-1"
              type="password"
              name="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={mode === 'signup' ? 8 : undefined}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full justify-center" disabled={submitting}>
            <LockKeyhole className="size-4" aria-hidden />
            {submitting ? 'Please wait…' : mode === 'login' ? 'Log in securely' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          Passwords are securely hashed. Your account data is private.
        </p>
      </section>
    </main>
  );
}
