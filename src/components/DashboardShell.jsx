import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home, Server, KeyRound, LifeBuoy, Wrench, Wallet, Clock, Link2, Users,
  MessageSquare, ShoppingBag, Shield, Bell, LogOut, ChevronDown, Globe, Coins,
  ExternalLink, Menu, X, PlusCircle, Flame
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';
import { AdSlot, GlobalAds } from './Ads.jsx';

export default function DashboardShell({ children }) {
  const { user, notifications, panelUrl, refreshMe, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const showAds = !pathname.startsWith('/admin');
  const [servers, setServers] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api('/api/servers').then((d) => setServers(d.servers || [])).catch(() => {});
  }, [user?.usage?.slots, user?.credits]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const hourlyBurn = servers
    .filter((s) => s.status === 'active')
    .reduce((acc, s) => acc + Number(s.hourly_cost || 0), 0);

  const markRead = async () => {
    setShowNotif((v) => !v);
    setShowUserMenu(false);
    if (unreadCount > 0) {
      await api('/api/auth/notifications/read', { method: 'POST' }).catch(() => {});
      refreshMe();
    }
  };

  const navItemClass = ({ isActive }) =>
    `group flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
      isActive
        ? 'bg-[#1e1e1e] text-[#ededed] border border-[#2c2c2c] shadow-[inset_2px_0_0_#eac971]'
        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#141414]">
      {/* Quick Server Selector & Deploy Button */}
      <div className="p-3 border-b border-white/[0.07] space-y-2.5">
        <Link
          to="/server/new"
          onClick={() => setMobileOpen(false)}
          className="w-full py-2 px-3 rounded-xl bg-[#eac971] hover:bg-[#fad77b] text-[#1b1709] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <PlusCircle className="w-3.5 h-3.5" /> Create New Server
        </Link>

        <div>
          <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1 px-0.5">
            <span className="font-medium text-zinc-300">Quick Panel Jump</span>
            <span>{servers.length} active</span>
          </div>
          <select
            className="vx-input text-xs py-1.5 bg-[#1a1a1a]"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                window.open(`${panelUrl.replace(/\/+$/, '')}/server/${e.target.value}`, '_blank');
                e.target.value = '';
              }
            }}
          >
            <option value="" disabled>Open server console...</option>
            {servers.map((s) => (
              <option key={s.id} value={s.ptero_identifier || ''}>
                {s.name} ({s.ip_address}:{s.port})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        <div className="space-y-1">
          <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navItemClass}>
            <Home className="w-4 h-4 shrink-0" /> Home
          </NavLink>
        </div>

        <div>
          <div className="px-3 mb-1.5 text-[10px] font-bold tracking-[0.14em] text-zinc-500 uppercase">HOSTING</div>
          <div className="space-y-0.5">
            <NavLink to="/servers" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Server className="w-4 h-4 shrink-0" /> Servers
            </NavLink>
            <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <KeyRound className="w-4 h-4 shrink-0" /> Credentials
            </NavLink>
            <NavLink to="/tickets" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <LifeBuoy className="w-4 h-4 shrink-0" /> Support
            </NavLink>
            <NavLink to="/crash-helper" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Wrench className="w-4 h-4 shrink-0" /> Crash Helper
            </NavLink>
          </div>
        </div>

        <div>
          <div className="px-3 mb-1.5 text-[10px] font-bold tracking-[0.14em] text-zinc-500 uppercase">ECONOMY</div>
          <div className="space-y-0.5">
            <NavLink to="/wallet" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Wallet className="w-4 h-4 shrink-0" /> Wallet
            </NavLink>
            <NavLink to="/afk" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Clock className="w-4 h-4 shrink-0" /> AFK Page
            </NavLink>
            <NavLink to="/shortlinks" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Link2 className="w-4 h-4 shrink-0" /> ShortLinks
            </NavLink>
            <NavLink to="/referrals" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Users className="w-4 h-4 shrink-0" /> Referrals
            </NavLink>
            <NavLink to="/chatearn" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <MessageSquare className="w-4 h-4 shrink-0" /> Chat &amp; Earn
            </NavLink>
            <NavLink to="/store" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <ShoppingBag className="w-4 h-4 shrink-0" /> Store
            </NavLink>
          </div>
        </div>

        {user?.role === 'admin' && (
          <div>
            <div className="px-3 mb-1.5 text-[10px] font-bold tracking-[0.14em] text-amber-400/80 uppercase">ADMIN</div>
            <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Shield className="w-4 h-4 text-amber-400 shrink-0" /> Admin Panel
            </NavLink>
          </div>
        )}
      </nav>

      {/* Bottom User & Burn Rate Card */}
      <div className="p-3 border-t border-white/[0.07] bg-black/25 space-y-2 relative">
        {hourlyBurn > 0 && (
          <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-between text-[11px]">
            <span className="text-amber-200/80 flex items-center gap-1"><Flame className="w-3 h-3 text-amber-400" /> Hourly burn</span>
            <span className="font-bold text-amber-300">{hourlyBurn} Coins/hr</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { setShowUserMenu((v) => !v); setShowNotif(false); }}
            className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-white/[0.05] flex-1 min-w-0 text-left transition"
          >
            <div className="w-8 h-8 rounded-xl bg-[#1e1e1e] border border-[#333] flex items-center justify-center text-xs font-semibold text-[#eac971] shrink-0">
              {(user?.username || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{user?.username}</div>
              <div className="text-[10px] text-zinc-400 uppercase tracking-wider">{user?.role === 'admin' ? 'Administrator' : 'Free Member'}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={async () => { await logout(); navigate('/auth'); }}
            className="p-2 rounded-xl hover:bg-rose-500/15 text-zinc-400 hover:text-rose-400 transition"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {showUserMenu && (
          <div className="absolute left-3 right-3 bottom-16 z-40 vx-card p-2 shadow-2xl space-y-1">
            <div className="px-2.5 py-1.5 text-[11px] text-zinc-400 truncate border-b border-white/10">{user?.email}</div>
            <Link to="/profile" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-zinc-200 hover:bg-white/10">
              <KeyRound className="w-3.5 h-3.5" /> Credentials
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-amber-300 hover:bg-white/10">
                <Shield className="w-3.5 h-3.5" /> Admin Panel
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="vx-dashboard min-h-screen bg-[#121212] text-zinc-100 flex flex-col">
      {/* Top Navbar */}
      <header className="h-14 border-b border-white/[0.08] bg-[#121212]/95 backdrop-blur-md sticky top-0 z-30 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-zinc-300"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link to="/dashboard" className="flex items-center gap-2">
            <img src="/volyxhost-logo.svg" alt="VolyxHost Free Panel" className="h-8 w-auto" />
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 relative">
          <button
            type="button"
            onClick={markRead}
            className="relative p-2 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] text-zinc-300 transition"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="absolute right-0 top-12 w-80 z-50 vx-card p-3 shadow-2xl max-h-80 overflow-y-auto">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Notifications</div>
              {notifications.length === 0 ? (
                <div className="text-xs text-zinc-500 py-2">No notifications yet.</div>
              ) : (
                <div className="space-y-2">
                  {notifications.map((n) => (
                    <div key={n.id} className="p-2.5 rounded-lg bg-white/5 border border-white/5">
                      <div className="text-xs font-semibold text-white">{n.title}</div>
                      <div className="text-xs text-zinc-400 mt-0.5">{n.body}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <Link to="/" className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-zinc-200 hover:bg-white/[0.09] transition">
            <Globe className="w-3.5 h-3.5 text-zinc-400" /> Website
          </Link>
          <a
            href={panelUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-zinc-200 hover:bg-white/[0.09] transition"
          >
            Panel <ExternalLink className="w-3 h-3 text-zinc-400" />
          </a>
          <Link
            to="/wallet"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#eac971]/10 border border-[#eac971]/35 text-xs font-semibold text-[#eac971] hover:border-[#eac971]/60 transition"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            {Number(user?.credits || 0).toFixed(2)} Coins
          </Link>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-white/[0.08]">
          <div className="sticky top-14 h-[calc(100vh-3.5rem)]">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 top-14 z-40 flex">
            <div className="w-64 border-r border-white/10 h-full">{sidebarContent}</div>
            <div className="flex-1 bg-black/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <GlobalAds allowed={showAds} />
          {showAds && <AdSlot key={`top-${pathname}`} slot="banner_top" className="mb-6" />}
          {children}
          {showAds && <AdSlot key={`bottom-${pathname}`} slot="banner_bottom" className="mt-8" />}
          {showAds && <AdSlot key={`native-${pathname}`} slot="native" className="mt-8" />}
        </main>
      </div>
    </div>
  );
}
