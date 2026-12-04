import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Search, Check, Cpu, MemoryStick, HardDrive, Coins, Clock,
  RefreshCw, MapPin, Gamepad2, Package, Server, AlertTriangle, Wallet, Loader2,
} from 'lucide-react';
import { api, fmtGiB } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { gameImage, locationImage, locationName, locationSubtitle, CountryFlag } from '../components/ServerArtwork.jsx';

const STEPS = [
  [1, 'Location', MapPin],
  [2, 'Software', Gamepad2],
  [3, 'Plan', Package],
];

function PingBadge({ ping }) {
  let label = 'Measuring…';
  let tone = 'is-pending';
  if (ping) {
    if (ping.ms === null || ping.ms === undefined) {
      label = 'Unreachable';
      tone = 'is-bad';
    } else {
      label = `${ping.ms} ms`;
      tone = ping.ms < 90 ? 'is-good' : ping.ms < 180 ? 'is-mid' : 'is-bad';
    }
  }
  return (
    <span className={`vx-ping-tag ${tone}`} title="Live latency from your connection">
      <span className="vx-ping-dot" />
      <span>{label}</span>
    </span>
  );
}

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
        const eggs = d.eggs || [];
        if (eggs.length > 0) {
          const preferred = eggs.find((e) => /paper/i.test(e.name))
            || eggs.find((e) => /minecraft/i.test(`${e.name} ${e.nest_name} ${e.category}`))
            || eggs[0];
          setSelectedEggId(preferred.ptero_egg_id);
        }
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
      if (category !== 'All Categories' && (e.category || 'Game Servers') !== category) return false;
      if (eggSearch.trim()) {
        const q = eggSearch.toLowerCase();
        return e.name.toLowerCase().includes(q) || (e.nest_name || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [catalog.eggs, category, eggSearch]);

  const selectedNode = (catalog.nodes || []).find((n) => n.ptero_node_id === selectedNodeId) || null;
  const selectedEgg = (catalog.eggs || []).find((e) => e.ptero_egg_id === selectedEggId) || null;
  const selectedPlan = (catalog.plans || []).find((p) => p.id === selectedPlanId) || null;
  const userCoins = Number(user?.credits || 0);
  const afterCoins = selectedPlan ? userCoins - Number(selectedPlan.create_cost || 0) : userCoins;
  const estHours = selectedPlan && selectedPlan.hourly_cost > 0 && afterCoins > 0
    ? Math.floor(afterCoins / selectedPlan.hourly_cost)
    : null;
  const runtimeLabel = estHours === null
    ? null
    : estHours >= 48 ? `~${Math.floor(estHours / 24)} days` : `~${estHours} hours`;

  const stepValue = {
    1: selectedNode ? locationName(selectedNode) : null,
    2: selectedEgg ? selectedEgg.name : null,
    3: selectedPlan ? selectedPlan.name : null,
  };

  const canCreate = Boolean(name.trim() && selectedNodeId && selectedEggId && selectedPlan && afterCoins >= 0 && !busy);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Give your server a name first.');
      document.getElementById('server-name')?.focus();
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

  const goStep = (n) => {
    setStep(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="vc-create">
      {/* Heading */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
        <div>
          <Link to="/servers" className="vc-back">
            <ArrowLeft className="w-3.5 h-3.5" /> Servers
          </Link>
          <h1 className="vc-title">Create your server</h1>
          <p className="text-sm text-[#a3a3a3] mt-1.5">Choose a region, pick your game and you’re live in under a minute.</p>
        </div>
        <div className="vc-balance">
          <Wallet className="w-4 h-4 text-[#eac971]" />
          <div>
            <div className="text-[10px] uppercase tracking-[0.14em] text-[#8a8a8a] font-semibold">Balance</div>
            <div className="text-sm font-semibold text-[#ededed] tabular-nums">{userCoins.toFixed(2)} Coins</div>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <ol className="vc-stepper mb-7">
        {STEPS.map(([num, label, Icon]) => {
          const state = step === num ? 'is-current' : step > num ? 'is-done' : '';
          return (
            <li key={num} className="flex-1 min-w-0">
              <button type="button" onClick={() => goStep(num)} className={`vc-step ${state}`} aria-current={step === num ? 'step' : undefined}>
                <span className="vc-step-icon">
                  {step > num ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </span>
                <span className="min-w-0 text-left">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a8a8a]">Step {num}</span>
                  <span className="block text-sm font-semibold text-[#ededed] truncate">{label}</span>
                  <span className="hidden sm:block text-[11px] text-[#a3a3a3] truncate">{stepValue[num] || 'Not selected'}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {loading ? (
        <div className="vc-panel p-12 flex flex-col items-center gap-3 text-sm text-[#a3a3a3]">
          <Loader2 className="w-6 h-6 animate-spin text-[#eac971]" />
          Loading locations, software & plans…
        </div>
      ) : (
        <form onSubmit={handleCreate} className="grid xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          <div className="min-w-0 space-y-6">
            {/* Name */}
            <div className="vc-panel vc-name">
              <span className="vc-name-icon"><Server className="w-5 h-5" /></span>
              <div className="flex-1 min-w-0">
                <label htmlFor="server-name" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a8a8a] mb-1">Server name</label>
                <input
                  id="server-name"
                  autoComplete="off"
                  type="text"
                  maxLength={60}
                  className="vc-name-input"
                  placeholder="my-awesome-server"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#ea5a50]/10 border border-[#ea5a50]/30 text-[13px] text-[#f3a29b]">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[#ea5a50]" /> {error}
              </div>
            )}

            {step === 1 && (
              <section className="space-y-5">
                <div className="vc-section-head">
                  <div>
                    <h2>Choose your region</h2>
                    <p>Keep your server close to your players for the lowest latency.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => measurePings(catalog.nodes)}
                    disabled={pinging}
                    className="vc-chip-btn"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${pinging ? 'animate-spin' : ''}`} />
                    {pinging ? 'Pinging…' : 'Refresh ping'}
                  </button>
                </div>

                {catalog.nodes.length === 0 ? (
                  <div className="vc-panel p-6 text-sm text-[#eac971]">
                    No nodes synced yet. An admin needs to sync nodes in Admin → Panel &amp; Nodes.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                    {catalog.nodes.map((node) => {
                      const selected = selectedNodeId === node.ptero_node_id;
                      const disabled = Boolean(node.maintenance);
                      const img = locationImage(node);
                      const maxSlots = node.max_slots || node.total_allocations || 50;
                      const used = node.used_slots || 0;
                      const pct = Math.min(100, Math.round((used / maxSlots) * 100));
                      return (
                        <button
                          type="button"
                          key={node.ptero_node_id}
                          aria-pressed={selected}
                          disabled={disabled}
                          onClick={() => setSelectedNodeId(node.ptero_node_id)}
                          className="vc-select-card"
                        >
                          <div className="vc-card-art">
                            {img && <img src={img} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                            <PingBadge ping={pings[node.ptero_node_id]} />
                            <span className="vc-check">{selected ? <Check className="w-3.5 h-3.5" /> : null}</span>
                          </div>
                          <div className="p-5 pt-0 -mt-6 relative">
                            <div className="flex items-center gap-3">
                              <CountryFlag node={node} />
                              <div className="min-w-0">
                                <div className="text-[15px] font-semibold text-[#ededed] truncate">{locationName(node)}</div>
                                <div className="text-[11px] text-[#a3a3a3] truncate">{locationSubtitle(node)}</div>
                              </div>
                              {disabled && <span className="ml-auto vc-badge is-amber">MAINTENANCE</span>}
                            </div>
                            <div className="flex flex-wrap gap-1.5 mt-4">
                              <span className="vc-tag">{node.region_label || node.location_short || 'Region'}</span>
                              <span className="vc-tag">{node.name}</span>
                            </div>
                            <div className="mt-4">
                              <div className="flex justify-between text-[11px] mb-1.5">
                                <span className={disabled ? 'text-[#ea5a50]' : 'text-[#a3a3a3]'}>
                                  {disabled ? 'Unavailable — under maintenance' : `${used}/${maxSlots} slots used`}
                                </span>
                                {!disabled && <span className="text-[#5fbf6e]">{node.free_allocations} ports free</span>}
                              </div>
                              <div className="vc-meter"><span style={{ width: `${Math.max(pct, 2)}%` }} /></div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-end">
                  <button type="button" disabled={!selectedNodeId} onClick={() => goStep(2)} className="vc-btn-primary">
                    Continue to software <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}

            {step === 2 && (
              <section className="space-y-5">
                <div className="vc-section-head">
                  <div>
                    <h2>Pick your server software</h2>
                    <p>Real games, your world — one click to install.</p>
                  </div>
                  <span className="text-xs text-[#8a8a8a]">{filteredEggs.length} available</span>
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="vc-tabs">
                    {categories.map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setCategory(cat)}
                        className={category === cat ? 'is-active' : ''}
                      >
                        {cat === 'All Categories' ? 'All' : cat}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full lg:w-72">
                    <Search className="w-4 h-4 text-[#8a8a8a] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      className="vc-search"
                      aria-label="Search server software"
                      placeholder="Search games or software…"
                      value={eggSearch}
                      onChange={(e) => setEggSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                  {filteredEggs.map((egg) => {
                    const selected = selectedEggId === egg.ptero_egg_id;
                    const img = gameImage(egg);
                    return (
                      <button
                        type="button"
                        key={egg.ptero_egg_id}
                        aria-pressed={selected}
                        onClick={() => setSelectedEggId(egg.ptero_egg_id)}
                        className="vc-select-card vc-game"
                      >
                        <div className="vc-card-art is-game">
                          {img ? (
                            <img src={img} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                          ) : (
                            <span className="vc-game-initial">{egg.name.slice(0, 1)}</span>
                          )}
                          <span className="vc-check">{selected ? <Check className="w-3.5 h-3.5" /> : null}</span>
                          <span className="vc-game-cat">{egg.category || 'Game Servers'}</span>
                        </div>
                        <div className="px-4 pb-4 -mt-3 relative">
                          <div className="text-sm font-semibold text-[#ededed] truncate">{egg.name}</div>
                          <div className="text-[11px] text-[#a3a3a3] truncate mt-0.5">{egg.nest_name}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {filteredEggs.length === 0 && (
                  <div className="vc-panel p-10 text-center text-sm text-[#a3a3a3]">No software matches your search. Try a different name or category.</div>
                )}

                <div className="flex justify-between">
                  <button type="button" onClick={() => goStep(1)} className="vc-btn-ghost">
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button type="button" disabled={!selectedEggId} onClick={() => goStep(3)} className="vc-btn-primary">
                    Continue to plans <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}

            {step === 3 && (
              <section className="space-y-5">
                <div className="vc-section-head">
                  <div>
                    <h2>Select a plan</h2>
                    <p>Pay once to create, then a small hourly Coin burn while it runs.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 min-[87.5rem]:grid-cols-3 gap-4">
                  {(catalog.plans || []).map((plan) => {
                    const selected = selectedPlanId === plan.id;
                    const canAfford = userCoins >= plan.create_cost;
                    const featured = plan.badge === 'POPULAR';
                    return (
                      <button
                        type="button"
                        key={plan.id}
                        aria-pressed={selected}
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`vc-plan ${featured ? 'is-featured' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-semibold text-[#ededed]">{plan.name}</span>
                          {plan.badge ? (
                            <span className="vc-badge is-gold">{plan.badge}</span>
                          ) : (
                            <span className="vc-check is-inline">{selected ? <Check className="w-3.5 h-3.5" /> : null}</span>
                          )}
                        </div>
                        {plan.description && <p className="text-xs text-[#a3a3a3] mt-2 leading-relaxed">{plan.description}</p>}

                        <div className="mt-5 flex items-baseline gap-1.5">
                          <span className="text-3xl font-semibold tracking-tight text-[#ededed] tabular-nums">{plan.hourly_cost}</span>
                          <span className="text-sm text-[#a3a3a3]">Coins / hour</span>
                        </div>
                        <div className={`text-xs mt-1 ${canAfford ? 'text-[#8a8a8a]' : 'text-[#ea5a50]'}`}>
                          + {plan.create_cost} Coins to create{!canAfford && ' · not enough Coins'}
                        </div>

                        <ul className="mt-5 space-y-2.5 text-[13px]">
                          <li className="vc-spec"><MemoryStick className="w-4 h-4 text-[#eac971]" /> <span className="font-semibold text-[#ededed]">{fmtGiB(plan.ram_mb)} GB</span> RAM</li>
                          <li className="vc-spec"><Cpu className="w-4 h-4 text-[#6fa8f2]" /> <span className="font-semibold text-[#ededed]">{(plan.cpu_pct / 100).toFixed(1)} vCore</span> ({plan.cpu_pct}%)</li>
                          <li className="vc-spec"><HardDrive className="w-4 h-4 text-[#eac971]" /> <span className="font-semibold text-[#ededed]">{fmtGiB(plan.disk_mb)} GB</span> NVMe</li>
                        </ul>

                        <div className={`vc-plan-cta ${selected ? 'is-selected' : ''}`}>
                          {selected ? (<><Check className="w-4 h-4" /> Selected</>) : 'Select plan'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-between">
                  <button type="button" onClick={() => goStep(2)} className="vc-btn-ghost">
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Summary */}
          <aside className="vc-summary xl:sticky xl:top-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#eac971] mb-4">Order summary</div>
            <div className="text-lg font-semibold text-[#ededed] truncate">{name.trim() || 'Unnamed server'}</div>

            <div className="mt-5 space-y-3">
              <button type="button" onClick={() => goStep(1)} className="vc-sum-row">
                <MapPin className="w-4 h-4 text-[#8a8a8a]" />
                <span className="text-[#a3a3a3]">Location</span>
                <span className="ml-auto text-[#ededed] font-medium truncate">{selectedNode ? locationName(selectedNode) : '—'}</span>
              </button>
              <button type="button" onClick={() => goStep(2)} className="vc-sum-row">
                <Gamepad2 className="w-4 h-4 text-[#8a8a8a]" />
                <span className="text-[#a3a3a3]">Software</span>
                <span className="ml-auto text-[#ededed] font-medium truncate">{selectedEgg ? selectedEgg.name : '—'}</span>
              </button>
              <button type="button" onClick={() => goStep(3)} className="vc-sum-row">
                <Package className="w-4 h-4 text-[#8a8a8a]" />
                <span className="text-[#a3a3a3]">Plan</span>
                <span className="ml-auto text-[#ededed] font-medium truncate">{selectedPlan ? selectedPlan.name : '—'}</span>
              </button>
            </div>

            {selectedPlan && (
              <div className="grid grid-cols-3 gap-2 mt-4">
                {[
                  ['RAM', `${fmtGiB(selectedPlan.ram_mb)} GB`],
                  ['CPU', `${selectedPlan.cpu_pct}%`],
                  ['Disk', `${fmtGiB(selectedPlan.disk_mb)} GB`],
                ].map(([k, v]) => (
                  <div key={k} className="vc-sum-spec">
                    <div className="text-[10px] uppercase tracking-wider text-[#8a8a8a]">{k}</div>
                    <div className="text-[13px] font-semibold text-[#ededed] mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="vc-divider" />

            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between"><dt className="text-[#a3a3a3]">Your balance</dt><dd className="text-[#ededed] tabular-nums">{userCoins.toFixed(2)}</dd></div>
              <div className="flex justify-between"><dt className="text-[#a3a3a3]">Creation cost</dt><dd className="text-[#eac971] tabular-nums">−{selectedPlan?.create_cost || 0}</dd></div>
              <div className="flex justify-between"><dt className="text-[#a3a3a3] flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Hourly burn</dt><dd className="text-[#ededed] tabular-nums">{selectedPlan?.hourly_cost || 0} / hr</dd></div>
            </dl>

            <div className="vc-divider" />

            <div className="flex items-end justify-between">
              <div>
                <div className="text-[11px] text-[#8a8a8a]">Balance after create</div>
                <div className={`text-2xl font-semibold tabular-nums ${afterCoins >= 0 ? 'text-[#ededed]' : 'text-[#ea5a50]'}`}>
                  {afterCoins.toFixed(2)}
                </div>
              </div>
              {runtimeLabel && <div className="text-xs text-[#5fbf6e] pb-1">Runs {runtimeLabel}</div>}
            </div>

            <button type="submit" disabled={!canCreate} className="vc-btn-primary w-full mt-5 py-3.5">
              {busy ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Creating on fp.volyxhost.com…</>
              ) : afterCoins < 0 ? (
                'Not enough Coins'
              ) : (
                <><Coins className="w-4 h-4" /> Create server · {selectedPlan?.create_cost || 0} Coins</>
              )}
            </button>
            {!name.trim() && <p className="text-[11px] text-[#8a8a8a] text-center mt-2.5">Enter a server name to continue.</p>}
            {afterCoins < 0 && (
              <Link to="/afk" className="block text-[12px] text-[#eac971] hover:text-[#fad77b] text-center mt-2.5">Earn free Coins →</Link>
            )}
          </aside>
        </form>
      )}
    </div>
  );
}
