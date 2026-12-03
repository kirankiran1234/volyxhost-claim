import React, { useEffect, useState } from 'react';
import { RefreshCw, Save, Shield, Trash2, Plus, Send, Layers, Play } from 'lucide-react';
import { api, fmtGiB } from '../api.js';

export default function AdminPage() {
  const [tab, setTab] = useState('plans');
  const [data, setData] = useState(null);
  const [settings, setSettings] = useState({});
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [editingUser, setEditingUser] = useState(null);

  const [planForm, setPlanForm] = useState({
    name: '',
    description: '',
    badge: 'POPULAR',
    ram_gb: 4,
    cpu_cores: 2,
    disk_gb: 10,
    backup_slots: 1,
    allocation_slots: 0,
    create_cost: 200,
    hourly_cost: 5,
    sort_order: 1,
  });
  const [editingPlan, setEditingPlan] = useState(null);

  const [couponForm, setCouponForm] = useState({ code: '', credits: 250, max_uses: 100 });
  const [slForm, setSlForm] = useState({ name: '', url_template: '', reward_credits: 300, cooldown_hours: 12, max_claims: 24 });
  const [clForm, setClForm] = useState({ icon: '🚀', title: '', version: '', tag: 'FEATURE', body: '' });
  const [ticketReply, setTicketReply] = useState({});

  const load = async () => {
    const res = await api('/api/admin/dashboard');
    setData(res);
    setSettings(res.settings || {});
  };

  useEffect(() => {
    load().catch((e) => setMsg({ type: 'err', text: e.message }));
  }, []);

  const flash = (type, text) => setMsg({ type, text });

  const saveSettings = async (e) => {
    e?.preventDefault();
    setBusy(true);
    try {
      const payload = { ...settings };
      if (apiKeyInput.trim()) payload.panel_api_key = apiKeyInput.trim();
      await api('/api/admin/settings', { method: 'POST', body: payload });
      setApiKeyInput('');
      await load();
      flash('ok', 'Settings saved!');
    } catch (err) {
      flash('err', err.message);
    } finally {
      setBusy(false);
    }
  };

  const syncPanel = async () => {
    setBusy(true);
    try {
      const res = await api('/api/admin/ptero/sync', {
        method: 'POST',
        body: {
          panel_url: settings.panel_url,
          panel_api_key: apiKeyInput.trim() || undefined,
        },
      });
      setApiKeyInput('');
      await load();
      flash('ok', `Connected to fp.volyxhost.com! Synced ${res.locations} location(s), ${res.nodes} node(s), and ${res.eggs} egg(s).`);
    } catch (err) {
      flash('err', err.message);
    } finally {
      setBusy(false);
    }
  };

  const createPlan = async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/plans', {
        method: 'POST',
        body: {
          name: planForm.name,
          description: planForm.description,
          badge: planForm.badge,
          ram_mb: Math.round(Number(planForm.ram_gb) * 1024),
          cpu_pct: Math.round(Number(planForm.cpu_cores) * 100),
          disk_mb: Math.round(Number(planForm.disk_gb) * 1024),
          backup_slots: Number(planForm.backup_slots || 0),
          allocation_slots: Number(planForm.allocation_slots || 0),
          create_cost: Number(planForm.create_cost || 0),
          hourly_cost: Number(planForm.hourly_cost || 0),
          sort_order: Number(planForm.sort_order || 0),
          enabled: true,
        },
      });
      setPlanForm({ name: '', description: '', badge: '', ram_gb: 4, cpu_cores: 2, disk_gb: 10, backup_slots: 1, allocation_slots: 0, create_cost: 200, hourly_cost: 5, sort_order: 1 });
      await load();
      flash('ok', 'Plan created!');
    } catch (err) {
      flash('err', err.message);
    }
  };

  const saveEditPlan = async (e) => {
    e.preventDefault();
    await api(`/api/admin/plans/${editingPlan.id}`, {
      method: 'PATCH',
      body: {
        name: editingPlan.name,
        description: editingPlan.description,
        badge: editingPlan.badge,
        ram_mb: Math.round(Number(editingPlan.ram_gb) * 1024),
        cpu_pct: Math.round(Number(editingPlan.cpu_cores) * 100),
        disk_mb: Math.round(Number(editingPlan.disk_gb) * 1024),
        backup_slots: Number(editingPlan.backup_slots || 0),
        allocation_slots: Number(editingPlan.allocation_slots || 0),
        create_cost: Number(editingPlan.create_cost || 0),
        hourly_cost: Number(editingPlan.hourly_cost || 0),
        sort_order: Number(editingPlan.sort_order || 0),
        enabled: Boolean(editingPlan.enabled),
      },
    });
    setEditingPlan(null);
    await load();
    flash('ok', 'Plan updated!');
  };

  const updateNode = async (id, patch) => {
    await api(`/api/admin/nodes/${id}`, { method: 'PATCH', body: patch });
    await load();
  };

  const updateEgg = async (id, patch) => {
    await api(`/api/admin/eggs/${id}`, { method: 'PATCH', body: patch });
    await load();
  };

  const saveUser = async (e) => {
    e.preventDefault();
    await api(`/api/admin/users/${editingUser.id}`, { method: 'PATCH', body: editingUser });
    setEditingUser(null);
    await load();
    flash('ok', 'User updated!');
  };

  if (!data) return <div className="p-8 text-sm text-zinc-400">Loading Admin Panel...</div>;

  const filteredUsers = (data.users || []).filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return u.email.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Shield className="w-6 h-6 text-amber-400" /> ADMIN PANEL
          </h1>
          <p className="text-sm text-zinc-400">Create server plans with hourly Coin billing, manage nodes, users, and economy.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['plans', `Plans (${(data.plans || []).length})`],
            ['panel', 'Panel & Nodes'],
            ['users', `Users (${data.users.length})`],
            ['servers', `Servers (${data.servers.length})`],
            ['economy', 'Economy & Store'],
            ['content', `Tickets (${data.tickets.filter((t) => t.status === 'open').length}) & News`],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                tab === id ? 'bg-white text-black border-white' : 'bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {msg.text && (
        <div className={`p-3 rounded-xl text-xs border ${
          msg.type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
        }`}>
          {msg.text}
        </div>
      )}

      {tab === 'plans' && (
        <div className="space-y-6">
          <form onSubmit={createPlan} className="vx-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" /> Create Server Plan
              </h2>
              <button
                type="button"
                onClick={async () => {
                  const r = await api('/api/admin/billing/run', { method: 'POST' });
                  await load();
                  flash('ok', `Hourly billing pass checked ${r.checked} active servers (${r.billed} billed, ${r.suspended} suspended).`);
                }}
                className="vx-btn-outline text-xs py-1.5 inline-flex items-center gap-1.5"
              >
                <Play className="w-3 h-3 text-emerald-400" /> Run Hourly Billing Pass
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Plan Name</label>
                <input type="text" required className="vx-input text-xs py-1.5" placeholder="e.g. Standard 4GB" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Badge (optional)</label>
                <input type="text" className="vx-input text-xs py-1.5 uppercase" placeholder="POPULAR" value={planForm.badge} onChange={(e) => setPlanForm({ ...planForm, badge: e.target.value })} />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">RAM (GB)</label>
                <input type="number" step="0.5" min="0.5" required className="vx-input text-xs py-1.5" value={planForm.ram_gb} onChange={(e) => setPlanForm({ ...planForm, ram_gb: e.target.value })} />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">CPU Cores (1 = 100%)</label>
                <input type="number" step="0.5" min="0.5" required className="vx-input text-xs py-1.5" value={planForm.cpu_cores} onChange={(e) => setPlanForm({ ...planForm, cpu_cores: e.target.value })} />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Disk (GB)</label>
                <input type="number" step="1" min="1" required className="vx-input text-xs py-1.5" value={planForm.disk_gb} onChange={(e) => setPlanForm({ ...planForm, disk_gb: e.target.value })} />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Create Cost (Coins)</label>
                <input type="number" min="0" required className="vx-input text-xs py-1.5" value={planForm.create_cost} onChange={(e) => setPlanForm({ ...planForm, create_cost: e.target.value })} />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Hourly Cost (Coins / 1 hr)</label>
                <input type="number" min="0" step="0.5" required className="vx-input text-xs py-1.5" value={planForm.hourly_cost} onChange={(e) => setPlanForm({ ...planForm, hourly_cost: e.target.value })} />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Description</label>
                <input type="text" className="vx-input text-xs py-1.5" placeholder="Short summary" value={planForm.description} onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })} />
              </div>
            </div>
            <button type="submit" className="vx-btn-primary text-xs py-2 inline-flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Create Plan
            </button>
          </form>

          <div className="grid md:grid-cols-3 gap-4">
            {(data.plans || []).map((p) => (
              <div key={p.id} className={`vx-card p-5 space-y-3 ${p.enabled ? '' : 'opacity-60'}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-white text-base">{p.name}</div>
                  {p.badge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                      {p.badge}
                    </span>
                  )}
                </div>
                <div className="text-xs text-zinc-300 space-y-1">
                  <div>{fmtGiB(p.ram_mb)} GB RAM · {(p.cpu_pct / 100).toFixed(1)} Core CPU · {fmtGiB(p.disk_mb)} GB Disk</div>
                  <div className="text-amber-300 font-semibold">Create: {p.create_cost} Coins · Cut: {p.hourly_cost} Coins / hr</div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                  <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(p.enabled)}
                      onChange={async (e) => {
                        await api(`/api/admin/plans/${p.id}`, { method: 'PATCH', body: { enabled: e.target.checked } });
                        await load();
                      }}
                    />
                    Enabled
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPlan({
                        ...p,
                        ram_gb: p.ram_mb / 1024,
                        cpu_cores: p.cpu_pct / 100,
                        disk_gb: p.disk_mb / 1024,
                      })}
                      className="vx-btn-outline text-xs py-1 px-2.5"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/api/admin/plans/${p.id}`, { method: 'DELETE' });
                        await load();
                      }}
                      className="vx-btn-outline text-xs py-1 px-2 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'panel' && (
        <div className="space-y-6">
          <div className="vx-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Pterodactyl Panel Connection</h2>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                settings.panel_api_key_set
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}>
                {settings.panel_api_key_set ? 'API Key Configured' : 'API Key Missing'}
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Panel URL</label>
                <input
                  type="text"
                  className="vx-input text-xs"
                  value={settings.panel_url || ''}
                  onChange={(e) => setSettings({ ...settings, panel_url: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Application API Key {settings.panel_api_key ? `(current: ${settings.panel_api_key})` : ''}
                </label>
                <input
                  type="password"
                  className="vx-input text-xs"
                  placeholder="ptla_..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={syncPanel} disabled={busy} className="vx-btn-primary text-xs py-2 inline-flex items-center gap-1.5">
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Test &amp; Sync Nodes &amp; Eggs
              </button>
              <button type="button" onClick={saveSettings} disabled={busy} className="vx-btn-outline text-xs py-2 inline-flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Save Panel URL/Key
              </button>
            </div>
          </div>

          <div className="vx-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Synced Nodes ({data.nodes.length})</h3>
            <div className="space-y-3">
              {data.nodes.map((n) => (
                <div key={n.ptero_node_id} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 grid md:grid-cols-6 gap-3 items-center text-xs">
                  <div className="md:col-span-2">
                    <div className="font-bold text-white">{n.name} (#{n.ptero_node_id})</div>
                    <div className="text-zinc-400">{n.fqdn} · Free ports: {n.free_allocations}/{n.total_allocations}</div>
                  </div>
                  <input
                    type="text"
                    className="vx-input text-xs py-1.5"
                    defaultValue={n.display_name || ''}
                    placeholder="Display name"
                    onBlur={(e) => updateNode(n.ptero_node_id, { display_name: e.target.value })}
                  />
                  <input
                    type="text"
                    className="vx-input text-xs py-1.5"
                    defaultValue={n.country_code || 'IN'}
                    placeholder="Country (IN)"
                    onBlur={(e) => updateNode(n.ptero_node_id, { country_code: e.target.value.toUpperCase() })}
                  />
                  <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                    <input type="checkbox" checked={Boolean(n.enabled)} onChange={(e) => updateNode(n.ptero_node_id, { enabled: e.target.checked })} />
                    Enabled
                  </label>
                  <label className="flex items-center gap-2 text-amber-300 cursor-pointer">
                    <input type="checkbox" checked={Boolean(n.maintenance)} onChange={(e) => updateNode(n.ptero_node_id, { maintenance: e.target.checked })} />
                    Maintenance
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="vx-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Synced Server Images / Eggs ({data.eggs.length})</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto">
              {data.eggs.map((egg) => (
                <div key={egg.ptero_egg_id} className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{egg.name}</div>
                    <div className="text-zinc-500 text-[11px]">{egg.nest_name} · {egg.category}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(egg.enabled)}
                    onChange={(e) => updateEgg(egg.ptero_egg_id, { enabled: e.target.checked })}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <input
            type="text"
            className="vx-input text-xs max-w-sm"
            placeholder="Search users by email or username..."
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
          />
          <div className="vx-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-zinc-400 uppercase bg-white/[0.02]">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Coins</th>
                  <th className="px-4 py-3">Slots</th>
                  <th className="px-4 py-3">Servers</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{u.username} {u.suspended ? '(Suspended)' : ''}</div>
                      <div className="text-zinc-400">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 uppercase font-bold text-indigo-300">{u.role}</td>
                    <td className="px-4 py-3 font-semibold text-amber-300">{Number(u.credits).toFixed(2)}</td>
                    <td className="px-4 py-3 text-zinc-300">{u.server_slots} slots</td>
                    <td className="px-4 py-3">{u.server_count}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setEditingUser({ ...u })} className="vx-btn-outline text-xs py-1 px-3">Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'servers' && (
        <div className="vx-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-zinc-400 uppercase bg-white/[0.02]">
              <tr>
                <th className="px-4 py-3">Server</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Plan / Rate</th>
                <th className="px-4 py-3">Resources</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.servers.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-semibold text-white">{s.name} ({s.ptero_identifier || s.id})</td>
                  <td className="px-4 py-3 text-zinc-300">{s.owner_email}</td>
                  <td className="px-4 py-3 text-amber-300">{s.plan_name || 'Custom'} · {s.hourly_cost || 0} Coins/hr</td>
                  <td className="px-4 py-3">{fmtGiB(s.ram_mb)}GB · {s.cpu_pct}% · {fmtGiB(s.disk_mb)}GB</td>
                  <td className="px-4 py-3 uppercase">{s.status}</td>
                  <td className="px-4 py-3 font-mono">{s.ip_address}:{s.port}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'economy' && (
        <div className="space-y-6">
          <form onSubmit={saveSettings} className="vx-card p-5 space-y-4">
            <h2 className="text-sm font-bold text-white">Starter Balance, Rewards &amp; Store Prices</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                ['starter_credits', 'Starter Coins (New Users)'],
                ['starter_server_slots', 'Starter Server Slots'],
                ['daily_reward_credits', 'Daily Reward (Coins)'],
                ['afk_credits_per_min', 'AFK Coins / Min'],
                ['afk_daily_limit_mins', 'AFK Daily Cap (Mins)'],
                ['referral_bonus_credits', 'Referral Bonus (Coins)'],
                ['store_price_slot', 'Store: +1 Server Slot'],
                ['store_price_backup', 'Store: +1 Backup Slot'],
                ['store_price_allocation', 'Store: +1 Port Slot'],
                ['store_price_bypass', 'Store: Billing Bypass'],
                ['store_bypass_days', 'Bypass Duration (Days)'],
                ['discord_url', 'Discord Invite URL'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-zinc-400 mb-1">{label}</label>
                  <input
                    type="text"
                    className="vx-input text-xs py-1.5"
                    value={settings[key] || ''}
                    onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <button type="submit" className="vx-btn-primary text-xs py-2 inline-flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Save Economy Settings
            </button>
          </form>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="vx-card p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">Promo Coupons</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="vx-input text-xs uppercase"
                  placeholder="CODE"
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
                />
                <input
                  type="number"
                  className="vx-input text-xs w-28"
                  placeholder="Coins"
                  value={couponForm.credits}
                  onChange={(e) => setCouponForm({ ...couponForm, credits: Number(e.target.value) })}
                />
                <button
                  type="button"
                  onClick={async () => {
                    await api('/api/admin/coupons', { method: 'POST', body: couponForm });
                    setCouponForm({ code: '', credits: 250, max_uses: 100 });
                    await load();
                  }}
                  className="vx-btn-primary text-xs px-4"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {data.coupons.map((c) => (
                  <div key={c.code} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5">
                    <span><strong className="text-white">{c.code}</strong> · +{c.credits} Coins ({c.uses}/{c.max_uses} uses)</span>
                    <button type="button" onClick={async () => { await api(`/api/admin/coupons/${c.code}`, { method: 'DELETE' }); await load(); }} className="text-rose-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="vx-card p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">ShortLink Providers</h3>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" className="vx-input text-xs" placeholder="Provider Name" value={slForm.name} onChange={(e) => setSlForm({ ...slForm, name: e.target.value })} />
                <input type="number" className="vx-input text-xs" placeholder="Reward Coins" value={slForm.reward_credits} onChange={(e) => setSlForm({ ...slForm, reward_credits: Number(e.target.value) })} />
                <input type="text" className="vx-input text-xs col-span-2" placeholder="Optional URL template (use {url}) or leave empty for built-in verify" value={slForm.url_template} onChange={(e) => setSlForm({ ...slForm, url_template: e.target.value })} />
              </div>
              <button
                type="button"
                onClick={async () => {
                  await api('/api/admin/shortlinks', { method: 'POST', body: slForm });
                  setSlForm({ name: '', url_template: '', reward_credits: 300, cooldown_hours: 12, max_claims: 24 });
                  await load();
                }}
                className="vx-btn-primary text-xs py-2"
              >
                Add ShortLink Provider
              </button>
              <div className="space-y-2 text-xs">
                {data.shortlinks.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5">
                    <span><strong className="text-white">{s.name}</strong> · +{s.reward_credits} Coins</span>
                    <button type="button" onClick={async () => { await api(`/api/admin/shortlinks/${s.id}`, { method: 'DELETE' }); await load(); }} className="text-rose-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'content' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="vx-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Support Tickets</h3>
            {data.tickets.length === 0 ? (
              <div className="text-xs text-zinc-500">No support tickets.</div>
            ) : (
              data.tickets.map((t) => (
                <div key={t.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">#{t.id} {t.subject}</span>
                    <span className="uppercase text-zinc-400">{t.status}</span>
                  </div>
                  <div className="text-zinc-400">From: {t.user_email}</div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {t.messages.map((m) => (
                      <div key={m.id} className="p-2 rounded bg-black/30">
                        <strong className="text-white">{m.username}:</strong> {m.message}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      className="vx-input text-xs py-1.5"
                      placeholder="Admin reply..."
                      value={ticketReply[t.id] || ''}
                      onChange={(e) => setTicketReply({ ...ticketReply, [t.id]: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/api/admin/tickets/${t.id}/reply`, { method: 'POST', body: { message: ticketReply[t.id] || '', status: 'answered' } });
                        setTicketReply({ ...ticketReply, [t.id]: '' });
                        await load();
                      }}
                      className="vx-btn-primary text-xs px-3"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="vx-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Post Changelog Update</h3>
            <div className="space-y-2 text-xs">
              <div className="flex gap-2">
                <input type="text" className="vx-input text-xs w-16" value={clForm.icon} onChange={(e) => setClForm({ ...clForm, icon: e.target.value })} />
                <input type="text" className="vx-input text-xs" placeholder="Title" value={clForm.title} onChange={(e) => setClForm({ ...clForm, title: e.target.value })} />
                <select className="vx-input text-xs w-36" value={clForm.tag} onChange={(e) => setClForm({ ...clForm, tag: e.target.value })}>
                  <option>FEATURE</option>
                  <option>IMPROVEMENT</option>
                  <option>FIX</option>
                  <option>BREAKING</option>
                </select>
              </div>
              <textarea rows={3} className="vx-input text-xs" placeholder="Update details..." value={clForm.body} onChange={(e) => setClForm({ ...clForm, body: e.target.value })} />
              <button
                type="button"
                onClick={async () => {
                  await api('/api/admin/changelog', { method: 'POST', body: clForm });
                  setClForm({ icon: '🚀', title: '', version: '', tag: 'FEATURE', body: '' });
                  await load();
                }}
                className="vx-btn-primary text-xs py-2"
              >
                Publish Changelog
              </button>
            </div>
            <div className="space-y-2 text-xs pt-2">
              {data.changelog.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5">
                  <span className="truncate">{c.icon} <strong className="text-white">{c.title}</strong></span>
                  <button type="button" onClick={async () => { await api(`/api/admin/changelog/${c.id}`, { method: 'DELETE' }); await load(); }} className="text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={saveEditPlan} className="vx-card w-full max-w-md p-6 space-y-3 text-xs">
            <h3 className="text-base font-bold text-white">Edit Plan: {editingPlan.name}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-zinc-400 mb-1">Name</label><input type="text" className="vx-input text-xs py-1.5" value={editingPlan.name} onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })} /></div>
              <div><label className="block text-zinc-400 mb-1">Badge</label><input type="text" className="vx-input text-xs py-1.5" value={editingPlan.badge || ''} onChange={(e) => setEditingPlan({ ...editingPlan, badge: e.target.value })} /></div>
              <div><label className="block text-zinc-400 mb-1">RAM (GB)</label><input type="number" step="0.5" className="vx-input text-xs py-1.5" value={editingPlan.ram_gb} onChange={(e) => setEditingPlan({ ...editingPlan, ram_gb: e.target.value })} /></div>
              <div><label className="block text-zinc-400 mb-1">CPU Cores</label><input type="number" step="0.5" className="vx-input text-xs py-1.5" value={editingPlan.cpu_cores} onChange={(e) => setEditingPlan({ ...editingPlan, cpu_cores: e.target.value })} /></div>
              <div><label className="block text-zinc-400 mb-1">Disk (GB)</label><input type="number" step="1" className="vx-input text-xs py-1.5" value={editingPlan.disk_gb} onChange={(e) => setEditingPlan({ ...editingPlan, disk_gb: e.target.value })} /></div>
              <div><label className="block text-zinc-400 mb-1">Create Cost (Coins)</label><input type="number" className="vx-input text-xs py-1.5" value={editingPlan.create_cost} onChange={(e) => setEditingPlan({ ...editingPlan, create_cost: e.target.value })} /></div>
              <div><label className="block text-zinc-400 mb-1">Hourly Cost (Coins/hr)</label><input type="number" step="0.5" className="vx-input text-xs py-1.5" value={editingPlan.hourly_cost} onChange={(e) => setEditingPlan({ ...editingPlan, hourly_cost: e.target.value })} /></div>
              <div><label className="block text-zinc-400 mb-1">Description</label><input type="text" className="vx-input text-xs py-1.5" value={editingPlan.description || ''} onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })} /></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingPlan(null)} className="vx-btn-outline text-xs">Cancel</button>
              <button type="submit" className="vx-btn-primary text-xs">Save Plan</button>
            </div>
          </form>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={saveUser} className="vx-card w-full max-w-md p-6 space-y-3 text-xs">
            <h3 className="text-base font-bold text-white">Edit User: {editingUser.email}</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['credits', 'Coins'],
                ['server_slots', 'Server Slots'],
                ['backup_slots', 'Backup Slots'],
                ['bypass_slots', 'Bypass Slots'],
              ].map(([k, l]) => (
                <div key={k}>
                  <label className="block text-zinc-400 mb-1">{l}</label>
                  <input
                    type="number"
                    className="vx-input text-xs py-1.5"
                    value={editingUser[k]}
                    onChange={(e) => setEditingUser({ ...editingUser, [k]: Number(e.target.value) })}
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-zinc-400 mb-1">Role</label>
                <select className="vx-input text-xs py-1.5" value={editingUser.role} onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}>
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-rose-300 pt-5">
                <input type="checkbox" checked={Boolean(editingUser.suspended)} onChange={(e) => setEditingUser({ ...editingUser, suspended: e.target.checked ? 1 : 0 })} />
                Suspended
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingUser(null)} className="vx-btn-outline text-xs">Cancel</button>
              <button type="submit" className="vx-btn-primary text-xs">Save User</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
