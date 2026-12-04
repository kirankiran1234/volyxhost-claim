import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, CheckCircle2, Cpu, MemoryStick, HardDrive, Coins, Clock, RefreshCw } from 'lucide-react';
import { api, fmtGiB } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { GameArtwork, LocationArtwork, locationName, locationSubtitle, CountryFlag } from '../components/ServerArtwork.jsx';

const FLAG = {
  IN: '🇮🇳',
  SG: '🇸🇬',
  DE: '🇩🇪',
  GB: '🇬🇧',
  US: '🇺🇸',
  AU: '🇦🇺',
};

export default function CreateServerPage() {
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [catalog, setCatalog] = useState({ nodes: [], eggs: [], plans: [] });
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedEggId, setSelectedEggId] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [category, setCategory] = useState('All Categories');
  const [eggSearch, setEggSearch] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pings, setPings] = useState({});
  const [pinging, setPinging] = useState(false);

  const measurePings = useCallback(async (nodes) => {
    if (!nodes?.length) return;
    setPinging(true);
    let hostRtt = 25;
    try {
      await fetch(`/api/public/ping?w=${Date.now()}`, { cache: 'no-store' });
      const t0 = performance.now();
      await fetch(`/api/public/ping?t=${Date.now()}`, { cache: 'no-store' });
      hostRtt = Math.max(2, Math.round(performance.now() - t0));
    } catch {}

    let serverPings = {};
    try {
      const res = await api('/api/servers/ping');
      serverPings = res.pings || {};
    } catch {}

    const out = {};
    await Promise.all(
      nodes.map(async (node) => {
        const sp = serverPings[node.ptero_node_id];
        let directMs = null;
        if (node.fqdn) {
          try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 1600);
            await fetch(`https://${node.fqdn}:8080/`, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
            const t0 = performance.now();
            await fetch(`https://${node.fqdn}:8080/`, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
            directMs = Math.max(1, Math.round(performance.now() - t0));
            clearTimeout(timer);
          } catch {
            directMs = null;
          }
        }
        if (directMs !== null) {
          out[node.ptero_node_id] = { ms: directMs, reachable: true };
        } else if (sp && sp.ms !== null) {
          out[node.ptero_node_id] = { ms: Math.round(hostRtt + sp.ms), reachable: true };
        } else {
          out[node.ptero_node_id] = { ms: null, reachable: false };
        }
      })
    );
    setPings(out);
    setPinging(false);
  }, []);

  useEffect(() => {
    api('/api/servers/catalog')
      .then((d) => {
        setCatalog(d);
        const firstActive = (d.nodes || []).find((n) => !n.maintenance);
        if (firstActive) setSelectedNodeId(firstActive.ptero_node_id);
        if ((d.eggs || []).length > 0) setSelectedEggId(d.eggs[0].ptero_egg_id);
        if ((d.plans || []).length > 0) {
          const pop = d.plans.find((p) => p.badge === 'POPULAR') || d.plans[0];
          setSelectedPlanId(pop.id);
        }
        measurePings(d.nodes || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [measurePings]);

  const categories = useMemo(() => {
    const set = new Set((catalog.eggs || []).map((e) => e.category || 'Game Servers'));
    return ['All Categories', ...Array.from(set)];
  }, [catalog.eggs]);

  const filteredEggs = useMemo(() => {
    return (catalog.eggs || []).filter((e) => {
      if (category !== 'All Categories' && e.category !== category) return false;
      if (eggSearch.trim()) {
        const q = eggSearch.toLowerCase();
        return e.name.toLowerCase().includes(q) || (e.nest_name || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [catalog.eggs, category, eggSearch]);

  const selectedPlan = (catalog.plans || []).find((p) => p.id === selectedPlanId) || null;
  const userCoins = Number(user?.credits || 0);
  const afterCoins = selectedPlan ? userCoins - Number(selectedPlan.create_cost || 0) : userCoins;
  const estHours = selectedPlan && selectedPlan.hourly_cost > 0 && afterCoins > 0
    ? Math.floor(afterCoins / selectedPlan.hourly_cost)
    : null;

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter a Server Name at the top');
      return;
    }
    if (!selectedPlanId) {
      setError('Please select a server plan');
      return;
    }
    setBusy(true);
    try {
      await api('/api/servers', {
        method: 'POST',
        body: {
          name: name.trim(),
          node_id: selectedNodeId,
          egg_id: selectedEggId,
          plan_id: selectedPlanId,
        },
      });
      await refreshMe();
      navigate('/servers');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="vx-create space-y-6">
      <Link to="/servers" className="vx-btn-outline text-xs py-2 inline-flex items-center gap-1.5">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to server list
      </Link>

      <div className="vx-page-heading">
        <div>
          <span className="vx-eyebrow">YOUR NEXT ADVENTURE</span>
          <h1>Create your server</h1>
          <p>Choose a region, pick your game, and make it yours.</p>
        </div>
        <span className="vx-step-count">STEP {step} / 3</span>
      </div>

      {/* 3-Step Indicator */}
      <div className="vx-steps flex items-center justify-center gap-3 sm:gap-6 py-2">
        {[
          [1, 'Location'],
          [2, 'Server Image'],
          [3, 'Select Plan'],
        ].map(([num, label], idx) => (
          <React.Fragment key={num}>
            <button
              type="button"
              aria-current={step === num ? 'step' : undefined}
              onClick={() => setStep(num)}
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold"
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center border text-xs ${
                  step === num
                    ? 'bg-white text-black border-white'
                    : step > num
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-white/5 text-zinc-400 border-white/15'
                }`}
              >
                {num}
              </span>
              <span className={step === num ? 'text-white' : 'text-zinc-400'}>{label}</span>
            </button>
            {idx < 2 && <div className="w-8 sm:w-16 h-px bg-white/15" />}
          </React.Fragment>
        ))}
      </div>

      {/* Server Name Input */}
      <div>
        <label htmlFor="server-name" className="block text-xs font-medium text-zinc-300 mb-1.5">Server name</label>
        <input
          id="server-name"
          autoComplete="off"
          type="text"
          className="vx-input text-sm"
          placeholder="my-awesome-server"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="vx-card p-10 text-center text-sm text-zinc-400">Loading locations, images &amp; plans...</div>
      ) : (
        <form onSubmit={handleCreate}>
          {step === 1 && (
            <div className="space-y-4">
              <div className="vx-section-heading">
                <div>
                  <h2>Choose your region</h2>
                  <p>Keep your server close to your players.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => measurePings(catalog.nodes)}
                    disabled={pinging}
                    className="vx-btn-outline text-[11px] py-1 px-2.5 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3 h-3 ${pinging ? 'animate-spin' : ''}`} />
                    {pinging ? 'Pinging...' : 'Refresh ping'}
                  </button>
                  <span className="text-[11px] text-zinc-400">{catalog.nodes.length} locations</span>
                </div>
              </div>
              {catalog.nodes.length === 0 ? (
                <div className="vx-card p-6 text-xs text-amber-300">
                  No nodes synced yet. An admin needs to sync nodes in Admin → Panel &amp; Nodes.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {catalog.nodes.map((node) => {
                    const selected = selectedNodeId === node.ptero_node_id;
                    const disabled = Boolean(node.maintenance);
                    return (
                      <button
                        type="button"
                        key={node.ptero_node_id}
                        aria-pressed={selected}
                        disabled={disabled}
                        onClick={() => setSelectedNodeId(node.ptero_node_id)}
                        className={`vx-location-card text-left p-4 rounded-xl border transition relative ${
                          disabled
                            ? 'bg-white/[0.02] border-white/5 opacity-60 cursor-not-allowed'
                            : selected
                            ? 'bg-indigo-500/10 border-indigo-400/60 ring-1 ring-indigo-400/40'
                            : 'bg-[#10121a] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <LocationArtwork node={node} ping={pings[node.ptero_node_id]} />
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex items-center gap-3">
                            <CountryFlag node={node} />
                            <div>
                              <div className="text-sm font-bold text-white">{locationName(node)}</div>
                              <div className="text-[11px] text-zinc-400">{locationSubtitle(node)}</div>
                            </div>
                          </div>
                          {disabled ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              MAINTENANCE
                            </span>
                          ) : (
                            selected ? <CheckCircle2 className="w-5 h-5 text-violet-300" /> : <span className="vx-radio" />
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400 space-y-1">
                          <div>🌐 {node.region_label || node.location_short}</div>
                          <div>🖥️ {node.name}</div>
                          <div className={disabled ? 'text-rose-400' : 'text-emerald-400'}>
                            {disabled
                              ? 'Unavailable — under maintenance'
                              : `${node.used_slots || 0}/${node.max_slots || node.total_allocations || 50} slots used · ${node.free_allocations} ports free`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={!selectedNodeId}
                  onClick={() => setStep(2)}
                  className="vx-btn-primary text-xs py-2.5 px-6"
                >
                  Next: Server Image
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="vx-section-heading">
                <div>
                  <h2>Pick your server software</h2>
                  <p>Real games. Your world. Ready to launch.</p>
                </div>
                <span>{filteredEggs.length} available</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                        category === cat
                          ? 'bg-white text-black border-white'
                          : 'bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    className="vx-input vx-search text-xs pl-8 py-2"
                    aria-label="Search server software"
                    placeholder="Search games or software..."
                    value={eggSearch}
                    onChange={(e) => setEggSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredEggs.map((egg) => {
                  const selected = selectedEggId === egg.ptero_egg_id;
                  return (
                    <button
                      type="button"
                      key={egg.ptero_egg_id}
                      aria-pressed={selected}
                      onClick={() => setSelectedEggId(egg.ptero_egg_id)}
                      className={`vx-game-card text-left p-4 rounded-xl border transition flex items-start gap-3 ${
                        selected
                          ? 'bg-indigo-500/10 border-indigo-400/60 ring-1 ring-indigo-400/40'
                          : 'bg-[#10121a] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <GameArtwork egg={egg} />
                      <div className="vx-game-copy min-w-0 flex-1">
                        <div className="text-sm font-semibold text-white truncate">{egg.name}</div>
                        <div className="text-[11px] text-zinc-400">{egg.nest_name} · {egg.category}</div>
                      </div>
                      <span className="vx-game-selection">
                        {selected ? <CheckCircle2 className="w-5 h-5" /> : <span className="vx-radio" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              {filteredEggs.length === 0 && (
                <div className="vx-card p-8 text-center text-zinc-400">No software matches your search. Try a different name or category.</div>
              )}

              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(1)} className="vx-btn-outline text-xs py-2.5 px-5">
                  Back
                </button>
                <button
                  type="button"
                  disabled={!selectedEggId}
                  onClick={() => setStep(3)}
                  className="vx-btn-primary text-xs py-2.5 px-6"
                >
                  Next: Select Plan
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(catalog.plans || []).map((plan) => {
                  const selected = selectedPlanId === plan.id;
                  const canAfford = userCoins >= plan.create_cost;
                  return (
                    <button
                      type="button"
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`text-left p-5 rounded-2xl border transition flex flex-col justify-between gap-4 ${
                        selected
                          ? 'bg-gradient-to-b from-indigo-500/15 to-violet-500/5 border-indigo-400/70 ring-1 ring-indigo-400/40'
                          : 'bg-[#10121a] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-base font-bold text-white">{plan.name}</span>
                          {plan.badge && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        {plan.description && (
                          <p className="text-xs text-zinc-400 mb-4 leading-relaxed">{plan.description}</p>
                        )}
                        <div className="space-y-2 text-xs text-zinc-200">
                          <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                            <span className="text-zinc-400 flex items-center gap-1.5"><MemoryStick className="w-3.5 h-3.5 text-indigo-400" /> RAM</span>
                            <span className="font-semibold">{fmtGiB(plan.ram_mb)} GB</span>
                          </div>
                          <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                            <span className="text-zinc-400 flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-emerald-400" /> CPU</span>
                            <span className="font-semibold">{(plan.cpu_pct / 100).toFixed(1)} Core(s) ({plan.cpu_pct}%)</span>
                          </div>
                          <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                            <span className="text-zinc-400 flex items-center gap-1.5"><HardDrive className="w-3.5 h-3.5 text-amber-400" /> Disk</span>
                            <span className="font-semibold">{fmtGiB(plan.disk_mb)} GB NVMe</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400 flex items-center gap-1"><Coins className="w-3.5 h-3.5 text-amber-400" /> Create Cost</span>
                          <span className={`font-bold ${canAfford ? 'text-white' : 'text-rose-400'}`}>{plan.create_cost} Coins</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400 flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-indigo-400" /> Hourly Billing</span>
                          <span className="font-bold text-amber-300">{plan.hourly_cost} Coins / hr</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedPlan && (
                <div className="vx-card p-5 grid sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <div className="text-zinc-400">Your Balance</div>
                    <div className="text-base font-bold text-white mt-0.5">{userCoins.toFixed(2)} Coins</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Creation Cost ({selectedPlan.name})</div>
                    <div className="text-base font-bold text-amber-300 mt-0.5">-{selectedPlan.create_cost} Coins</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Balance After Create</div>
                    <div className={`text-base font-bold mt-0.5 ${afterCoins >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {afterCoins.toFixed(2)} Coins
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Hourly Burn / Runtime</div>
                    <div className="text-base font-bold text-white mt-0.5">
                      {selectedPlan.hourly_cost} Coins/hr {estHours !== null ? `(~${estHours}h)` : ''}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-between">
                <button type="button" onClick={() => setStep(2)} className="vx-btn-outline text-xs py-2.5 px-5">
                  Back
                </button>
                <button type="submit" disabled={busy || !selectedPlan || afterCoins < 0} className="vx-btn-primary text-xs py-2.5 px-8">
                  {busy ? 'Creating on fp.volyxhost.com...' : afterCoins < 0 ? 'Not enough Coins' : `Create Server (${selectedPlan?.create_cost || 0} Coins)`}
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
