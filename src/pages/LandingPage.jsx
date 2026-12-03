import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu, Terminal, Heart, Check, Shield, TerminalSquare, FolderOpen, Archive,
  Users, ChevronDown, ArrowRight, Server, Zap, Layers, MessageCircle
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const FAQS = [
  {
    q: 'Is VolyxHost Free Panel really free?',
    a: 'Yes. Free accounts start with 4 GB RAM, 200% CPU, 10 GB NVMe storage, and 2 server slots with no credit card or trial expiration. Servers stay online by renewing every 48 hours using Credits earned on the dashboard.',
  },
  {
    q: 'What games and software are supported?',
    a: 'You can deploy Minecraft Java (Paper, Purpur, Spigot, Bukkit, Forge, Fabric, Vanilla), Minecraft Bedrock, BungeeCord/Velocity proxies, other game servers, and Node.js / Python / Discord bot applications directly from Create Server.',
  },
  {
    q: 'How long can I keep my server?',
    a: 'As long as you want. Free servers are allocated in 48-hour blocks and renewed for 500 Credits. If a renewal expires, your server is stopped rather than deleted so your world and files stay safe until you renew.',
  },
  {
    q: 'Do you offer DDoS protection?',
    a: 'Yes — DDoS mitigation and full Pterodactyl control panel access (console, file manager, backups, subdomains, plugins & version changer) are included with every server at no extra charge.',
  },
  {
    q: 'Can I install mods, plugins, or modpacks?',
    a: 'Yes! Your server runs on fp.volyxhost.com with the built-in Plugin Manager, Version Changer, Player Manager, and full SFTP / File Manager access.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api('/api/public/overview').then(setData).catch(() => {});
  }, []);

  const stats = data?.stats || { total_users: 0, active_servers: 0, utilization_pct: 0, players_online: 0 };
  const defaults = data?.defaults || { ram_gb: 4, cpu_pct: 200, disk_gb: 10, max_ram_gb: 16, max_disk_gb: 30, renewal_hours: 48, renewal_cost: 500 };
  const discordUrl = data?.site?.discord_url || 'https://discord.gg/volyxhost';
  const ctaLink = user ? '/dashboard' : '/auth';

  return (
    <div className="min-h-screen bg-[#090a0d] text-zinc-100">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0d0c0b]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src="/volyxhost-logo.svg" alt="VolyxHost Free Panel" className="h-9 w-auto" />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm text-zinc-300">
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#specs" className="hover:text-white transition">Specs</a>
            <a href="#faq" className="hover:text-white transition">FAQ</a>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="hover:text-white transition">Discord</a>
          </nav>
          <Link
            to={ctaLink}
            className="px-4 py-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-xs font-semibold tracking-wider uppercase transition"
          >
            {user ? 'DASHBOARD' : 'GET STARTED'}
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: 'url(/hero-minecraft.jpg)' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1d120a]/80 via-[#120d0a]/85 to-[#090a0d]" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-20 sm:py-28 text-center">
          <div className="text-xs font-semibold tracking-[0.22em] text-amber-200/75 uppercase mb-6">
            FREE GAME SERVER HOSTING, NO STRINGS ATTACHED
          </div>
          <div className="flex justify-center mb-4">
            <img src="/volyxhost-logo.svg" alt="VolyxHost Free Panel" className="h-14 sm:h-16 w-auto" />
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-4">
            Actually free
          </h1>
          <p className="text-base sm:text-xl text-zinc-300 max-w-xl mx-auto mb-8">
            High-clock AMD 4.3GHz compute and double shots of RAM coming right up for you.
          </p>
          <div className="flex justify-center mb-14">
            <Link
              to={ctaLink}
              className="px-7 py-3 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-sm font-semibold text-white backdrop-blur transition inline-flex items-center gap-2"
            >
              {user ? 'Open Dashboard' : 'Get Started Free'} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* 3 Hero Highlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
            <div className="rounded-2xl border border-white/15 bg-black/45 backdrop-blur p-6 flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center mb-3">
                <Cpu className="w-6 h-6 text-emerald-400" />
              </div>
              <div className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">AMD 4.3GHz CPUs</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/45 backdrop-blur p-6 flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mb-3">
                <Terminal className="w-6 h-6 text-amber-400" />
              </div>
              <div className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">FULL ACCESS</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/45 backdrop-blur p-6 flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center mb-3">
                <Heart className="w-6 h-6 text-rose-400" />
              </div>
              <div className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">FREE, FOREVER</div>
            </div>
          </div>
        </div>
      </section>

      {/* Built for developers by developers */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-4xl font-bold text-white">Built for players by developers</h2>
          <p className="text-zinc-400 mt-2">Everything you expect from a paid game host, free out of the box.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-16">
          <div className="vx-card p-6">
            <Zap className="w-6 h-6 text-amber-400 mb-3" />
            <h3 className="text-lg font-semibold text-white mb-2">Free forever</h3>
            <p className="text-sm text-zinc-400">
              You won&apos;t have to pay a single penny to run a server. No trials, no credit card, no catch.
            </p>
          </div>
          <div className="vx-card p-6">
            <Layers className="w-6 h-6 text-indigo-400 mb-3" />
            <h3 className="text-lg font-semibold text-white mb-2">Full-featured panel</h3>
            <p className="text-sm text-zinc-400">
              Powered by VolyxHost&apos;s custom fp.volyxhost.com panel—manage console, plugins, files, backups &amp; settings in one place.
            </p>
          </div>
          <div className="vx-card p-6">
            <Shield className="w-6 h-6 text-emerald-400 mb-3" />
            <h3 className="text-lg font-semibold text-white mb-2">Enterprise-grade DDoS protection</h3>
            <p className="text-sm text-zinc-400">
              Always-on mitigation across our nodes to keep your worlds and community online without paid add-ons.
            </p>
          </div>
        </div>

        {/* Included with every server */}
        <div id="specs" className="vx-card p-8 mb-14">
          <h3 className="text-xl font-bold text-white mb-6 text-center">Included with every server</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              `${defaults.ram_gb}GB RAM`,
              `${defaults.disk_gb}GB NVMe storage`,
              'Install any version',
              'Upgrade at any time',
              'One-click plugins & mods',
              'Create extra ports',
              'Invite subusers',
              'Free subdomains',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-zinc-200 bg-white/5 rounded-xl px-4 py-3 border border-white/5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Live Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="vx-card p-6">
            <div className="text-3xl font-extrabold text-white">{stats.utilization_pct}%</div>
            <div className="text-xs text-zinc-400 mt-1">resources utilised</div>
          </div>
          <div className="vx-card p-6">
            <div className="text-3xl font-extrabold text-white">{stats.total_users}</div>
            <div className="text-xs text-zinc-400 mt-1">registered accounts</div>
          </div>
          <div className="vx-card p-6">
            <div className="text-3xl font-extrabold text-white">{stats.active_servers}</div>
            <div className="text-xs text-zinc-400 mt-1">servers created</div>
          </div>
          <div className="vx-card p-6">
            <div className="text-3xl font-extrabold text-emerald-400">100%</div>
            <div className="text-xs text-zinc-400 mt-1">free to use, for everyone</div>
          </div>
        </div>
      </section>

      {/* How VolyxHost Free Panel works */}
      <section className="border-y border-white/10 bg-[#0c0e13]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 space-y-16">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">How VolyxHost Free Panel works</h2>
            <p className="text-sm text-zinc-400 max-w-3xl mb-8">
              VolyxHost runs high-performance Pterodactyl panels on AMD 4.3GHz nodes. You get the same control panel a paid host gives you — the only difference is how the free tier is funded.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                ['Step 1', 'Sign in', 'Create an account in seconds. Your panel credentials for fp.volyxhost.com are provisioned automatically.'],
                ['Step 2', 'Pick your software', 'Choose Minecraft Java or Bedrock, proxy software, another supported game, or an application egg.'],
                ['Step 3', 'Set your resources', 'Start from the free allocation and spend Credits to add RAM, CPU, disk, extra ports or subusers anytime.'],
                ['Step 4', 'Manage it', 'Full console, file manager, backups, scheduled tasks, subdomains and one-click plugin/version tools.'],
              ].map(([step, title, desc]) => (
                <div key={step} className="vx-card p-5">
                  <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">{step}</div>
                  <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* What you can host */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">What you can host</h2>
            <p className="text-sm text-zinc-400 mb-6">Every listed option is a one-click install from the create-server page.</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                ['Minecraft Java', 'Paper, Spigot, Bukkit, Forge, Fabric, Vanilla'],
                ['Minecraft Bedrock', 'Bedrock Dedicated Server, plus crossplay'],
                ['Proxies', 'BungeeCord & Velocity for multi-server networks'],
                ['Other games', 'Palworld, Rust, Garry’s Mod, CS2, TF2'],
                ['Applications', 'Node.js, Python and Discord bots'],
              ].map(([t, d]) => (
                <div key={t} className="vx-card p-4">
                  <div className="text-sm font-semibold text-white mb-1">{t}</div>
                  <div className="text-xs text-zinc-400">{d}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Managing a free Minecraft server */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Managing a free Minecraft server</h2>
            <p className="text-sm text-zinc-400 mb-6">
              A free server is not a cut-down panel. You get full VolyxHost panel controls on day one at fp.volyxhost.com.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                [TerminalSquare, 'Console and power controls', 'Start, stop, restart and send commands from the browser with live streaming console output.'],
                [FolderOpen, 'File manager', 'Browse, upload, edit and unzip server files directly in the panel without needing an FTP client.'],
                [Archive, 'Backups and schedules', 'Take snapshots before risky upgrades and automate restarts or commands on a schedule.'],
                [Users, 'Subusers and subdomains', 'Invite staff with granular permissions and give players a clean subdomain instead of a raw IP.'],
              ].map(([Icon, t, d]) => (
                <div key={t} className="vx-card p-5">
                  <Icon className="w-5 h-5 text-indigo-400 mb-2.5" />
                  <h3 className="text-sm font-semibold text-white mb-1.5">{t}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{d}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Renewals & Hardware */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="vx-card p-6">
              <h3 className="text-lg font-bold text-white mb-2">Renewals &amp; free Credits economy</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-3">
                Free servers are allocated in {defaults.renewal_hours}-hour blocks and renewed for {defaults.renewal_cost} Credits — earned for free via Daily Rewards, the AFK page, ShortLinks, and Referrals.
              </p>
              <p className="text-sm text-zinc-400 leading-relaxed">
                If a renewal expires, your server is stopped (not deleted). Renewing brings it straight back, or apply a 15-day Renewal Bypass slot from the Store.
              </p>
            </div>
            <div className="vx-card p-6">
              <h3 className="text-lg font-bold text-white mb-2">Realistic sizing &amp; node hardware</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-3">
                Every free account starts with {defaults.ram_gb} GB RAM and {defaults.disk_gb} GB NVMe storage, and single servers can scale up to {defaults.max_ram_gb} GB RAM, {defaults.max_disk_gb} GB disk, and {defaults.cpu_pct}% CPU.
              </p>
              <div className="flex flex-wrap gap-4 text-xs text-zinc-400 pt-1">
                <Link to="/tos" className="underline hover:text-white">Terms of Service</Link>
                <Link to="/policy" className="underline hover:text-white">Privacy Policy</Link>
                <Link to="/status" className="underline hover:text-white">Service Status</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-20">
        <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-10">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((item, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={item.q} className="vx-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : i)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-semibold text-white hover:bg-white/5"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-zinc-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-zinc-400 border-t border-white/5 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 vx-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MessageCircle className="w-6 h-6 text-indigo-400 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-white">Need help or have questions?</div>
              <div className="text-xs text-zinc-400">Join our Discord community for support and announcements!</div>
            </div>
          </div>
          <a href={discordUrl} target="_blank" rel="noreferrer" className="vx-btn-primary text-sm whitespace-nowrap">
            Join Discord
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-3">
            <img src="/volyxhost-logo.svg" alt="VolyxHost" className="h-7 w-auto" />
            <span>© 2026 VolyxHost Free Panel. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/policy" className="hover:text-zinc-300">Privacy Policy</Link>
            <Link to="/tos" className="hover:text-zinc-300">Terms of Service</Link>
            <Link to="/status" className="hover:text-zinc-300">Status</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
