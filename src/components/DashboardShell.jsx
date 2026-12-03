import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Home, Server, KeyRound, LifeBuoy, Wrench, Wallet, Clock, Link2, Users,
  MessageSquare, ShoppingBag, Shield, Bell, LogOut, ChevronDown, Globe, Coins, ExternalLink, Menu, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';

export default function DashboardShell({ children }) {
  const { user, notifications, panelUrl, refreshMe, logout } = useAuth();
  const navigate = useNavigate();
  const [servers, setServers] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api('/api/servers').then((d) => setServers(d.servers || [])).catch(() => {});
  }, [user?.usage?.slots]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = async () => {
    setShowNotif((v) => !v);
    setShowUserMenu(false);
    if (unreadCount > 0) {
      await api('/api/auth/notifications/read', { method: 'POST' }).catch(() => {});
      refreshMe();
    }
  };

  const navItemClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white hover:bg-white/5'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Top User + Notification Row */}
      <div className="p-3 border-b border-white/10 flex items-center justify-between gap-2 relative">
        <button
          type="button"
          onClick={markRead}
          className="relative p-2 rounded-lg hover:bg-white/10 text-zinc-300"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => { setShowUserMenu((v) => !v); setShowNotif(false); }}
          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 flex-1 min-w-0 text-left"
        >
          <div className="w-7 h-7 rounded-full bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-xs font-bold text-indigo-300 shrink-0">
            {(user?.username || 'U').slice(0, 2).toUpperCase()}
          </div>
          <span className="text-sm font-medium text-white truncate">{user?.username}</span>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 ml-auto shrink-0" />
        </button>

        {showNotif && (
          <div className="absolute left-3 right-3 top-14 z-40 vx-card p-3 shadow-2xl max-h-72 overflow-y-auto">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Notifications</div>
            {notifications.length === 0 ? (
              <div className="text-xs text-zinc-500 py-2">No notifications yet.</div>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div key={n.id} className="p-2 rounded-lg bg-white/5 border border-white/5">
                    <div className="text-xs font-semibold text-white">{n.title}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">{n.body}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {showUserMenu && (
          <div className="absolute left-3 right-3 top-14 z-40 vx-card p-2 shadow-2xl space-y-1">
            <div className="px-2.5 py-1.5 text-xs text-zinc-400 truncate border-b border-white/10">{user?.email}</div>
            <Link to="/profile" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm text-zinc-200 hover:bg-white/10">
              <KeyRound className="w-4 h-4" /> Credentials
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" onClick={() => setShowUserMenu(false)} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm text-amber-300 hover:bg-white/10">
                <Shield className="w-4 h-4" /> Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={async () => { await logout(); navigate('/auth'); }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm text-rose-400 hover:bg-white/10"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        )}
      </div>

      {/* Manage a server quick selector */}
      <div className="p-3 border-b border-white/10">
        <div className="text-xs font-semibold text-zinc-200">Manage a server</div>
        <div className="text-[11px] text-zinc-500 mb-2">Select one of your servers below.</div>
        <select
          className="vx-input text-xs py-1.5"
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) {
              window.open(`${panelUrl.replace(/\/+$/, '')}/server/${e.target.value}`, '_blank');
              e.target.value = '';
            }
          }}
        >
          <option value="" disabled>Select a server...</option>
          {servers.map((s) => (
            <option key={s.id} value={s.ptero_identifier || ''}>
              {s.name} ({s.ip_address}:{s.port})
            </option>
          ))}
        </select>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        <div>
          <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navItemClass}>
            <Home className="w-4 h-4" /> Home
          </NavLink>
        </div>

        <div>
          <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">HOSTING</div>
          <div className="space-y-1">
            <NavLink to="/servers" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Server className="w-4 h-4" /> Servers
            </NavLink>
            <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <KeyRound className="w-4 h-4" /> Credentials
            </NavLink>
            <NavLink to="/tickets" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <LifeBuoy className="w-4 h-4" /> Support
            </NavLink>
            <NavLink to="/crash-helper" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Wrench className="w-4 h-4" /> Crash Helper
            </NavLink>
          </div>
        </div>

        <div>
          <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">ECONOMY</div>
          <div className="space-y-1">
            <NavLink to="/wallet" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Wallet className="w-4 h-4" /> Wallet
            </NavLink>
            <NavLink to="/afk" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Clock className="w-4 h-4" /> AFK Page
            </NavLink>
            <NavLink to="/shortlinks" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Link2 className="w-4 h-4" /> ShortLinks
            </NavLink>
            <NavLink to="/referrals" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Users className="w-4 h-4" /> Referrals
            </NavLink>
            <NavLink to="/chatearn" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <MessageSquare className="w-4 h-4" /> Chat &amp; Earn
            </NavLink>
            <NavLink to="/store" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <ShoppingBag className="w-4 h-4" /> Store
            </NavLink>
          </div>
        </div>

        {user?.role === 'admin' && (
          <div>
            <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-amber-400/80 uppercase">ADMIN</div>
            <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navItemClass}>
              <Shield className="w-4 h-4 text-amber-400" /> Admin Panel
            </NavLink>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-white/10 text-[11px] text-zinc-500">
        <div className="font-semibold text-zinc-300">VolyxHost Free Panel</div>
        <div>© 2026 VolyxHost Hosting</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090a0d] text-zinc-100 flex flex-col">
      {/* Top Navbar */}
      <header className="h-14 border-b border-white/10 bg-[#0c0e13]/95 backdrop-blur sticky top-0 z-30 px-4 flex items-center justify-between">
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

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-300">
            🇬🇧 EN
          </span>
          <Link to="/" className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-200 hover:bg-white/10">
            <Globe className="w-3.5 h-3.5" /> Website
          </Link>
          <a
            href={panelUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-200 hover:bg-white/10"
          >
            Panel <ExternalLink className="w-3 h-3" />
          </a>
          <Link
            to="/wallet"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/15 text-xs font-semibold text-white hover:bg-white/10"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            {Number(user?.credits || 0).toFixed(2)} Credits
          </Link>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0 border-r border-white/10 bg-[#0b0d12]">
          <div className="sticky top-14 h-[calc(100vh-3.5rem)]">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 top-14 z-40 flex">
            <div className="w-64 bg-[#0b0d12] border-r border-white/10 h-full">{sidebarContent}</div>
            <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
