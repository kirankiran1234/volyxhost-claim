import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Server, ExternalLink, RefreshCw, Sliders, Trash2, ShieldCheck } from 'lucide-react';
import { api, fmtGiB, timeUntil } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ServersPage() {
  const { user, refreshMe } = useAuth();
  const [servers, setServers] = useState([]);
  const [panelUrl, setPanelUrl] = useState('https://fp.volyxhost.com');
  const [renewalCost, setRenewalCost] = useState(500);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ ram_gb: 2, cpu_pct: 100, disk_gb: 5 });

  const load = async () => {
    try {
      const data = await api('/api/servers');
      setServers(data.servers || []);
      if (data.panel_url) setPanelUrl(data.panel_url);
      if (data.renewal_cost !== undefined) setRenewalCost(data.renewal_cost);
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const renewServer = async (srv) => {
    setMsg({ type: '', text: '' });
    try {
      await api(`/api/servers/${srv.id}/renew`, { method: 'POST' });
      await Promise.all([load(), refreshMe()]);
      setMsg({ type: 'ok', text: `Renewed "${srv.name}"!` });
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
      setMsg({ type: 'ok', text: `Deleted "${srv.name}". Resources refunded to your quota.` });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const openEdit = (srv) => {
    setEditing(srv);
    setEditForm({
      ram_gb: Math.round((srv.ram_mb / 1024) * 100) / 100,
      cpu_pct: srv.cpu_pct,
      disk_gb: Math.round((srv.disk_mb / 1024) * 100) / 100,
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await api(`/api/servers/${editing.id}/resources`, {
        method: 'PATCH',
        body: {
          ram_mb: Math.round(editForm.ram_gb * 1024),
          cpu_pct: Math.round(editForm.cpu_pct),
          disk_mb: Math.round(editForm.disk_gb * 1024),
        },
      });
      setEditing(null);
      await Promise.all([load(), refreshMe()]);
      setMsg({ type: 'ok', text: 'Updated server resources on fp.volyxhost.com!' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">MY SERVERS</h1>
          <p className="text-sm text-zinc-400">Overview of your servers connected to VolyxHost Free Panel.</p>
        </div>
        <Link to="/server/new" className="vx-btn-primary text-xs py-2.5 inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Create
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
                <th className="px-5 py-3.5">Server</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Memory</th>
                <th className="px-5 py-3.5">CPU</th>
                <th className="px-5 py-3.5">IP Address</th>
                <th className="px-5 py-3.5">Renewal</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-zinc-500 text-xs">Loading servers...</td></tr>
              ) : servers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <Server className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
                    <div className="text-base font-semibold text-white">No servers found</div>
                    <div className="text-xs text-zinc-400 mt-1 mb-4">Get started by creating your first server</div>
                    <Link to="/server/new" className="vx-btn-primary text-xs py-2 inline-flex items-center gap-1.5">
                      Create your first server
                    </Link>
                  </td>
                </tr>
              ) : (
                servers.map((srv) => (
                  <tr key={srv.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{srv.name}</div>
                      <div className="text-xs text-zinc-400">{srv.egg_name} · {srv.location_name}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {srv.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-zinc-200">{fmtGiB(srv.ram_mb)} GB</td>
                    <td className="px-5 py-4 text-zinc-200">{srv.cpu_pct}%</td>
                    <td className="px-5 py-4 font-mono text-xs text-zinc-300">
                      {srv.ip_address}{srv.port ? `:${srv.port}` : ''}
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-300">
                      {srv.bypass_until ? (
                        <span className="text-indigo-300 font-medium">Bypassed ({timeUntil(srv.bypass_until)})</span>
                      ) : (
                        <span>{timeUntil(srv.expires_at)}</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {srv.ptero_identifier && (
                          <a
                            href={`${panelUrl.replace(/\/+$/, '')}/server/${srv.ptero_identifier}`}
                            target="_blank"
                            rel="noreferrer"
                            className="vx-btn-outline text-xs py-1.5 px-2.5 inline-flex items-center gap-1"
                            title="Open in fp.volyxhost.com"
                          >
                            Panel <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => renewServer(srv)}
                          className="vx-btn-outline text-xs py-1.5 px-2.5 inline-flex items-center gap-1"
                          title={`Renew (${renewalCost} Credits)`}
                        >
                          <RefreshCw className="w-3 h-3" /> Renew
                        </button>
                        {(user?.bypass_slots || 0) > 0 && !srv.bypass_until && (
                          <button
                            type="button"
                            onClick={() => applyBypass(srv)}
                            className="vx-btn-outline text-xs py-1.5 px-2.5 inline-flex items-center gap-1 text-indigo-300"
                            title="Use 1 Renewal Bypass slot"
                          >
                            <ShieldCheck className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(srv)}
                          className="vx-btn-outline text-xs py-1.5 px-2.5"
                          title="Edit Resources"
                        >
                          <Sliders className="w-3 h-3" />
                        </button>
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="vx-card w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-white mb-1">Edit Resources — {editing.name}</h2>
            <p className="text-xs text-zinc-400 mb-4">Updates limits directly on fp.volyxhost.com</p>
            <form onSubmit={saveEdit} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-300 mb-1">RAM (GB)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  className="vx-input text-sm"
                  value={editForm.ram_gb}
                  onChange={(e) => setEditForm({ ...editForm, ram_gb: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">CPU (%)</label>
                <input
                  type="number"
                  step="25"
                  min="50"
                  className="vx-input text-sm"
                  value={editForm.cpu_pct}
                  onChange={(e) => setEditForm({ ...editForm, cpu_pct: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Disk (GB)</label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  className="vx-input text-sm"
                  value={editForm.disk_gb}
                  onChange={(e) => setEditForm({ ...editForm, disk_gb: Number(e.target.value) })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="vx-btn-outline text-xs">Cancel</button>
                <button type="submit" className="vx-btn-primary text-xs">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
