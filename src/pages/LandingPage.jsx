import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu, Terminal, Heart, Check, Shield, TerminalSquare, FolderOpen, Archive,
  Users, Plus, ArrowRight, Zap, Layers, MessageCircle, MemoryStick, HardDrive,
  Gauge, Boxes, Puzzle, Globe2, Sparkles, Coins, Bot, Network, Gamepad2, LogIn,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CountryFlag, locationImage, locationName, locationSubtitle } from '../components/ServerArtwork.jsx';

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

const HOSTABLE = [
  ['Minecraft Java', 'Paper, Spigot, Bukkit, Forge, Fabric, Vanilla', '/hero-minecraft.jpg', Gamepad2],
  ['Minecraft Bedrock', 'Bedrock Dedicated Server, plus crossplay', null, Boxes],
  ['Proxies', 'BungeeCord & Velocity for multi-server networks', null, Network],
  ['Other games', 'Palworld, Rust, Garry’s Mod, CS2, TF2', '/media/rust.jpg', Gamepad2],
  ['Applications', 'Node.js, Python and Discord bots', null, Bot],
];

function SectionTitle({ eyebrow, title, accent, sub, center = false }) {
  return (
    <div className={`${center ? 'text-center mx-auto' : ''} max-w-2xl mb-12`}>
      {eyebrow && <div className="vl-eyebrow">{eyebrow}</div>}
      <h2 className="vl-h2">
        {title}
        {accent && (<><br /><span className="vl-gradient-text">{accent}</span></>)}
      </h2>
      {sub && <p className="mt-4 text-[15px] leading-relaxed text-zinc-400">{sub}</p>}
    </div>
  );
}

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
  const panelUrl = data?.site?.panel_url || 'https://fp.volyxhost.com';
  const nodes = data?.nodes || [];
  const ctaLink = user ? '/dashboard' : '/auth';
  const ctaLabel = user ? 'Open dashboard' : 'Create your free server';

  const uniqueLocations = [];
  const seen = new Set();
  for (const n of nodes) {
    const key = locationName(n);
    if (!seen.has(key)) { seen.add(key); uniqueLocations.push(n); }
  }
  const locationList = uniqueLocations.map(locationName);
  const locationSentence = locationList.length > 1
    ? `${locationList.slice(0, -1).join(', ')} and ${locationList[locationList.length - 1]}`
    : locationList[0];

  return (
    <div className="vl-root min-h-screen text-zinc-100">
      {/* Header */}
      <header className="vl-header">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <img src="/volyxhost-logo.svg" alt="VolyxHost Free Panel" className="h-9 w-auto" />
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-[13px] font-medium text-zinc-400">
            <a href="#features" className="vl-nav-link">Features</a>
            <a href="#hardware" className="vl-nav-link">Hardware</a>
            <a href="#locations" className="vl-nav-link">Locations</a>
            <a href="#faq" className="vl-nav-link">FAQ</a>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="vl-nav-link">Discord</a>
          </nav>
          <div className="flex items-center gap-2">
            {!user && (
              <Link to="/auth" className="hidden sm:inline-flex vl-btn-ghost">
                <LogIn className="w-3.5 h-3.5" /> Log in
              </Link>
            )}
            <Link to={ctaLink} className="vl-btn-primary vl-btn-sm">
              {user ? 'Dashboard' : 'Get started'} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="vl-hero">
        <div className="vl-hero-bg" style={{ backgroundImage: 'url(/hero-minecraft.jpg)' }} />
        <div className="vl-hero-shade" />
        <div className="vl-grid-overlay" />
        <div className="vl-glow vl-glow-a" />
        <div className="vl-glow vl-glow-b" />

        <div className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-20 sm:pt-28 pb-20 text-center">
          <div className="vl-pill mx-auto mb-8">
            <span className="vl-live-dot" />
            <span>Free game server hosting — no strings attached</span>
          </div>

          <h1 className="vl-h1">
            Game servers.
            <br />
            <span className="vl-gradient-text">Actually free.</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-zinc-300/90 max-w-xl mx-auto leading-relaxed">
            Spin up a high-clock AMD 4.3GHz server in minutes and play with friends.
            Full panel access, real NVMe storage and no credit card, ever.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to={ctaLink} className="vl-btn-primary vl-btn-lg">
              {ctaLabel} <ArrowRight className="w-4 h-4" />
            </Link>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="vl-btn-secondary vl-btn-lg">
              <MessageCircle className="w-4 h-4" /> Join our Discord
            </a>
          </div>

          {locationSentence && (
            <div className="mt-6 text-xs text-zinc-400">
              Now live in <span className="text-zinc-200 font-medium">{locationSentence}</span>
            </div>
          )}

          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
            {[
              [Cpu, 'AMD 4.3GHz CPUs', 'High single-thread clocks for smooth ticks', 'is-violet'],
              [Terminal, 'Full access', 'Console, files, SFTP, plugins & backups', 'is-cyan'],
              [Heart, 'Free, forever', 'No trials, no card, no surprise bills', 'is-rose'],
            ].map(([Icon, title, desc, tone]) => (
              <div key={title} className="vl-hero-tile">
                <div className={`vl-icon-badge ${tone}`}><Icon className="w-5 h-5" /></div>
                <div className="text-[13px] font-semibold tracking-wide text-white uppercase">{title}</div>
                <div className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hardware strip */}
      <section id="hardware" className="relative border-y border-white/[0.06] bg-[#0a0b12]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid lg:grid-cols-[1fr_2fr] gap-10 items-center">
          <div>
            <div className="vl-eyebrow">Hardware</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
              Serious hardware,
              <br />
              <span className="text-zinc-500">in every single node.</span>
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-2xl overflow-hidden border border-white/[0.07] bg-white/[0.07]">
            {[
              [Cpu, 'CPU', 'AMD 4.3GHz', `Up to ${defaults.cpu_pct}% per server`],
              [MemoryStick, 'Memory', `${defaults.ram_gb} GB free`, `Scale to ${defaults.max_ram_gb} GB`],
              [HardDrive, 'Storage', `${defaults.disk_gb} GB NVMe`, `Scale to ${defaults.max_disk_gb} GB`],
              [Shield, 'Protection', 'DDoS shield', 'Always-on mitigation'],
            ].map(([Icon, label, value, note]) => (
              <div key={label} className="bg-[#0d0f18] p-5 sm:p-6">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-3">
                  <Icon className="w-3.5 h-3.5 text-violet-300" /> {label}
                </div>
                <div className="text-lg sm:text-xl font-bold text-white">{value}</div>
                <div className="text-xs text-zinc-500 mt-1">{note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-5 sm:px-8 py-24">
        <SectionTitle
          eyebrow="Features"
          title="All the features"
          accent="you could possibly need."
          sub="Everything you expect from a paid game host, included free out of the box."
        />

        <div className="grid md:grid-cols-3 gap-5">
          {[
            [Zap, 'Free forever', 'You won’t have to pay a single penny to run a server. No trials, no credit card, no catch — just earn free Credits to keep it online.', 'is-amber'],
            [Layers, 'Full-featured panel', 'Powered by VolyxHost’s custom fp.volyxhost.com panel — manage console, plugins, files, backups & settings in one place.', 'is-violet'],
            [Shield, 'DDoS protection', 'Always-on mitigation across our nodes keeps your worlds and community online without paid add-ons.', 'is-emerald'],
          ].map(([Icon, title, desc, tone]) => (
            <div key={title} className="vl-feature">
              <div className={`vl-icon-badge ${tone}`}><Icon className="w-5 h-5" /></div>
              <h3 className="text-lg font-semibold text-white mt-5 mb-2">{title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        <div className="vl-included mt-5">
          <div className="shrink-0">
            <div className="text-sm text-zinc-400">Included with</div>
            <div className="text-lg font-bold vl-gradient-text">every server</div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 flex-1">
            {[
              [MemoryStick, `${defaults.ram_gb}GB RAM`],
              [HardDrive, `${defaults.disk_gb}GB NVMe storage`],
              [Boxes, 'Install any version'],
              [Gauge, 'Upgrade at any time'],
              [Puzzle, 'One-click plugins & mods'],
              [Plus, 'Create extra ports'],
              [Users, 'Invite subusers'],
              [Globe2, 'Free subdomains'],
            ].map(([Icon, item]) => (
              <div key={item} className="flex items-center gap-2.5 text-[13px] text-zinc-200">
                <span className="vl-mini-icon"><Icon className="w-3.5 h-3.5" /></span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Panel tools */}
      <section className="relative border-y border-white/[0.06] bg-[#0a0b12] overflow-hidden">
        <div className="vl-glow vl-glow-c" />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-24">
          <SectionTitle
            eyebrow="Control panel"
            title="Managing a free server"
            accent="without the compromises."
            sub="A free server is not a cut-down panel. You get full VolyxHost panel controls on day one."
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              [TerminalSquare, 'Console & power', 'Start, stop, restart and send commands from the browser with live streaming console output.'],
              [FolderOpen, 'File manager', 'Browse, upload, edit and unzip server files directly in the panel — no FTP client needed.'],
              [Archive, 'Backups & schedules', 'Snapshot before risky upgrades and automate restarts or commands on a schedule.'],
              [Users, 'Subusers & subdomains', 'Invite staff with granular permissions and give players a clean subdomain instead of a raw IP.'],
            ].map(([Icon, t, d]) => (
              <div key={t} className="vl-card-soft">
                <Icon className="w-5 h-5 text-violet-300 mb-4" />
                <h3 className="text-[15px] font-semibold text-white mb-1.5">{t}</h3>
                <p className="text-[13px] text-zinc-400 leading-relaxed">{d}</p>
              </div>
            ))}
          </div>

          {/* How it works */}
          <div className="mt-20">
            <h3 className="text-xl sm:text-2xl font-bold text-white mb-8">Online in four steps</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 vl-steps-row">
              {[
                ['Sign in', 'Create an account in seconds. Your fp.volyxhost.com panel login is provisioned automatically.'],
                ['Pick your software', 'Minecraft Java or Bedrock, proxy software, another supported game, or an application egg.'],
                ['Set your resources', 'Start from the free allocation and add RAM, CPU, disk, ports or subusers with Credits anytime.'],
                ['Play', 'Share your address with friends and manage everything from the panel.'],
              ].map(([title, desc], i) => (
                <div key={title} className="vl-step">
                  <div className="vl-step-num">{String(i + 1).padStart(2, '0')}</div>
                  <h4 className="text-[15px] font-semibold text-white mb-1.5">{title}</h4>
                  <p className="text-[13px] text-zinc-400 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* What you can host */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-24">
        <SectionTitle
          eyebrow="Software"
          title="Host what you want."
          accent="One click to install."
          sub="Every option below is a one-click install from the create-server page."
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {HOSTABLE.map(([t, d, img, Icon]) => (
            <div key={t} className="vl-game">
              <div className="vl-game-art">
                {img && <img src={img} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                <Icon className="vl-game-icon" />
              </div>
              <div className="p-4">
                <div className="text-sm font-semibold text-white">{t}</div>
                <div className="text-xs text-zinc-400 mt-1 leading-relaxed">{d}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Locations */}
      <section id="locations" className="border-y border-white/[0.06] bg-[#0a0b12]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24">
          <SectionTitle
            eyebrow="Network"
            title={`${uniqueLocations.length || 'Multiple'} locations`}
            accent="close to your players."
            sub="Pick where your server lives when you create it — every region runs the same hardware, all free."
          />
          {uniqueLocations.length === 0 ? (
            <div className="vl-card-soft text-sm text-zinc-400">Locations are loading…</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {uniqueLocations.map((node) => {
                const img = locationImage(node);
                const load = node.memory > 0 ? Math.min(100, Math.round(((node.memory_allocated || 0) / node.memory) * 100)) : null;
                return (
                  <div key={node.ptero_node_id} className="vl-location">
                    <div className="vl-location-art">
                      {img && <img src={img} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                      <span className={`vl-status ${node.maintenance ? 'is-off' : ''}`}>
                        <span className="vl-live-dot" /> {node.maintenance ? 'Maintenance' : 'Online'}
                      </span>
                    </div>
                    <div className="p-5">
                      <div className="flex items-center gap-3">
                        <CountryFlag node={node} />
                        <div>
                          <div className="text-[15px] font-semibold text-white">{locationName(node)}</div>
                          <div className="text-xs text-zinc-400">{locationSubtitle(node)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-4">
                        <span className="vl-tag">Free servers</span>
                        <span className="vl-tag">AMD 4.3GHz</span>
                        {node.region_label && <span className="vl-tag">{node.region_label}</span>}
                      </div>
                      {load !== null && (
                        <div className="mt-4">
                          <div className="flex justify-between text-[11px] text-zinc-500 mb-1.5">
                            <span>Capacity used</span><span>{load}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400" style={{ width: `${Math.max(load, 3)}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Stats + economy */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-24">
        <div className="vl-stats">
          {[
            [`${stats.utilization_pct}%`, 'resources utilised'],
            [Number(stats.total_users).toLocaleString(), 'registered accounts'],
            [Number(stats.active_servers).toLocaleString(), 'servers running'],
            ['100%', 'free to use, for everyone'],
          ].map(([value, label]) => (
            <div key={label} className="vl-stat">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">{value}</div>
              <div className="text-xs sm:text-sm text-zinc-400 mt-2">{label}</div>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-5 mt-5">
          <div className="vl-card-soft">
            <div className="vl-icon-badge is-amber"><Coins className="w-5 h-5" /></div>
            <h3 className="text-lg font-semibold text-white mt-5 mb-2">Renewals & free Credits</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Free servers are allocated in {defaults.renewal_hours}-hour blocks and renewed for {defaults.renewal_cost} Credits — earned free via
              Daily Rewards, the AFK page, ShortLinks and Referrals. If a renewal expires your server is stopped, never deleted.
            </p>
          </div>
          <div className="vl-card-soft">
            <div className="vl-icon-badge is-violet"><Sparkles className="w-5 h-5" /></div>
            <h3 className="text-lg font-semibold text-white mt-5 mb-2">Realistic sizing</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Every free account starts with {defaults.ram_gb} GB RAM and {defaults.disk_gb} GB NVMe storage, and single servers can scale up to{' '}
              {defaults.max_ram_gb} GB RAM, {defaults.max_disk_gb} GB disk and {defaults.cpu_pct}% CPU.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 grid lg:grid-cols-[1fr_1.6fr] gap-12">
          <div>
            <div className="vl-eyebrow">FAQ</div>
            <h2 className="vl-h2">Questions,<br /><span className="vl-gradient-text">answered.</span></h2>
            <p className="mt-4 text-[15px] text-zinc-400 leading-relaxed max-w-sm">
              Can’t find what you’re looking for? Our community and staff are on Discord.
            </p>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="vl-btn-secondary mt-6 inline-flex">
              <MessageCircle className="w-4 h-4" /> Ask on Discord
            </a>
          </div>
          <div className="space-y-3">
            {FAQS.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={item.q} className={`vl-faq ${isOpen ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : i)}
                    className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left text-[15px] font-semibold text-white"
                  >
                    <span>{item.q}</span>
                    <span className="vl-faq-icon"><Plus className="w-4 h-4" /></span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 -mt-1 text-sm text-zinc-400 leading-relaxed">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-24">
        <div className="vl-cta">
          <div className="vl-grid-overlay" />
          <div className="relative">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.05]">
              Your server is
              <br />
              <span className="vl-gradient-text">one click away.</span>
            </h2>
            <p className="mt-4 text-zinc-300/90 max-w-md">Sign up, pick a game and be online in minutes. No card required.</p>
          </div>
          <div className="relative flex flex-col sm:flex-row gap-3">
            <Link to={ctaLink} className="vl-btn-primary vl-btn-lg">
              {ctaLabel} <ArrowRight className="w-4 h-4" />
            </Link>
            <a href={panelUrl} target="_blank" rel="noreferrer" className="vl-btn-secondary vl-btn-lg">
              Game panel
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#08090e]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] gap-10">
          <div>
            <img src="/volyxhost-logo.svg" alt="VolyxHost" className="h-8 w-auto" />
            <p className="text-sm text-zinc-500 mt-4 max-w-xs leading-relaxed">
              Free game server hosting on high-clock AMD hardware. Built for players by developers.
            </p>
          </div>
          <div>
            <div className="vl-footer-head">Product</div>
            <Link to={ctaLink} className="vl-footer-link">Dashboard</Link>
            <a href={panelUrl} target="_blank" rel="noreferrer" className="vl-footer-link">Game panel</a>
            <a href="#features" className="vl-footer-link">Features</a>
          </div>
          <div>
            <div className="vl-footer-head">Support</div>
            <a href={discordUrl} target="_blank" rel="noreferrer" className="vl-footer-link">Discord</a>
            <Link to="/status" className="vl-footer-link">Service status</Link>
            <a href="#faq" className="vl-footer-link">FAQ</a>
          </div>
          <div>
            <div className="vl-footer-head">Legal</div>
            <Link to="/tos" className="vl-footer-link">Terms of Service</Link>
            <Link to="/policy" className="vl-footer-link">Privacy Policy</Link>
          </div>
        </div>
        <div className="border-t border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <span>© {new Date().getFullYear()} VolyxHost Free Panel. All rights reserved.</span>
            <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-400" /> All systems free, forever.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
