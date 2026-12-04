import { Router } from 'express';
import { db, getAllSettings, setSetting, addCredits } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import { testAndSyncCatalog } from '../ptero.js';
import { runHourlyBillingPass } from '../billing.js';
import { readAdConfig, writeAdConfig } from '../ads.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/dashboard', (req, res) => {
  const settings = getAllSettings();
  const maskedSettings = {
    ...settings,
    jwt_secret: undefined,
    panel_api_key_set: Boolean(settings.panel_api_key),
    panel_api_key: settings.panel_api_key ? `${settings.panel_api_key.slice(0, 8)}...${settings.panel_api_key.slice(-4)}` : '',
  };

  const users = db.prepare(`
    SELECT u.id, u.email, u.username, u.role, u.ptero_user_id, u.credits,
           u.ram_mb, u.cpu_pct, u.disk_mb, u.server_slots, u.backup_slots, u.allocation_slots, u.bypass_slots,
           u.suspended, u.ad_free, u.created_at,
           (SELECT COUNT(*) FROM servers s WHERE s.user_id = u.id AND s.status = 'active') AS server_count
    FROM users u ORDER BY u.id DESC
  `).all();

  const plans = db.prepare('SELECT * FROM plans ORDER BY sort_order ASC, id ASC').all();
  const nodes = db.prepare('SELECT * FROM nodes_cache ORDER BY ptero_node_id ASC').all();
  const eggs = db.prepare('SELECT * FROM eggs_cache ORDER BY category ASC, name ASC').all();
  const coupons = db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all();
  const shortlinks = db.prepare('SELECT * FROM shortlink_providers ORDER BY id ASC').all();
  const changelog = db.prepare('SELECT * FROM changelog ORDER BY id DESC').all();
  const tickets = db.prepare(`
    SELECT t.*, u.email AS user_email, u.username AS user_name
    FROM tickets t JOIN users u ON u.id = t.user_id
    ORDER BY t.updated_at DESC
  `).all().map((t) => ({
    ...t,
    messages: db.prepare(`
      SELECT m.*, u.username FROM ticket_messages m
      JOIN users u ON u.id = m.user_id
      WHERE m.ticket_id = ? ORDER BY m.id ASC
    `).all(t.id),
  }));
  const servers = db.prepare(`
    SELECT s.*, u.email AS owner_email, u.username AS owner_username
    FROM servers s JOIN users u ON u.id = s.user_id
    WHERE s.status != 'deleted'
    ORDER BY s.id DESC
  `).all();

  res.json({ settings: maskedSettings, ads: readAdConfig(), plans, users, nodes, eggs, coupons, shortlinks, changelog, tickets, servers });
});

router.post('/settings', (req, res) => {
  const allowed = [
    'site_name', 'site_subtitle', 'site_url', 'main_website_url', 'panel_url', 'discord_url',
    'starter_credits', 'starter_ram_mb', 'starter_cpu_pct', 'starter_disk_mb',
    'starter_server_slots', 'starter_backup_slots', 'starter_allocation_slots', 'starter_bypass_slots',
    'max_server_ram_mb', 'max_server_cpu_pct', 'max_server_disk_mb',
    'daily_reward_credits', 'afk_credits_per_min', 'afk_daily_limit_mins',
    'referral_bonus_credits', 'chatearn_daily_credits', 'renewal_hours', 'renewal_cost_credits',
    'store_price_ram_1gb', 'store_price_cpu_50', 'store_price_disk_5gb',
    'store_price_slot', 'store_price_backup', 'store_price_allocation', 'store_price_bypass', 'store_bypass_days',
  ];
  for (const key of allowed) {
    if (req.body[key] !== undefined) setSetting(key, req.body[key]);
  }
  if (typeof req.body.panel_api_key === 'string' && req.body.panel_api_key.trim() && !req.body.panel_api_key.includes('...')) {
    setSetting('panel_api_key', req.body.panel_api_key.trim());
  }
  res.json({ ok: true });
});

router.post('/ads', (req, res) => {
  try {
    writeAdConfig(req.body || {});
    res.json({ ok: true, ads: readAdConfig() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/ptero/sync', async (req, res) => {
  try {
    const panelUrl = req.body?.panel_url?.trim();
    const apiKey = req.body?.panel_api_key?.trim();
    if (panelUrl) setSetting('panel_url', panelUrl);
    if (apiKey && !apiKey.includes('...')) setSetting('panel_api_key', apiKey);
    const result = await testAndSyncCatalog();
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/nodes/:id', (req, res) => {
  const { enabled, maintenance, display_name, subtitle, country_code, region_label, max_slots } = req.body;
  db.prepare(`
    UPDATE nodes_cache SET
      enabled = COALESCE(?, enabled),
      maintenance = COALESCE(?, maintenance),
      display_name = COALESCE(?, display_name),
      subtitle = COALESCE(?, subtitle),
      country_code = COALESCE(?, country_code),
      region_label = COALESCE(?, region_label),
      max_slots = COALESCE(?, max_slots)
    WHERE ptero_node_id = ?
  `).run(
    enabled !== undefined ? (enabled ? 1 : 0) : null,
    maintenance !== undefined ? (maintenance ? 1 : 0) : null,
    display_name ?? null,
    subtitle ?? null,
    country_code ?? null,
    region_label ?? null,
    max_slots !== undefined ? Number(max_slots) : null,
    req.params.id
  );
  res.json({ ok: true });
});

router.patch('/eggs/:id', (req, res) => {
  const { enabled, category } = req.body;
  db.prepare(`
    UPDATE eggs_cache SET
      enabled = COALESCE(?, enabled),
      category = COALESCE(?, category)
    WHERE ptero_egg_id = ?
  `).run(
    enabled !== undefined ? (enabled ? 1 : 0) : null,
    category ?? null,
    req.params.id
  );
  res.json({ ok: true });
});

router.patch('/users/:id', (req, res) => {
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });

  const fields = ['ram_mb', 'cpu_pct', 'disk_mb', 'server_slots', 'backup_slots', 'allocation_slots', 'bypass_slots', 'suspended', 'ad_free'];
  const updates = {};
  for (const f of fields) {
    if (req.body[f] !== undefined) updates[f] = Number(req.body[f]);
  }
  if (req.body.role && ['user', 'admin'].includes(req.body.role)) {
    updates.role = req.body.role;
  }

  const tx = db.transaction(() => {
    for (const [k, v] of Object.entries(updates)) {
      db.prepare(`UPDATE users SET ${k} = ? WHERE id = ?`).run(v, target.id);
    }
    if (req.body.credits !== undefined && Number(req.body.credits) !== target.credits) {
      const diff = Number(req.body.credits) - target.credits;
      addCredits(target.id, diff, 'admin', 'Admin balance adjustment');
    }
  });
  tx();
  res.json({ ok: true });
});

router.post('/coupons', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const credits = Number(req.body?.credits);
  const maxUses = Number(req.body?.max_uses || 100);
  if (!code || credits <= 0) return res.status(400).json({ error: 'Valid code and positive credits required' });
  db.prepare('INSERT INTO coupons (code, credits, max_uses) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET credits = excluded.credits, max_uses = excluded.max_uses, enabled = 1')
    .run(code, credits, maxUses);
  res.json({ ok: true });
});

router.delete('/coupons/:code', (req, res) => {
  db.prepare('DELETE FROM coupons WHERE code = ?').run(req.params.code);
  res.json({ ok: true });
});

router.post('/shortlinks', (req, res) => {
  const { id, name, url_template, reward_credits, cooldown_hours, max_claims, enabled } = req.body;
  if (!name) return res.status(400).json({ error: 'Provider name required' });
  if (id) {
    db.prepare('UPDATE shortlink_providers SET name=?, url_template=?, reward_credits=?, cooldown_hours=?, max_claims=?, enabled=? WHERE id=?')
      .run(name, url_template || '', Number(reward_credits || 300), Number(cooldown_hours || 12), Number(max_claims || 24), enabled ? 1 : 0, id);
  } else {
    db.prepare('INSERT INTO shortlink_providers (name, url_template, reward_credits, cooldown_hours, max_claims, enabled) VALUES (?, ?, ?, ?, ?, 1)')
      .run(name, url_template || '', Number(reward_credits || 300), Number(cooldown_hours || 12), Number(max_claims || 24));
  }
  res.json({ ok: true });
});

router.delete('/shortlinks/:id', (req, res) => {
  db.prepare('DELETE FROM shortlink_providers WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/changelog', (req, res) => {
  const { icon, title, version, tag, body, date_label } = req.body;
  if (!title || !body) return res.status(400).json({ error: 'Title and body required' });
  db.prepare('INSERT INTO changelog (icon, title, version, tag, body, date_label) VALUES (?, ?, ?, ?, ?, ?)')
    .run(icon || '🚀', title, version || '', tag || 'FEATURE', body, date_label || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
  res.json({ ok: true });
});

router.delete('/changelog/:id', (req, res) => {
  db.prepare('DELETE FROM changelog WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/plans', (req, res) => {
  const { name, description, badge, ram_mb, cpu_pct, disk_mb, backup_slots, allocation_slots, create_cost, hourly_cost, sort_order, enabled } = req.body;
  if (!name || Number(ram_mb) < 256 || Number(cpu_pct) < 25 || Number(disk_mb) < 512) {
    return res.status(400).json({ error: 'Valid plan name, RAM, CPU, and Disk are required' });
  }
  const info = db.prepare(`
    INSERT INTO plans (name, description, badge, ram_mb, cpu_pct, disk_mb, backup_slots, allocation_slots, create_cost, hourly_cost, sort_order, enabled)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    String(name).trim(),
    String(description || '').trim(),
    String(badge || '').trim().toUpperCase(),
    Number(ram_mb),
    Number(cpu_pct),
    Number(disk_mb),
    Number(backup_slots || 0),
    Number(allocation_slots || 0),
    Number(create_cost || 0),
    Number(hourly_cost || 0),
    Number(sort_order || 0),
    enabled === false ? 0 : 1
  );
  res.json({ id: Number(info.lastInsertRowid) });
});

router.patch('/plans/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM plans WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Plan not found' });
  const p = { ...existing, ...req.body };
  db.prepare(`
    UPDATE plans SET
      name = ?, description = ?, badge = ?, ram_mb = ?, cpu_pct = ?, disk_mb = ?,
      backup_slots = ?, allocation_slots = ?, create_cost = ?, hourly_cost = ?, sort_order = ?, enabled = ?
    WHERE id = ?
  `).run(
    String(p.name).trim(),
    String(p.description || '').trim(),
    String(p.badge || '').trim().toUpperCase(),
    Number(p.ram_mb),
    Number(p.cpu_pct),
    Number(p.disk_mb),
    Number(p.backup_slots || 0),
    Number(p.allocation_slots || 0),
    Number(p.create_cost || 0),
    Number(p.hourly_cost || 0),
    Number(p.sort_order || 0),
    p.enabled ? 1 : 0,
    req.params.id
  );
  res.json({ ok: true });
});

router.delete('/plans/:id', (req, res) => {
  db.prepare('DELETE FROM plans WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/billing/run', async (req, res) => {
  try {
    const result = await runHourlyBillingPass();
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/tickets/:id/reply', (req, res) => {
  const message = String(req.body?.message || '').trim();
  const status = req.body?.status || 'answered';
  if (!message) return res.status(400).json({ error: 'Reply required' });
  const tx = db.transaction(() => {
    db.prepare('INSERT INTO ticket_messages (ticket_id, user_id, is_admin, message) VALUES (?, ?, 1, ?)').run(req.params.id, req.user.id, message);
    db.prepare("UPDATE tickets SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, req.params.id);
  });
  tx();
  res.json({ ok: true });
});

export default router;
