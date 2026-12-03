import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api } from '../api.js';

export function TosPage() {
  return (
    <div className="min-h-screen bg-[#090a0d] text-zinc-200 max-w-3xl mx-auto px-4 py-12 space-y-6">
      <Link to="/" className="vx-btn-outline text-xs inline-flex items-center gap-1.5"><ArrowLeft className="w-3.5 h-3.5" /> Back</Link>
      <h1 className="text-3xl font-extrabold text-white">Terms of Service</h1>
      <div className="vx-card p-6 space-y-4 text-sm text-zinc-300 leading-relaxed">
        <p>VolyxHost Free Panel provides free game and application server hosting for fair community use.</p>
        <p>Abusive workloads (crypto mining, DDoS/scanning scripts, malware, or multi-account farming) will result in immediate suspension.</p>
        <p>Free servers require renewal every 48 hours using Credits earned on the platform. Unrenewed servers are stopped automatically and may be reclaimed after extended inactivity.</p>
      </div>
    </div>
  );
}

export function PolicyPage() {
  return (
    <div className="min-h-screen bg-[#090a0d] text-zinc-200 max-w-3xl mx-auto px-4 py-12 space-y-6">
      <Link to="/" className="vx-btn-outline text-xs inline-flex items-center gap-1.5"><ArrowLeft className="w-3.5 h-3.5" /> Back</Link>
      <h1 className="text-3xl font-extrabold text-white">Privacy Policy</h1>
      <div className="vx-card p-6 space-y-4 text-sm text-zinc-300 leading-relaxed">
        <p>We store only your email, username, encrypted password hash, and server/economy state required to operate your account and sync with fp.volyxhost.com.</p>
        <p>Session cookies are strictly necessary for authentication and security.</p>
      </div>
    </div>
  );
}

export function StatusPage() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api('/api/public/overview').then(setData).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#090a0d] text-zinc-200 max-w-4xl mx-auto px-4 py-12 space-y-6">
      <Link to="/" className="vx-btn-outline text-xs inline-flex items-center gap-1.5"><ArrowLeft className="w-3.5 h-3.5" /> Back</Link>
      <h1 className="text-3xl font-extrabold text-white">Service Status</h1>
      <div className="vx-card p-5 flex items-center justify-between">
        <div>
          <div className="text-sm font-bold text-white">VolyxHost Free Panel ({data?.site?.panel_url || 'https://fp.volyxhost.com'})</div>
          <div className="text-xs text-zinc-400">API &amp; Node Synchronization</div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
          <CheckCircle2 className="w-4 h-4" /> Operational
        </span>
      </div>
      <div className="space-y-3">
        {(data?.nodes || []).map((n) => (
          <div key={n.ptero_node_id} className="vx-card p-4 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold text-white">{n.display_name || n.name} ({n.name})</div>
              <div className="text-zinc-400">{n.subtitle || n.fqdn}</div>
            </div>
            {n.maintenance ? (
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold"><AlertTriangle className="w-3.5 h-3.5" /> Maintenance</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold"><CheckCircle2 className="w-3.5 h-3.5" /> Online</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
