import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Cpu, MemoryStick, HardDrive, ShieldCheck, Puzzle, Coins, MousePointerClick,
  Boxes, Gauge, Plus, Users, Globe2, Archive, MessageCircle, Activity, Minus,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import PixelIcon from '../components/PixelIcon.jsx';
import { AdSlot, GlobalAds, useAds } from '../components/Ads.jsx';
import { CountryFlag, locationName, locationSubtitle } from '../components/ServerArtwork.jsx';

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

// Approximate map anchor per country, in degrees (lat, lon).
const MAP_POINTS = {
  IN: [21, 78],
  SG: [1.3, 103.8],
  US: [39, -92],
  DE: [50.1, 8.7],
  GB: [51.5, -0.1],
  AU: [-33.9, 151.2],
};

function countryCode(node) {
  const raw = String(node.country_code || '').trim().toUpperCase();
  if (raw === 'USA') return 'US';
  return raw;
}

function mapPos([lat, lon]) {
  return { left: `${((lon + 180) / 360) * 100}%`, top: `${((82 - lat) / 139.2) * 100}%` };
}

function ConsolePreview() {
  const lines = [
    ['12:04:31', 'Starting minecraft server version 1.21.4'],
    ['12:04:31', 'Loading properties'],
    ['12:04:32', 'Preparing level "world"'],
    ['12:04:34', 'Preparing spawn area: 100%'],
    ['12:04:34', 'Done (3.12s)! For help, type "help"'],
    ['12:05:02', 'Steve joined the game'],
    ['12:05:09', '<Steve> anyone up for the nether?'],
    ['12:05:17', 'Alex joined the game'],
  ];
  return (
    <div className="ph-console">
      <div className="ph-console-bar">
        <div className="flex items-center gap-2 min-w-0">
          <span className="ph-dot is-ok" />
          <span className="text-[13px] font-medium text-[#ededed] truncate">survival-smp</span>
          <span className="hidden sm:inline text-[12px] text-[#8a8a8a]">· Paper</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="ph-chip">CPU 18%</span>
          <span className="ph-chip">RAM 1.9 / 4 GB</span>
        </div>
      </div>
      <div className="ph-console-body">
        {lines.map(([t, msg]) => (
          <div key={t + msg} className="whitespace-nowrap overflow-hidden text-ellipsis">
            <span className="text-[#5c5c5c]">[{t} </span>
            <span className="text-[#5fbf6e]">INFO</span>
            <span className="text-[#5c5c5c]">]: </span>
            <span className={msg.startsWith('Done') ? 'text-[#eac971]' : ''}>{msg}</span>
          </div>
        ))}
        <div className="mt-2 flex items-center gap-2 text-[#ededed]">
          <span className="text-[#eac971]">&gt;</span> say welcome to the server!<span className="ph-caret" />
        </div>
      </div>
      <div className="ph-console-foot">
        {['Console', 'Files', 'Plugins', 'Backups', 'Settings'].map((tab, i) => (
          <span key={tab} className={i === 0 ? 'text-[#ededed]' : ''}>{tab}</span>
        ))}
      </div>
    </div>
  );
}

function UsageRing({ pct }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const value = Math.max(0, Math.min(100, Number(pct) || 0));
  return (
    <svg viewBox="0 0 128 128" className="w-36 h-36 -rotate-90">
      <circle cx="64" cy="64" r={r} fill="none" stroke="#272727" strokeWidth="10" />
      <circle
        cx="64" cy="64" r={r} fill="none" stroke="#eac971" strokeWidth="10" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c - (c * value) / 100}
        style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.19,1,.22,1)' }}
      />
    </svg>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);
  const { ads } = useAds();
  const publicAds = Boolean(ads?.enabled && ads?.on_public);

  useEffect(() => {
    api('/api/public/overview').then(setData).catch(() => {});
  }, []);

  const stats = data?.stats || { total_users: 0, active_servers: 0, utilization_pct: 0 };
  const defaults = data?.defaults || { ram_gb: 4, cpu_pct: 200, disk_gb: 10, max_ram_gb: 16, max_disk_gb: 30, renewal_hours: 48, renewal_cost: 500 };
  const discordUrl = data?.site?.discord_url || 'https://discord.gg/volyxhost';
  const panelUrl = data?.site?.panel_url || 'https://fp.volyxhost.com';
  const mainSite = data?.site?.main_website_url || 'https://volyxhost.com';
  const ctaLink = user ? '/dashboard' : '/auth';

  const locations = [];
  const seen = new Set();
  for (const n of data?.nodes || []) {
    const key = locationName(n);
    if (!seen.has(key)) { seen.add(key); locations.push(n); }
  }
  const names = locations.map(locationName);
  const nowIn = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];

  return (
    <div className="ph-root">
      <GlobalAds allowed={publicAds} />
      {/* Header */}
      <header className="ph-header">
        <div className="ph-wrap h-16 flex items-center justify-between">
          <Link to="/" aria-label="VolyxHost home">
            <img src="/volyxhost-logo.svg" alt="VolyxHost Free Panel" className="h-8 w-auto" />
          </Link>
          <div className="flex items-center gap-5">
            <a href={mainSite} target="_blank" rel="noreferrer" className="hidden sm:inline text-[13px] text-[#a3a3a3] hover:text-[#ededed] transition-colors">
              volyxhost.com
            </a>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="hidden sm:inline text-[13px] text-[#a3a3a3] hover:text-[#ededed] transition-colors">
              Discord
            </a>
            <Link to={ctaLink} className="ph-btn-outline">
              {user ? 'Dashboard' : 'Log in'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="ph-hero">
        <div className="ph-hero-img" style={{ backgroundImage: 'url(/hero-minecraft.jpg)' }} />
        <div className="ph-wrap relative text-center pt-24 sm:pt-32">
          <h1 className="ph-h1">
            <span className="text-[#eac971]">Free game servers.</span>
            <br />
            No card. No catch.
          </h1>
          <p className="mt-5 text-[15px] sm:text-[17px] leading-relaxed text-[#cfcfcf] max-w-[30rem] mx-auto">
            Launch a server on high-clock AMD hardware in under a minute, then invite your friends and play.
          </p>
          <div className="mt-9">
            <Link to={ctaLink} className="ph-btn-gold">
              {user ? 'Open your dashboard' : 'Create your server'}
            </Link>
          </div>
          {nowIn && <p className="mt-4 text-[12px] text-[#a3a3a3]">Now in {nowIn}</p>}

          <ul className="mt-36 sm:mt-48 flex justify-center gap-3 sm:gap-4">
            {[
              ['chip', '#a48cff', 'AMD 4.3GHz CPUs'],
              ['prompt', '#eac971', 'Full access'],
              ['heart', '#f2668b', 'Free, forever'],
            ].map(([icon, color, label]) => (
              <li key={label} className="ph-tile">
                <PixelIcon name={icon} color={color} className="w-full max-w-[104px] h-auto" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Hardware */}
      <section className="ph-wrap pt-24">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <ConsolePreview />
          <div>
            <h2 className="ph-h2">
              …on every single node.
              <br />
              <span className="text-[#eac971]">Nothing held back.</span>
            </h2>
            <div className="ph-card mt-7 grid grid-cols-2">
              {[
                [Cpu, '#a48cff', 'Processor', 'AMD 4.3GHz', 'High single-core clock'],
                [MemoryStick, '#6fa8f2', 'Memory', `Up to ${defaults.max_ram_gb} GB`, `${defaults.ram_gb} GB free to start`],
                [HardDrive, '#eac971', 'Storage', 'NVMe SSD', `Up to ${defaults.max_disk_gb} GB per server`],
                [ShieldCheck, '#5fbf6e', 'Protection', 'DDoS filtered', 'Always on, every port'],
              ].map(([Icon, color, label, value, note], i) => (
                <div key={label} className={`p-5 sm:p-6 ${i % 2 === 0 ? 'border-r border-[#272727]' : ''} ${i < 2 ? 'border-b border-[#272727]' : ''}`}>
                  <div className="flex items-center gap-1.5 text-[12px] text-[#8a8a8a]">
                    <Icon className="w-3.5 h-3.5" style={{ color }} /> {label}
                  </div>
                  <div className="mt-2 text-[19px] sm:text-[21px] font-semibold text-[#ededed] tracking-tight">{value}</div>
                  <div className="mt-0.5 text-[12px] text-[#8a8a8a]">{note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="ph-wrap pt-32">
        <h2 className="ph-h2">
          Everything you need
          <br />
          <span className="text-[#eac971]">to run your world…</span>
        </h2>
        <div className="mt-8 grid md:grid-cols-3 gap-3">
          {[
            [Puzzle, 'Plugins & versions', 'Install plugins and switch between Paper, Forge, Fabric or Vanilla from the panel — no FTP, no manual uploads.'],
            [Coins, 'Paid for with Credits', `Earn Credits from daily rewards, the AFK page and referrals. ${defaults.renewal_cost} Credits keeps a server online for ${defaults.renewal_hours} hours.`],
            [MousePointerClick, 'One-click tools', 'Backups, subdomains, extra ports and subusers are a click away, with Bedrock crossplay for your Java world.'],
          ].map(([Icon, title, body]) => (
            <div key={title} className="ph-card ph-feature">
              <Icon className="ph-feature-bg" strokeWidth={1.25} />
              <h3 className="text-[15px] font-medium text-[#ededed]">{title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#a3a3a3]">{body}</p>
            </div>
          ))}
        </div>
        <div className="ph-card mt-3 p-6 flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-12">
          <div className="shrink-0 text-[14px] leading-snug">
            <div className="text-[#ededed] font-medium">Included with</div>
            <div className="text-[#eac971]">every server</div>
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3.5 flex-1 text-[13px] text-[#cfcfcf]">
            {[
              [MemoryStick, `${defaults.ram_gb}GB RAM`],
              [HardDrive, `${defaults.disk_gb}GB NVMe storage`],
              [Boxes, 'Install any version'],
              [Gauge, 'Upgrade at any time'],
              [Archive, 'Backups & schedules'],
              [Plus, 'Create extra ports'],
              [Users, 'Invite subusers'],
              [Globe2, 'Free subdomain'],
            ].map(([Icon, label]) => (
              <li key={label} className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 text-[#eac971] shrink-0" /> {label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Locations */}
      <section className="ph-wrap pt-32" id="locations">
        <h2 className="ph-h2">
          {locations.length || 'Multiple'} locations for <span className="text-[#eac971]">low-latency play</span>
        </h2>
        <p className="mt-4 text-[14px] leading-relaxed text-[#a3a3a3] max-w-md">
          Pick where your server lives when you create it{nowIn ? ` — ${nowIn}` : ''}. Same hardware everywhere, all free.
        </p>
        <div className="mt-8 grid lg:grid-cols-5 gap-3">
          <div className="ph-card lg:col-span-3 p-5 sm:p-6 relative overflow-hidden min-h-[260px]">
            <div className="text-[12px] text-[#8a8a8a]">Free server locations</div>
            <div className="ph-map mt-4">
              <img src="/media/world-dots.svg" alt="" className="absolute inset-0 w-full h-full opacity-[0.13]" />
              {locations.map((node) => {
                const pt = MAP_POINTS[countryCode(node)];
                if (!pt) return null;
                return (
                  <div key={node.ptero_node_id} className="ph-pin" style={mapPos(pt)}>
                    <span className={`ph-pin-dot ${node.maintenance ? 'is-warn' : ''}`} />
                    <span className="ph-pin-label">{locationName(node)}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="ph-card lg:col-span-2 flex flex-col">
            {locations.length === 0 && <div className="p-5 text-[13px] text-[#8a8a8a]">Loading locations…</div>}
            {locations.map((node) => (
              <div key={node.ptero_node_id} className="px-5 py-4 border-b border-[#272727]">
                <div className="flex items-center gap-3">
                  <CountryFlag node={node} />
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-[#ededed]">{locationName(node)}</div>
                    <div className="text-[12px] text-[#8a8a8a] truncate">{locationSubtitle(node)}</div>
                  </div>
                  <span className={`ml-auto flex items-center gap-1.5 text-[12px] ${node.maintenance ? 'text-[#f0964d]' : 'text-[#5fbf6e]'}`}>
                    <span className={`ph-dot ${node.maintenance ? 'is-warn' : 'is-ok'}`} />
                    {node.maintenance ? 'Maintenance' : 'Online'}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5 pl-[50px]">
                  <span className="ph-chip">Free servers</span>
                  {node.region_label && <span className="ph-chip">{node.region_label}</span>}
                </div>
              </div>
            ))}
            <a href={discordUrl} target="_blank" rel="noreferrer" className="mt-auto px-5 py-4 flex items-center justify-between text-[13px] text-[#a3a3a3] hover:text-[#ededed] transition-colors">
              More locations on the way. Tell us where you want one.
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </div>
      </section>

      {/* Numbers */}
      <section className="ph-wrap pt-32">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="ph-card p-6 flex flex-col items-center justify-center md:row-span-2">
            <div className="relative">
              <UsageRing pct={stats.utilization_pct} />
              <div className="absolute inset-0 flex items-center justify-center text-[28px] font-semibold text-[#ededed]">
                {stats.utilization_pct}%
              </div>
            </div>
            <div className="mt-4 text-[14px] text-[#a3a3a3] text-center leading-snug">resources<br />utilised</div>
          </div>
          <div className="ph-card p-6 text-center flex flex-col justify-center">
            <div className="text-[40px] font-semibold tracking-tight text-[#ededed] leading-none">{Number(stats.total_users).toLocaleString()}</div>
            <div className="mt-2 text-[14px] text-[#a3a3a3]">players signed up</div>
          </div>
          <div className="ph-gold-card md:row-span-2">
            <img src="/hero-minecraft.jpg" alt="" className="ph-gold-img" />
            <div className="relative text-center pt-8">
              <div className="text-[40px] font-semibold tracking-tight text-[#ededed] leading-none">100%</div>
              <div className="mt-2 text-[14px] text-[#ededed]/85">free to use, for everyone</div>
            </div>
          </div>
          <div className="ph-card p-6 text-center flex flex-col justify-center">
            <div className="text-[40px] font-semibold tracking-tight text-[#ededed] leading-none">{Number(stats.active_servers).toLocaleString()}</div>
            <div className="mt-2 text-[14px] text-[#a3a3a3] flex items-center justify-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#5fbf6e]" /> servers running
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="ph-wrap pt-32" id="faq">
        <h2 className="ph-h2 text-center">
          Questions? <span className="text-[#eac971]">Answers.</span>
        </h2>
        <div className="ph-card mt-8 max-w-3xl mx-auto overflow-hidden">
          {FAQS.map((item, i) => {
            const open = openFaq === i;
            return (
              <div key={item.q} className={i ? 'border-t border-[#272727]' : ''}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? -1 : i)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left text-[15px] text-[#ededed] hover:bg-[#1e1e1e] transition-colors"
                >
                  {item.q}
                  {open ? <Minus className="w-4 h-4 text-[#eac971] shrink-0" /> : <Plus className="w-4 h-4 text-[#8a8a8a] shrink-0" />}
                </button>
                {open && <p className="px-6 pb-5 -mt-1 text-[14px] leading-relaxed text-[#a3a3a3]">{item.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Support */}
      <section className="ph-wrap pt-28 pb-10">
        <div className="ph-card px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[15px] font-medium text-[#ededed]">Need support?</div>
            <div className="text-[13px] text-[#a3a3a3]">Check the service status or talk to the team on Discord.</div>
          </div>
          <div className="flex gap-2">
            <Link to="/status" className="ph-btn-outline">
              <Activity className="w-3.5 h-3.5" /> Status
            </Link>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="ph-btn-discord">
              <MessageCircle className="w-3.5 h-3.5" /> Discord
            </a>
          </div>
        </div>
      </section>

      {publicAds && (
        <section className="ph-wrap py-10 space-y-8">
          <AdSlot slot="banner_bottom" />
          <AdSlot slot="native" />
        </section>
      )}

      <footer className="ph-wrap border-t border-[#272727] py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#8a8a8a]">
        <span>© {new Date().getFullYear()} VolyxHost · Free Panel</span>
        <nav className="flex items-center gap-5">
          <a href={panelUrl} target="_blank" rel="noreferrer" className="hover:text-[#ededed] transition-colors">Game Panel</a>
          <Link to="/tos" className="hover:text-[#ededed] transition-colors">Terms of Service</Link>
          <Link to="/policy" className="hover:text-[#ededed] transition-colors">Privacy Policy</Link>
        </nav>
      </footer>
    </div>
  );
}
