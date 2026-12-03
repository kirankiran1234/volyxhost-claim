import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Gift, ArrowRight, MemoryStick, Cpu, HardDrive, Server, Archive, Network, ShieldCheck,
  MessageCircle, ExternalLink, Activity, Users
} from 'lucide-react';
import { api, fmtGiB } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function HomePage() {
  const { user, refreshMe } = useAuth();
  const [overview, setOverview] = useState(null);
  const [dailyMsg, setDailyMsg] = useState('');
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    api('/api/public/overview').then(setOverview).catch(() => {});
  }, []);

  const claimDaily = async () => {
    setClaiming(true);
    setDailyMsg('');
    try {
      const res = await api('/api/economy/daily', { method: 'POST' });
      await refreshMe();
      setDailyMsg(`Claimed +${res.reward} Credits!`);
    } catch (err) {
      setDailyMsg(err.message);
    } finally {
      setClaiming(false);
    }
  };

  const u = user || {};
  const usage = u.usage || { ram_mb: 0, cpu_pct: 0, disk_mb: 0, slots: 0 };
  const dailyReward = overview?.defaults?.daily_reward || 150;
  const discordUrl = overview?.site?.discord_url || 'https://discord.gg/volyxhost';
  const stats = overview?.stats || { total_users: 0, active_servers: 0, nodes_count: 0, locations_count: 0, players_online: 0 };
  const changelog = overview?.changelog || [];

  const resourceCards = [
    {
      label: 'Memory',
      icon: MemoryStick,
      total: `${fmtGiB(u.ram_mb)} GiB`,
      used: `${fmtGiB(usage.ram_mb)} used`,
      left: `${fmtGiB(Math.max(0, (u.ram_mb || 0) - usage.ram_mb))} GiB left`,
    },
    {
      label: 'CPU cores',
      icon: Cpu,
      total: `${((u.cpu_pct || 0) / 100).toFixed(2)} core(s)`,
      used: `${((usage.cpu_pct || 0) / 100).toFixed(2)} used`,
      left: `${(Math.max(0, (u.cpu_pct || 0) - usage.cpu_pct) / 100).toFixed(2)} core(s) left`,
    },
    {
      label: 'Storage (disk space)',
      icon: HardDrive,
      total: `${fmtGiB(u.disk_mb)} GiB`,
      used: `${fmtGiB(usage.disk_mb)} used`,
      left: `${fmtGiB(Math.max(0, (u.disk_mb || 0) - usage.disk_mb))} GiB left`,
    },
    {
      label: 'Server slots',
      icon: Server,
      total: `${u.server_slots || 0} slots`,
      used: `${usage.slots} used`,
      left: `${Math.max(0, (u.server_slots || 0) - usage.slots)} slot(s) left`,
    },
    {
      label: 'Backup slots',
      icon: Archive,
      total: `${u.backup_slots || 0} slots`,
      used: '0 used',
      left: `${u.backup_slots || 0} slot(s) left`,
    },
    {
      label: 'Allocation slots',
      icon: Network,
      total: `${u.allocation_slots || 0} slots`,
      used: '0 used',
      left: `${u.allocation_slots || 0} slot(s) left`,
    },
    {
      label: 'Renewal bypass',
      icon: ShieldCheck,
      total: `${u.bypass_slots || 0} slots`,
      used: '15d per use',
      left: `${u.bypass_slots || 0} available`,
    },
  ];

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
          <p className="text-sm text-zinc-400">View your available resources and an overview of your account</p>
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
                Claim your daily bonus directly here or earn more Credits via AFK Page, ShortLinks &amp; Discord.
              </p>
              <div className="text-xs text-zinc-300 mt-2">
                Reward: <span className="font-semibold text-amber-300">{dailyReward} Credits</span>
              </div>
              {dailyMsg && <div className="text-xs text-indigo-300 mt-2">{dailyMsg}</div>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={claimDaily} disabled={claiming} className="vx-btn-primary text-xs py-2">
              {claiming ? 'Claiming...' : `Claim ${dailyReward} Credits`}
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
              From the dashboard, you can create and manage free servers on fp.volyxhost.com. Earn free Credits via Daily Rewards, AFK Page, ShortLinks, and Referrals to upgrade RAM, CPU, Disk &amp; slots.
            </p>
          </div>
          <div>
            <Link to="/server/new" className="vx-btn-primary text-xs py-2 inline-flex items-center gap-1.5">
              Get started <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Resource Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {resourceCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="vx-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-zinc-400">{c.label}</span>
                <Icon className="w-4 h-4 text-zinc-500" />
              </div>
              <div className="text-lg font-bold text-white">{c.total}</div>
              <div className="text-xs text-zinc-400 mt-1 flex items-center justify-between gap-2">
                <span>{c.used} · {c.left}</span>
                <Link to="/store" className="text-indigo-400 hover:text-indigo-300 font-medium">Buy</Link>
              </div>
            </div>
          );
        })}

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
