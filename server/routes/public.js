import { Router } from 'express';
import { db, getSetting } from '../db.js';
import { getOptionalUser } from '../auth.js';
import { adsForViewer } from '../ads.js';

const router = Router();

router.get('/ping', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, t: Date.now() });
});

router.get('/ads', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(adsForViewer(getOptionalUser(req)));
});

// Each ad box loads this page in an iframe, so ad scripts run on our own domain.
const BOX_SLOTS = new Set(['banner_top', 'banner_bottom', 'native']);
router.get('/ad-frame/:slot', (req, res) => {
  const slot = req.params.slot;
  if (!BOX_SLOTS.has(slot)) return res.status(404).end();
  const code = adsForViewer(getOptionalUser(req)).slots[slot] || '';
  const layout = req.query.c === '1' ? 'body{display:flex;justify-content:center}' : '';
  res.set('Cache-Control', 'no-store');
  res.type('html').send(
    '<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="dark">'
    + '<meta name="robots" content="noindex">'
    + `<style>:root{color-scheme:dark}html,body{margin:0;padding:0;background:transparent;color:#ededed;font-family:Outfit,Inter,system-ui,sans-serif;overflow:hidden}${layout}</style>`
    + `</head><body>${code}</body></html>`
  );
});

router.get('/overview', (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const activeServers = db.prepare("SELECT COUNT(*) AS c FROM servers WHERE status = 'active'").get().c;
  const nodes = db.prepare('SELECT ptero_node_id, name, display_name, subtitle, country_code, region_label, memory, memory_allocated, disk, disk_allocated, maintenance, enabled FROM nodes_cache WHERE enabled = 1').all();
  const locations = new Set(nodes.map((n) => n.country_code || n.location_short)).size;
  const changelog = db.prepare('SELECT * FROM changelog ORDER BY id DESC LIMIT 10').all();
  const plans = db.prepare('SELECT id, name, description, badge, ram_mb, cpu_pct, disk_mb, create_cost, hourly_cost FROM plans WHERE enabled = 1 ORDER BY sort_order ASC, id ASC').all();

  let memAllocated = 0;
  let memTotal = 0;
  for (const n of nodes) {
    memAllocated += n.memory_allocated || 0;
    memTotal += n.memory || 0;
  }
  const utilizationPct = memTotal > 0 ? Math.min(100, Math.round((memAllocated / memTotal) * 100)) : 0;

  res.json({
    site: {
      name: getSetting('site_name', 'VolyxHost'),
      subtitle: getSetting('site_subtitle', 'Free Panel'),
      site_url: getSetting('site_url', 'https://claim.volyxhost.com'),
      main_website_url: getSetting('main_website_url', 'https://volyxhost.com'),
      panel_url: getSetting('panel_url', 'https://fp.volyxhost.com'),
      discord_url: getSetting('discord_url', 'https://discord.gg/volyxhost'),
      panel_connected: Boolean(getSetting('panel_api_key', '').trim()),
    },
    defaults: {
      ram_gb: Math.round(Number(getSetting('starter_ram_mb', '4096')) / 1024),
      cpu_pct: Number(getSetting('starter_cpu_pct', '200')),
      disk_gb: Math.round(Number(getSetting('starter_disk_mb', '10240')) / 1024),
      max_ram_gb: Math.round(Number(getSetting('max_server_ram_mb', '16384')) / 1024),
      max_disk_gb: Math.round(Number(getSetting('max_server_disk_mb', '30720')) / 1024),
      renewal_hours: Number(getSetting('renewal_hours', '48')),
      renewal_cost: Number(getSetting('renewal_cost_credits', '500')),
      daily_reward: Number(getSetting('daily_reward_credits', '150')),
    },
    stats: {
      total_users: totalUsers,
      active_servers: activeServers,
      nodes_count: nodes.length,
      locations_count: locations,
      utilization_pct: utilizationPct,
      players_online: 0,
    },
    nodes,
    plans,
    changelog,
  });
});

export default router;
