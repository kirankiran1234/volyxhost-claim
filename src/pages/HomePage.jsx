import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Gift, ArrowRight, Coins, Server, Clock, Flame, MessageCircle, ExternalLink, Activity, Users, Cpu, Network
} from 'lucide-react';
import { api, fmtGiB } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function HomePage() {
  const { user, refreshMe } = useAuth();
  const [overview, setOverview] = useState(null);
  const [servers, setServers] = useState([]);
  const [dailyMsg, setDailyMsg] = useState('');
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    api('/api/public/overview').then(setOverview).catch(() => {});
    api('/api/servers').then((d) => setServers(d.servers || [])).catch(() => {});
  }, []);

  const claimDaily = async () => {
    setClaiming(true);
    setDailyMsg('');
    try {
      const res = await api('/api/economy/daily', { method: 'POST' });
      await refreshMe();
      setDailyMsg(`Claimed +${res.reward} Coins!`);
    } catch (err) {
      setDailyMsg(err.message);
    } finally {
      setClaiming(false);
    }
  };

  const u = user || {};
  const usage = u.usage || { slots: 0 };
  const dailyReward = overview?.defaults?.daily_reward || 150;
  const discordUrl = overview?.site?.discord_url || 'https://discord.gg/volyxhost';
  const stats = overview?.stats || { total_users: 0, active_servers: 0, nodes_count: 0, locations_count: 0 };
  const changelog = overview?.changelog || [];
  const plans = overview?.plans || [];

  const hourlyBurn = servers
    .filter((s) => s.status === 'active')
    .reduce((acc, s) => acc + Number(s.hourly_cost || 0), 0);
  const estRuntimeHrs = hourlyBurn > 0 ? Math.floor(Number(u.credits || 0) / hourlyBurn) : null;

  const tagColor = (tag) => {
    const t = String(tag || '').toUpperCase();
    if (t === 'FIX') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    if (t === 'BREAKING') return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    if (t === 'IMPROVEMENT') return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">HOME</h1>
          <p className="text-sm text-zinc-400">Your Coin balance, server plans, hourly burn, and platform status.</p>
        </div>
        <div className="text-xs text-zinc-500">
          <Link to="/dashboard" className="hover:text-zinc-300">Home</Link> / <span className="text-zinc-300">Dashboard</span>
        </div>
      </div>

      {/* Daily Reward + Welcome Grid */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="vx-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Your daily reward is available.</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Claim daily Coins here or earn continuously via AFK Page, ShortLinks &amp; Referrals.
              </p>
              <div className="text-xs text-zinc-300 mt-2">
                Reward: <span className="font-semibold text-amber-300">{dailyReward} Coins</span>
              </div>
              {dailyMsg && <div className="text-xs text-indigo-300 mt-2">{dailyMsg}</div>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={claimDaily} disabled={claiming} className="vx-btn-primary text-xs py-2">
              {claiming ? 'Claiming...' : `Claim ${dailyReward} Coins`}
            </button>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="vx-btn-outline text-xs py-2 inline-flex items-center gap-1.5">
              Join Discord <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="vx-card p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">Welcome to VolyxHost, {u.username}</h2>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Pick a server plan, pay the creation Coins once, and keep your server online with low hourly Coin billing directly connected to fp.volyxhost.com.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/server/new" className="vx-btn-primary text-xs py-2 inline-flex items-center gap-1.5">
              Deploy a Server <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link to="/afk" className="vx-btn-outline text-xs py-2">Earn Coins (AFK)</Link>
          </div>
        </div>
      </div>

      {/* Economy Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="vx-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-zinc-400">Coin Balance</span>
            <Coins className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-extrabold text-white">{Number(u.credits || 0).toFixed(2)}</div>
          <div className="text-xs text-zinc-400 mt-1 flex justify-between">
            <span>Ready to spend</span>
            <Link to="/wallet" className="text-indigo-400 hover:underline">Wallet</Link>
          </div>
        </div>

        <div className="vx-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-zinc-400">Hourly Burn</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-extrabold text-amber-300">{hourlyBurn} Coins/hr</div>
          <div className="text-xs text-zinc-400 mt-1">
            {estRuntimeHrs !== null ? `~${estRuntimeHrs} hours runtime left` : 'No active hourly charge'}
          </div>
        </div>

        <div className="vx-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-zinc-400">Server Slots</span>
            <Server className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-xl font-extrabold text-white">{usage.slots} / {u.server_slots || 0}</div>
          <div className="text-xs text-zinc-400 mt-1 flex justify-between">
            <span>{Math.max(0, (u.server_slots || 0) - usage.slots)} slot(s) left</span>
            <Link to="/store" className="text-indigo-400 hover:underline">Buy slot</Link>
          </div>
        </div>

        <div className="vx-card p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">SUPPORT</span>
              <MessageCircle className="w-4 h-4 text-indigo-400" />
            </div>
            <p className="text-xs text-zinc-400 mt-1">Need help? Reach our team via Support Tickets or Discord.</p>
          </div>
          <div className="flex items-center gap-3 mt-3 text-xs font-medium">
            <Link to="/tickets" className="text-white hover:underline">Tickets →</Link>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">Discord →</a>
          </div>
        </div>
      </div>

      {/* Available Plans Strip */}
      {plans.length > 0 && (
        <div className="vx-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">AVAILABLE SERVER PLANS</h2>
              <p className="text-xs text-zinc-400">Create instantly using Coins — billed hourly while active.</p>
            </div>
            <Link to="/server/new" className="vx-btn-primary text-xs py-1.5 px-4">Create Server</Link>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {plans.map((p) => (
              <div key={p.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-white">{p.name}</span>
                    {p.badge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                        {p.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-zinc-300 mt-2">
                    {fmtGiB(p.ram_mb)} GB RAM · {(p.cpu_pct / 100).toFixed(1)} Core CPU · {fmtGiB(p.disk_mb)} GB Disk
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                  <span className="text-zinc-400">Create: <strong className="text-white">{p.create_cost} Coins</strong></span>
                  <span className="text-amber-300 font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {p.hourly_cost} Coins/hr
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Changelog & Platform Statistics */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 vx-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">CHANGELOG</h2>
            <Link to="/status" className="text-xs text-indigo-400 hover:underline">View status →</Link>
          </div>
          <div className="space-y-4">
            {changelog.map((item) => (
              <div key={item.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/5">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span>{item.icon}</span>
                  <span className="text-sm font-semibold text-white">{item.title}</span>
                  {item.version && <span className="text-[11px] text-zinc-400 font-mono">{item.version}</span>}
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${tagColor(item.tag)}`}>
                    {item.tag}
                  </span>
                  <span className="text-[11px] text-zinc-500 ml-auto">{item.date_label}</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="vx-card p-5 h-fit">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">PLATFORM STATISTICS</h2>
              <div className="text-[11px] text-zinc-500">Live server &amp; node metrics</div>
            </div>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="space-y-3 text-sm">
            {[
              ['Total Users', stats.total_users, Users],
              ['Active Servers', stats.active_servers, Server],
              ['Nodes', stats.nodes_count, Cpu],
              ['Locations', stats.locations_count, Network],
            ].map(([label, val]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <span className="text-zinc-400 text-xs">{label}</span>
                <span className="font-bold text-white">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
