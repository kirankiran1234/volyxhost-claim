import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Coins, Ticket, Clock, Link2, Users, Copy, ShoppingBag, MessageSquare, CheckCircle2 } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export function WalletPage() {
  const { user, refreshMe } = useAuth();
  const [summary, setSummary] = useState(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => api('/api/economy/summary').then(setSummary).catch(() => {});
  useEffect(() => { load(); }, []);

  const redeem = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      const res = await api('/api/economy/coupons/redeem', { method: 'POST', body: { code } });
      setCode('');
      await Promise.all([load(), refreshMe()]);
      setMsg(`Redeemed +${res.credits} Credits!`);
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">WALLET</h1>
        <p className="text-sm text-zinc-400">Your Credits balance, promo code redemptions, and transaction ledger.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="vx-card p-6 flex items-center justify-between">
          <div>
            <div className="text-xs text-zinc-400 uppercase tracking-wider">Available Balance</div>
            <div className="text-3xl font-extrabold text-white mt-1">{Number(user?.credits || 0).toFixed(2)} Credits</div>
          </div>
          <Coins className="w-10 h-10 text-amber-400" />
        </div>

        <form onSubmit={redeem} className="vx-card p-6 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
            <Ticket className="w-4 h-4 text-indigo-400" /> Redeem Promo Code
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              className="vx-input text-xs uppercase"
              placeholder="ENTER CODE"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button type="submit" className="vx-btn-primary text-xs px-5">Redeem</button>
          </div>
          {msg && <div className="text-xs text-indigo-300">{msg}</div>}
        </form>
      </div>

      <div className="vx-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-300">
          Transaction History
        </div>
        <div className="divide-y divide-white/5">
          {(summary?.transactions || []).length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">No transactions yet.</div>
          ) : (
            summary.transactions.map((t) => (
              <div key={t.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-medium text-white">{t.description}</div>
                  <div className="text-zinc-500">{t.type} · {t.created_at}</div>
                </div>
                <span className={`font-bold ${t.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {t.amount >= 0 ? `+${t.amount}` : t.amount} Credits
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AfkPage() {
  const { refreshMe } = useAuth();
  const [summary, setSummary] = useState(null);
  const [active, setActive] = useState(true);
  const [seconds, setSeconds] = useState(60);
  const [sessionEarned, setSessionEarned] = useState(0);
  const [statusMsg, setStatusMsg] = useState('AFK timer active — keep this tab open to earn Credits.');

  useEffect(() => {
    api('/api/economy/summary').then(setSummary).catch(() => {});
  }, []);

  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          api('/api/economy/afk/tick', { method: 'POST' })
            .then((res) => {
              setSessionEarned((s) => s + res.earned);
              setStatusMsg(`Credited +${res.earned} Credits (${res.afk_today_mins}/${res.afk_daily_limit_mins} mins today).`);
              refreshMe();
            })
            .catch((err) => setStatusMsg(err.message));
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [active, refreshMe]);

  const eco = summary?.economy || { afk_credits_per_min: 5, afk_daily_limit_mins: 180, afk_today_mins: 0 };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-white">AFK PAGE</h1>
        <p className="text-sm text-zinc-400">Earn {eco.afk_credits_per_min} Credits every minute while keeping this page open.</p>
      </div>

      <div className="vx-card p-8 text-center space-y-5">
        <Clock className="w-12 h-12 text-indigo-400 mx-auto" />
        <div className="text-5xl font-extrabold font-mono text-white">{seconds}s</div>
        <div className="text-xs text-zinc-300">{statusMsg}</div>

        <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-zinc-400">Rate</div>
            <div className="font-bold text-white mt-0.5">{eco.afk_credits_per_min} / min</div>
          </div>
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-zinc-400">Session Earned</div>
            <div className="font-bold text-emerald-400 mt-0.5">+{sessionEarned}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-zinc-400">Daily Limit</div>
            <div className="font-bold text-white mt-0.5">{eco.afk_today_mins} / {eco.afk_daily_limit_mins}m</div>
          </div>
        </div>

        <button type="button" onClick={() => setActive((v) => !v)} className="vx-btn-outline text-xs py-2 px-5">
          {active ? 'Pause AFK Timer' : 'Resume AFK Timer'}
        </button>
      </div>
    </div>
  );
}

export function ShortLinksPage() {
  const { token: verifyToken } = useParams();
  const navigate = useNavigate();
  const { refreshMe } = useAuth();
  const [summary, setSummary] = useState(null);
  const [msg, setMsg] = useState('');
  const [countdown, setCountdown] = useState(10);

  const load = () => api('/api/economy/summary').then(setSummary).catch(() => {});
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!verifyToken) return undefined;
    setCountdown(10);
    const t = setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [verifyToken]);

  const startLink = async (providerId) => {
    setMsg('');
    try {
      const res = await api('/api/economy/shortlinks/start', { method: 'POST', body: { provider_id: providerId } });
      if (res.external_url) {
        window.open(res.external_url, '_blank');
      } else {
        navigate(`/shortlinks/verify/${res.token}`);
      }
    } catch (err) {
      setMsg(err.message);
    }
  };

  const completeVerify = async () => {
    setMsg('');
    try {
      const res = await api('/api/economy/shortlinks/claim', { method: 'POST', body: { token: verifyToken } });
      await refreshMe();
      setMsg(`Credited +${res.reward} Credits!`);
      setTimeout(() => navigate('/shortlinks'), 1200);
    } catch (err) {
      setMsg(err.message);
    }
  };

  if (verifyToken) {
    return (
      <div className="max-w-lg mx-auto vx-card p-8 text-center space-y-4 mt-8">
        <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
        <h1 className="text-xl font-bold text-white">Verify ShortLink Reward</h1>
        <p className="text-xs text-zinc-400">
          {countdown > 0 ? `Please wait ${countdown} seconds before claiming...` : 'Ready! Click below to claim your Credits.'}
        </p>
        {msg && <div className="text-xs text-indigo-300">{msg}</div>}
        <button type="button" disabled={countdown > 0} onClick={completeVerify} className="vx-btn-primary text-xs py-2.5 px-6">
          {countdown > 0 ? `Wait ${countdown}s` : 'Claim Credits'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">SHORTLINKS</h1>
        <p className="text-sm text-zinc-400">Complete verified short links to earn Credits instantly.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-indigo-300">{msg}</div>}

      <div className="grid md:grid-cols-2 gap-4">
        {(summary?.providers || []).map((p) => (
          <div key={p.id} className="vx-card p-5 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Link2 className="w-4 h-4 text-indigo-400" /> {p.name}
              </div>
              <div className="text-xs text-emerald-400 font-semibold mt-1">+{p.reward_credits} Credits per link</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {p.claims_used}/{p.max_claims} claimed every {p.cooldown_hours}h
              </div>
            </div>
            <button
              type="button"
              disabled={p.claims_used >= p.max_claims}
              onClick={() => startLink(p.id)}
              className="vx-btn-primary text-xs py-2 px-4"
            >
              Generate Link
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReferralsPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api('/api/economy/summary').then(setSummary).catch(() => {});
  }, []);

  const siteUrl = (summary?.economy?.site_url || window.location.origin).replace(/\/+$/, '');
  const refUrl = `${siteUrl}/auth?ref=${user?.referral_code || ''}`;
  const bonus = summary?.economy?.referral_bonus_credits || 250;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">REFERRALS</h1>
        <p className="text-sm text-zinc-400">Invite friends and earn {bonus} Credits for every new registration.</p>
      </div>

      <div className="vx-card p-6 space-y-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Your Referral Link</div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input type="text" readOnly className="vx-input text-xs font-mono" value={refUrl} />
          <button
            type="button"
            onClick={() => { navigator.clipboard.writeText(refUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
            className="vx-btn-primary text-xs px-5 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy Link'}
          </button>
        </div>
      </div>

      <div className="vx-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-400" /> Invited Users ({summary?.referrals?.length || 0})
        </div>
        <div className="divide-y divide-white/5">
          {(summary?.referrals || []).length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">No referrals yet. Share your link to start earning!</div>
          ) : (
            summary.referrals.map((r) => (
              <div key={r.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <span className="font-medium text-white">{r.username}</span>
                <span className="text-zinc-500">{r.created_at}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ChatEarnPage() {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    api('/api/economy/summary').then(setSummary).catch(() => {});
  }, []);
  const discordUrl = summary?.economy?.discord_url || 'https://discord.gg/volyxhost';
  const reward = summary?.economy?.daily_reward_credits || 150;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-white">CHAT &amp; EARN</h1>
        <p className="text-sm text-zinc-400">Stay active in the VolyxHost Discord community and claim giveaways, promo codes &amp; rewards.</p>
      </div>
      <div className="vx-card p-6 space-y-4">
        <MessageSquare className="w-8 h-8 text-indigo-400" />
        <h2 className="text-base font-bold text-white">Discord Community Drops &amp; Events</h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Join our official Discord to get instant promo codes (redeemable in Wallet), daily reward reminders ({reward} Credits/day on Home), and community events.
        </p>
        <a href={discordUrl} target="_blank" rel="noreferrer" className="vx-btn-primary text-xs py-2.5 inline-block">
          Open VolyxHost Discord
        </a>
      </div>
    </div>
  );
}

export function StorePage() {
  const { user, refreshMe } = useAuth();
  const [summary, setSummary] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState('');

  const load = () => api('/api/economy/summary').then(setSummary).catch(() => {});
  useEffect(() => { load(); }, []);

  const buy = async (itemId) => {
    setBusyId(itemId);
    setMsg({ type: '', text: '' });
    try {
      const res = await api('/api/economy/store/buy', { method: 'POST', body: { item_id: itemId } });
      await Promise.all([load(), refreshMe()]);
      setMsg({ type: 'ok', text: `Purchased ${res.purchased}!` });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-white">STORE</h1>
          <p className="text-sm text-zinc-400">Spend Credits to permanently upgrade your account resources.</p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold">
          Balance: <span className="text-amber-300">{Number(user?.credits || 0).toFixed(2)} Credits</span>
        </div>
      </div>

      {msg.text && (
        <div className={`p-3 rounded-xl text-xs border ${
          msg.type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
        }`}>
          {msg.text}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(summary?.store_items || []).map((item) => (
          <div key={item.id} className="vx-card p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <ShoppingBag className="w-5 h-5 text-indigo-400" />
                <span className="text-xs font-bold text-amber-300">{item.price} Credits</span>
              </div>
              <div className="text-base font-bold text-white">{item.name}</div>
              <div className="text-xs text-zinc-400 mt-1">{item.desc}</div>
            </div>
            <button
              type="button"
              disabled={busyId === item.id || (user?.credits || 0) < item.price}
              onClick={() => buy(item.id)}
              className="vx-btn-primary text-xs py-2 w-full"
            >
              {busyId === item.id ? 'Purchasing...' : 'Purchase'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
