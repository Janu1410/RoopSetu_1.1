import React, { useState } from 'react';
import { useAdmin } from '../context/AdminContext';

export default function AdminLogin() {
  const { login } = useAdmin();
  const [email, setEmail] = useState('admin@roopsetu.in');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const result = await login({ email, password });
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
    }
  }

  return (
    <main className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-surface rounded-3xl border border-hairline p-6 sm:p-8 shadow-xs space-y-5 animate-slide-up"
      >
        <div className="text-center space-y-1.5">
          <span className="brand-wordmark text-2xl">
            RoopSetu<span className="text-gold">.</span>
          </span>
          <h1 className="text-base font-bold text-charcoal">Private Admin Studio</h1>
          <p className="text-xs text-muted">
            Sign in to manage reviews, uploads, and store links.
          </p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label
              htmlFor="adminEmailInput"
              className="block text-xs font-medium text-charcoal"
            >
              Admin Email
            </label>
            <input
              id="adminEmailInput"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@roopsetu.in"
              className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="adminPasswordInput"
              className="block text-xs font-medium text-charcoal"
            >
              Password
            </label>
            <input
              id="adminPasswordInput"
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
            />
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-wine bg-blush px-3 py-2 rounded-xl">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-10 rounded-full bg-wine hover:bg-wineHover disabled:opacity-60 text-white text-xs font-semibold transition-colors"
        >
          {submitting ? 'Signing in...' : 'Sign In to Admin Studio'}
        </button>
      </form>
    </main>
  );
}
