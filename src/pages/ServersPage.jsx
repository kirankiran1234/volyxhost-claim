import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Server, ExternalLink, RefreshCw, Play, Trash2, ShieldCheck, Clock, Eye, EyeOff, Copy, Check } from 'lucide-react';
import { api, fmtGiB, timeUntil } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

function HiddenAddress({ value }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!value) return <span className="text-xs text-zinc-500">—</span>;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        title={shown ? 'Hide address' : 'Click to reveal'}
        className="vx-ip font-mono text-xs text-zinc-300"
        data-shown={shown}
      >
        <span aria-hidden={!shown}>{value}</span>
      </button>
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        className="vx-ip-btn"
        aria-label={shown ? 'Hide address' : 'Show address'}
      >
        {shown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
      <button type="button" onClick={copy} className="vx-ip-btn" aria-label="Copy address">
        {copied ? <Check className="w-3.5 h-3.5 text-[#5fbf6e]" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

export default function ServersPage() {
  const { user, refreshMe } = useAuth();
  const [servers, setServers] = useState([]);
  const [panelUrl, setPanelUrl] = useState('https://fp.volyxhost.com');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = async () => {
    try {
      const data = await api('/api/servers');
      setServers(data.servers || []);
      if (data.panel_url) setPanelUrl(data.panel_url);
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const unsuspendServer = async (srv) => {
    setMsg({ type: '', text: '' });
    try {
      await api(`/api/servers/${srv.id}/unsuspend`, { method: 'POST' });
      await Promise.all([load(), refreshMe()]);
      setMsg({ type: 'ok', text: `Resumed "${srv.name}" on fp.volyxhost.com!` });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const applyBypass = async (srv) => {
    setMsg({ type: '', text: '' });
    try {
      await api(`/api/servers/${srv.id}/bypass`, { method: 'POST' });
      await Promise.all([load(), refreshMe()]);
      setMsg({ type: 'ok', text: `Applied Renewal Bypass to "${srv.name}"!` });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const deleteServer = async (srv) => {
    if (!window.confirm(`Delete "${srv.name}" permanently from fp.volyxhost.com? All world files will be removed.`)) return;
    setMsg({ type: '', text: '' });
    try {
      await api(`/api/servers/${srv.id}`, { method: 'DELETE' });
      await Promise.all([load(), refreshMe()]);
      setMsg({ type: 'ok', text: `Deleted "${srv.name}".` });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">MY SERVERS</h1>
          <p className="text-sm text-zinc-400">Live status, hourly Coin billing, and instant access to fp.volyxhost.com.</p>
        </div>
        <Link to="/server/new" className="vx-btn-primary text-xs py-2.5 inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Create Server
        </Link>
      </div>

      {msg.text && (
        <div className={`p-3 rounded-xl text-xs border ${
          msg.type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
        }`}>
          {msg.text}
        </div>
      )}

      <div className="vx-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-zinc-400 bg-white/[0.02]">
              <tr>
                <th className="px-5 py-3.5">Server &amp; Plan</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Specs</th>
                <th className="px-5 py-3.5">Hourly Rate</th>
                <th className="px-5 py-3.5">IP Address</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-zinc-500 text-xs">Loading servers...</td></tr>
              ) : servers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <Server className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
                    <div className="text-base font-semibold text-white">No servers found</div>
                    <div className="text-xs text-zinc-400 mt-1 mb-4">Pick a plan and deploy your first server in seconds</div>
                    <Link to="/server/new" className="vx-btn-primary text-xs py-2 inline-flex items-center gap-1.5">
                      Create your first server
                    </Link>
                  </td>
                </tr>
              ) : (
                servers.map((srv) => {
                  const isSuspended = srv.status === 'suspended';
                  return (
                    <tr key={srv.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{srv.name}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
                            {srv.plan_name || 'Standard'}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5">{srv.egg_name} · {srv.location_name}</div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          isSuspended
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isSuspended ? 'bg-rose-400' : 'bg-emerald-400 animate-pulse'}`} />
                          {srv.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-zinc-200">
                        {fmtGiB(srv.ram_mb)} GB RAM · {srv.cpu_pct}% CPU · {fmtGiB(srv.disk_mb)} GB
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {srv.bypass_until ? (
                          <span className="text-indigo-300 font-medium">Bypassed ({timeUntil(srv.bypass_until)})</span>
                        ) : (
                          <span className="text-amber-300 font-semibold inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {srv.hourly_cost || 0} Coins/hr
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <HiddenAddress value={`${srv.ip_address || ''}${srv.port ? `:${srv.port}` : ''}`} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isSuspended ? (
                            <button
                              type="button"
                              onClick={() => unsuspendServer(srv)}
                              className="vx-btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                            >
                              <Play className="w-3 h-3" /> Resume ({srv.hourly_cost || 0} Coins)
                            </button>
                          ) : (
                            srv.ptero_identifier && (
                              <a
                                href={`${panelUrl.replace(/\/+$/, '')}/server/${srv.ptero_identifier}`}
                                target="_blank"
                                rel="noreferrer"
                                className="vx-btn-outline text-xs py-1.5 px-2.5 inline-flex items-center gap-1"
                              >
                                Panel <ExternalLink className="w-3 h-3" />
                              </a>
                            )
                          )}
                          {(user?.bypass_slots || 0) > 0 && !srv.bypass_until && (
                            <button
                              type="button"
                              onClick={() => applyBypass(srv)}
                              className="vx-btn-outline text-xs py-1.5 px-2.5 inline-flex items-center gap-1 text-indigo-300"
                              title="Use 1 Billing Bypass slot"
                            >
                              <ShieldCheck className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteServer(srv)}
                            className="vx-btn-outline text-xs py-1.5 px-2.5 text-rose-400 hover:border-rose-500/40"
                            title="Delete Server"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
