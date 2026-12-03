import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, Search, CheckCircle2, Box } from 'lucide-react';
import { api, fmtGiB } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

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
  const [catalog, setCatalog] = useState({ nodes: [], eggs: [], ceilings: { max_ram_mb: 16384, max_cpu_pct: 200, max_disk_mb: 30720 } });
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedEggId, setSelectedEggId] = useState(null);
  const [category, setCategory] = useState('All Categories');
  const [eggSearch, setEggSearch] = useState('');

  const [ramGb, setRamGb] = useState(4);
  const [cpuPct, setCpuPct] = useState(200);
  const [diskGb, setDiskGb] = useState(10);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/servers/catalog')
      .then((d) => {
        setCatalog(d);
        const firstActive = (d.nodes || []).find((n) => !n.maintenance);
        if (firstActive) setSelectedNodeId(firstActive.ptero_node_id);
        if ((d.eggs || []).length > 0) setSelectedEggId(d.eggs[0].ptero_egg_id);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const usage = user?.usage || { ram_mb: 0, cpu_pct: 0, disk_mb: 0, slots: 0 };
  const availRamGb = Math.max(0, ((user?.ram_mb || 0) - usage.ram_mb) / 1024);
  const availCpuPct = Math.max(0, (user?.cpu_pct || 0) - usage.cpu_pct);
  const availDiskGb = Math.max(0, ((user?.disk_mb || 0) - usage.disk_mb) / 1024);

  useEffect(() => {
    if (user) {
      setRamGb(Math.min(4, Math.max(0.5, Math.floor(availRamGb * 2) / 2)));
      setCpuPct(Math.min(200, Math.max(50, availCpuPct)));
      setDiskGb(Math.min(10, Math.max(1, Math.floor(availDiskGb))));
    }
  }, [user?.id]);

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

  const useMax = () => {
    const maxRam = Math.min(availRamGb, (catalog.ceilings?.max_ram_mb || 16384) / 1024);
    const maxCpu = Math.min(availCpuPct, catalog.ceilings?.max_cpu_pct || 200);
    const maxDisk = Math.min(availDiskGb, (catalog.ceilings?.max_disk_mb || 30720) / 1024);
    setRamGb(Number(maxRam.toFixed(2)));
    setCpuPct(Math.round(maxCpu));
    setDiskGb(Number(maxDisk.toFixed(2)));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter a Server Name at the top');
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
          ram_mb: Math.round(Number(ramGb) * 1024),
          cpu_pct: Math.round(Number(cpuPct)),
          disk_mb: Math.round(Number(diskGb) * 1024),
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
    <div className="space-y-6">
      <Link to="/servers" className="vx-btn-outline text-xs py-2 inline-flex items-center gap-1.5">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to server list
      </Link>

      {/* 3-Step Indicator */}
      <div className="flex items-center justify-center gap-3 sm:gap-6 py-2">
        {[
          [1, 'Location'],
          [2, 'Server Image'],
          [3, 'Resources'],
        ].map(([num, label], idx) => (
          <React.Fragment key={num}>
            <button
              type="button"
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
        <label className="block text-xs font-medium text-zinc-300 mb-1.5">Server Name</label>
        <input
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
        <div className="vx-card p-10 text-center text-sm text-zinc-400">Loading locations &amp; images from fp.volyxhost.com...</div>
      ) : (
        <form onSubmit={handleCreate}>
          {step === 1 && (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-zinc-300">Location</div>
              {catalog.nodes.length === 0 ? (
                <div className="vx-card p-6 text-xs text-amber-300">
                  No nodes synced yet. An admin needs to add the fp.volyxhost.com API key and click <strong>Sync Panel</strong> in Admin → Panel &amp; Nodes.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {catalog.nodes.map((node) => {
                    const selected = selectedNodeId === node.ptero_node_id;
                    const disabled = Boolean(node.maintenance);
                    return (
                      <button
                        type="button"
                        key={node.ptero_node_id}
                        disabled={disabled}
                        onClick={() => setSelectedNodeId(node.ptero_node_id)}
                        className={`text-left p-4 rounded-xl border transition relative ${
                          disabled
                            ? 'bg-white/[0.02] border-white/5 opacity-60 cursor-not-allowed'
                            : selected
                            ? 'bg-white/[0.08] border-white/60 ring-1 ring-white/30'
                            : 'bg-[#101217] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{FLAG[node.country_code] || '🌐'}</span>
                            <div>
                              <div className="text-sm font-bold text-white">{node.display_name || node.location_short}</div>
                              <div className="text-[11px] text-zinc-400">{node.subtitle || node.location_long}</div>
                            </div>
                          </div>
                          {disabled ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              MAINTENANCE
                            </span>
                          ) : (
                            <Info className="w-4 h-4 text-zinc-500" />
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
                    className="vx-input text-xs pl-8 py-2"
                    placeholder="Search images..."
                    value={eggSearch}
                    onChange={(e) => setEggSearch(e.target.value)}
                  />
                </div>
              </div>

              {filteredEggs.length === 0 ? (
                <div className="vx-card p-6 text-xs text-amber-300">
                  No server images synced yet. Sync eggs from Admin → Panel &amp; Nodes.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredEggs.map((egg) => {
                    const selected = selectedEggId === egg.ptero_egg_id;
                    return (
                      <button
                        type="button"
                        key={egg.ptero_egg_id}
                        onClick={() => setSelectedEggId(egg.ptero_egg_id)}
                        className={`text-left p-4 rounded-xl border transition flex items-start gap-3 ${
                          selected
                            ? 'bg-white/[0.08] border-white/60 ring-1 ring-white/30'
                            : 'bg-[#101217] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-lg bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center shrink-0">
                          <Box className="w-4 h-4 text-indigo-300" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-white truncate">{egg.name}</div>
                          <div className="text-[11px] text-zinc-400">{egg.nest_name} · {egg.category}</div>
                        </div>
                        {selected && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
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
                  Next: Resources
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="grid lg:grid-cols-3 gap-4">
                {/* Assign resources */}
                <div className="vx-card p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white">Assign resources</h3>
                  <div>
                    <label className="block text-xs text-zinc-300 mb-1">RAM (GB)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      className="vx-input text-sm"
                      value={ramGb}
                      onChange={(e) => setRamGb(Number(e.target.value))}
                    />
                    <div className="text-[11px] text-zinc-500 mt-1">Available: {availRamGb.toFixed(2)} GB</div>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-300 mb-1">CPU (%)</label>
                    <input
                      type="number"
                      step="25"
                      min="50"
                      className="vx-input text-sm"
                      value={cpuPct}
                      onChange={(e) => setCpuPct(Number(e.target.value))}
                    />
                    <div className="text-[11px] text-zinc-500 mt-1">Available: {availCpuPct}%</div>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-300 mb-1">Disk (GB)</label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      className="vx-input text-sm"
                      value={diskGb}
                      onChange={(e) => setDiskGb(Number(e.target.value))}
                    />
                    <div className="text-[11px] text-zinc-500 mt-1">Available: {availDiskGb.toFixed(2)} GB</div>
                  </div>
                  <button type="button" onClick={useMax} className="vx-btn-outline w-full text-xs py-2">
                    Use max resources
                  </button>
                </div>

                {/* Available on your account */}
                <div className="vx-card p-5 space-y-3 h-fit">
                  <h3 className="text-sm font-bold text-white">Available on your account</h3>
                  <div className="flex justify-between text-xs py-2 border-b border-white/5">
                    <span className="text-zinc-400">RAM</span>
                    <span className="font-semibold text-white">{availRamGb.toFixed(2)} GB</span>
                  </div>
                  <div className="flex justify-between text-xs py-2 border-b border-white/5">
                    <span className="text-zinc-400">CPU</span>
                    <span className="font-semibold text-white">{availCpuPct}%</span>
                  </div>
                  <div className="flex justify-between text-xs py-2">
                    <span className="text-zinc-400">Disk</span>
                    <span className="font-semibold text-white">{availDiskGb.toFixed(2)} GB</span>
                  </div>
                </div>

                {/* After creating this server */}
                <div className="vx-card p-5 space-y-3 h-fit">
                  <h3 className="text-sm font-bold text-white">After creating this server</h3>
                  <div className="flex justify-between text-xs py-2 border-b border-white/5">
                    <span className="text-zinc-400">RAM remaining</span>
                    <span className="font-semibold text-white">{Math.max(0, availRamGb - Number(ramGb || 0)).toFixed(2)} GB</span>
                  </div>
                  <div className="flex justify-between text-xs py-2 border-b border-white/5">
                    <span className="text-zinc-400">CPU remaining</span>
                    <span className="font-semibold text-white">{Math.max(0, availCpuPct - Number(cpuPct || 0))}%</span>
                  </div>
                  <div className="flex justify-between text-xs py-2">
                    <span className="text-zinc-400">Disk remaining</span>
                    <span className="font-semibold text-white">{Math.max(0, availDiskGb - Number(diskGb || 0)).toFixed(2)} GB</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between">
                <button type="button" onClick={() => setStep(2)} className="vx-btn-outline text-xs py-2.5 px-5">
                  Back
                </button>
                <button type="submit" disabled={busy} className="vx-btn-primary text-xs py-2.5 px-8">
                  {busy ? 'Creating on fp.volyxhost.com...' : 'Create'}
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
