import React, { useEffect, useState } from 'react';
import { KeyRound, RefreshCw, ExternalLink, Copy, LifeBuoy, Send, Wrench, AlertTriangle } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export function CredentialsPage() {
  const { user, panelUrl, refreshMe } = useAuth();
  const [pteroCreds, setPteroCreds] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' });
  const [pwMsg, setPwMsg] = useState('');

  const resetPtero = async () => {
    setBusy(true);
    setMsg('');
    try {
      const res = await api('/api/auth/ptero-reset-password', { method: 'POST' });
      setPteroCreds(res);
      await refreshMe();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changeDashPw = async (e) => {
    e.preventDefault();
    setPwMsg('');
    try {
      await api('/api/auth/password', { method: 'POST', body: pwForm });
      setPwForm({ current_password: '', new_password: '' });
      setPwMsg('Dashboard password updated!');
    } catch (err) {
      setPwMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">CREDENTIALS</h1>
        <p className="text-sm text-zinc-400">Your fp.volyxhost.com Pterodactyl panel login and dashboard security.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="vx-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-indigo-400" />
              <h2 className="text-base font-bold text-white">Game Panel Credentials</h2>
            </div>
            <a href={panelUrl} target="_blank" rel="noreferrer" className="vx-btn-outline text-xs py-1.5 inline-flex items-center gap-1">
              Open Panel <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between p-3 rounded-lg bg-white/5">
              <span className="text-zinc-400">Panel URL</span>
              <span className="font-mono text-white">{panelUrl}</span>
            </div>
            <div className="flex justify-between p-3 rounded-lg bg-white/5">
              <span className="text-zinc-400">Email</span>
              <span className="font-mono text-white">{user?.email}</span>
            </div>
            <div className="flex justify-between p-3 rounded-lg bg-white/5">
              <span className="text-zinc-400">Panel Username</span>
              <span className="font-mono text-white">{pteroCreds?.username || user?.ptero_username || 'Auto-provisioned on server create / reset'}</span>
            </div>
          </div>

          {msg && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">{msg}</div>}

          {pteroCreds && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
              <div className="text-xs font-semibold text-emerald-300">New Panel Password Generated (save this now):</div>
              <div className="flex items-center justify-between gap-2 bg-black/40 px-3 py-2 rounded-lg font-mono text-sm text-white">
                <span>{pteroCreds.password}</span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(pteroCreds.password)}
                  className="text-zinc-300 hover:text-white"
                  title="Copy password"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <button type="button" onClick={resetPtero} disabled={busy} className="vx-btn-primary text-xs py-2.5 inline-flex items-center gap-2">
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            {busy ? 'Generating...' : 'Generate / Reset Panel Password'}
          </button>
        </div>

        <div className="vx-card p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Change Dashboard Password</h2>
          {pwMsg && <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-xs text-indigo-300">{pwMsg}</div>}
          <form onSubmit={changeDashPw} className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Current Password</label>
              <input
                type="password"
                required
                className="vx-input text-sm"
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                className="vx-input text-sm"
                value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
              />
            </div>
            <button type="submit" className="vx-btn-outline text-xs py-2">Update Dashboard Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function SupportPage() {
  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState({ subject: '', category: 'General', server_name: '', message: '' });
  const [replyText, setReplyText] = useState({});
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await api('/api/tickets');
    setTickets(res.tickets || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const createTicket = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api('/api/tickets', { method: 'POST', body: form });
      setForm({ subject: '', category: 'General', server_name: '', message: '' });
      await load();
      setMsg('Support ticket submitted!');
    } catch (err) {
      setMsg(err.message);
    }
  };

  const sendReply = async (id) => {
    const text = (replyText[id] || '').trim();
    if (!text) return;
    await api(`/api/tickets/${id}/reply`, { method: 'POST', body: { message: text } });
    setReplyText({ ...replyText, [id]: '' });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">SUPPORT</h1>
        <p className="text-sm text-zinc-400">Open a ticket with VolyxHost support or track replies.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="vx-card p-5 h-fit">
          <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-indigo-400" /> Open New Ticket
          </h2>
          {msg && <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">{msg}</div>}
          <form onSubmit={createTicket} className="space-y-3">
            <input
              type="text"
              required
              className="vx-input text-xs"
              placeholder="Subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
            <select
              className="vx-input text-xs"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option>General</option>
              <option>Server Issue</option>
              <option>Credits / Economy</option>
              <option>Panel Access</option>
            </select>
            <input
              type="text"
              className="vx-input text-xs"
              placeholder="Server name (optional)"
              value={form.server_name}
              onChange={(e) => setForm({ ...form, server_name: e.target.value })}
            />
            <textarea
              required
              rows={4}
              className="vx-input text-xs"
              placeholder="Describe your issue..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
            <button type="submit" className="vx-btn-primary w-full text-xs py-2">Submit Ticket</button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {tickets.length === 0 ? (
            <div className="vx-card p-8 text-center text-xs text-zinc-400">You have no support tickets yet.</div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="vx-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">#{t.id} · {t.subject}</div>
                    <div className="text-[11px] text-zinc-400">{t.category}{t.server_name ? ` · ${t.server_name}` : ''}</div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-zinc-200 uppercase">
                    {t.status}
                  </span>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {(t.messages || []).map((m) => (
                    <div key={m.id} className={`p-3 rounded-lg text-xs ${m.is_admin ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-white/5'}`}>
                      <div className="font-semibold text-white mb-1">{m.username} {m.is_admin ? '· Staff' : ''}</div>
                      <div className="text-zinc-300 whitespace-pre-wrap">{m.message}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="vx-input text-xs"
                    placeholder="Write a reply..."
                    value={replyText[t.id] || ''}
                    onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
                  />
                  <button type="button" onClick={() => sendReply(t.id)} className="vx-btn-outline text-xs px-3 inline-flex items-center gap-1">
                    <Send className="w-3.5 h-3.5" /> Reply
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function CrashHelperPage() {
  const [log, setLog] = useState('');
  const [matches, setMatches] = useState(null);
  const [busy, setBusy] = useState(false);

  const analyze = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api('/api/crash-helper/analyze', { method: 'POST', body: { log } });
      setMatches(res.matches || []);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">CRASH HELPER</h1>
        <p className="text-sm text-zinc-400">Paste your console output or crash report to diagnose common Minecraft &amp; plugin errors instantly.</p>
      </div>

      <form onSubmit={analyze} className="vx-card p-5 space-y-4">
        <textarea
          rows={8}
          className="vx-input font-mono text-xs"
          placeholder="Paste your [ERROR], Exception, or crash-report log here..."
          value={log}
          onChange={(e) => setLog(e.target.value)}
        />
        <button type="submit" disabled={busy || !log.trim()} className="vx-btn-primary text-xs py-2.5 inline-flex items-center gap-2">
          <Wrench className="w-3.5 h-3.5" /> {busy ? 'Analyzing...' : 'Analyze Log'}
        </button>
      </form>

      {matches && (
        <div className="space-y-3">
          {matches.map((m, i) => (
            <div key={i} className="vx-card p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>{m.title}</span>
              </div>
              <p className="text-xs text-zinc-400">{m.explanation}</p>
              <ul className="list-disc list-inside text-xs text-zinc-200 space-y-1 pt-1">
                {m.fixes.map((f, idx) => <li key={idx}>{f}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
