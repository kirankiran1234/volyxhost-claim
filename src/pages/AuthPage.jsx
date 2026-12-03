import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage() {
  const { refreshMe } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('ref') ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(params.get('ref') || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await api('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        await refreshMe();
        navigate(res.user?.role === 'admin' ? '/admin' : '/dashboard');
      } else {
        await api('/api/auth/register', {
          method: 'POST',
          body: { email, username, password, referral_code: referralCode },
        });
        await refreshMe();
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090a0d] flex flex-col items-center justify-center p-4">
      <Link to="/" className="mb-6">
        <img src="/volyxhost-logo.svg" alt="VolyxHost Free Panel" className="h-12 w-auto" />
      </Link>

      <div className="w-full max-w-md vx-card p-6 sm:p-8">
        <div className="flex rounded-xl bg-black/40 p-1 border border-white/10 mb-6">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
              mode === 'login' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
              mode === 'register' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="text-xl font-bold text-white mb-1">
          {mode === 'login' ? 'Welcome back' : 'Create your free account'}
        </h1>
        <p className="text-xs text-zinc-400 mb-6">
          {mode === 'login'
            ? 'Sign in to manage your servers, Credits, and panel credentials.'
            : 'Get 4 GB RAM, 200% CPU, 10 GB NVMe & 2 server slots free immediately.'}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              className="vx-input text-sm"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Username</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={24}
                className="vx-input text-sm"
                placeholder="yourname"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={6}
              className="vx-input text-sm"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Referral Code (optional)</label>
              <input
                type="text"
                className="vx-input text-sm uppercase"
                placeholder="ABCD1234"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
              />
            </div>
          )}

          <button type="submit" disabled={busy} className="vx-btn-primary w-full py-2.5 text-sm">
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Free Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
