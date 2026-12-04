import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const rawDb = new DatabaseSync(path.join(DATA_DIR, 'volyxclaim.db'));
rawDb.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

let txDepth = 0;
export const db = rawDb;
db.transaction = (fn) => (...args) => {
  const sp = `sp_${txDepth++}`;
  rawDb.exec(txDepth === 1 ? 'BEGIN IMMEDIATE' : `SAVEPOINT ${sp}`);
  try {
    const out = fn(...args);
    rawDb.exec(txDepth === 1 ? 'COMMIT' : `RELEASE SAVEPOINT ${sp}`);
    txDepth--;
    return out;
  } catch (err) {
    try {
      rawDb.exec(txDepth === 1 ? 'ROLLBACK' : `ROLLBACK TO SAVEPOINT ${sp}`);
      if (txDepth > 1) rawDb.exec(`RELEASE SAVEPOINT ${sp}`);
    } catch {}
    txDepth--;
    throw err;
  }
};

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    ptero_user_id INTEGER,
    ptero_username TEXT,
    credits REAL NOT NULL DEFAULT 0,
    ram_mb INTEGER NOT NULL DEFAULT 4096,
    cpu_pct INTEGER NOT NULL DEFAULT 200,
    disk_mb INTEGER NOT NULL DEFAULT 10240,
    server_slots INTEGER NOT NULL DEFAULT 2,
    backup_slots INTEGER NOT NULL DEFAULT 0,
    allocation_slots INTEGER NOT NULL DEFAULT 0,
    bypass_slots INTEGER NOT NULL DEFAULT 0,
    referral_code TEXT UNIQUE NOT NULL,
    referred_by INTEGER,
    last_daily_at TEXT,
    last_afk_at TEXT,
    afk_today_mins INTEGER NOT NULL DEFAULT 0,
    afk_today_date TEXT,
    suspended INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    badge TEXT DEFAULT '',
    ram_mb INTEGER NOT NULL,
    cpu_pct INTEGER NOT NULL,
    disk_mb INTEGER NOT NULL,
    backup_slots INTEGER NOT NULL DEFAULT 1,
    allocation_slots INTEGER NOT NULL DEFAULT 0,
    create_cost REAL NOT NULL DEFAULT 200,
    hourly_cost REAL NOT NULL DEFAULT 5,
    sort_order INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS servers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ptero_server_id INTEGER,
    ptero_identifier TEXT,
    ptero_uuid TEXT,
    allocation_id INTEGER,
    name TEXT NOT NULL,
    node_id INTEGER NOT NULL,
    node_name TEXT NOT NULL,
    location_id INTEGER NOT NULL,
    location_name TEXT NOT NULL,
    egg_id INTEGER NOT NULL,
    egg_name TEXT NOT NULL,
    nest_id INTEGER NOT NULL,
    plan_id INTEGER,
    plan_name TEXT DEFAULT 'Custom',
    ram_mb INTEGER NOT NULL,
    cpu_pct INTEGER NOT NULL,
    disk_mb INTEGER NOT NULL,
    hourly_cost REAL NOT NULL DEFAULT 0,
    ip_address TEXT DEFAULT '',
    port INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    suspended_reason TEXT DEFAULT '',
    last_billed_at TEXT,
    expires_at TEXT NOT NULL,
    bypass_until TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS nodes_cache (
    ptero_node_id INTEGER PRIMARY KEY,
    location_id INTEGER NOT NULL,
    location_short TEXT NOT NULL,
    location_long TEXT NOT NULL,
    name TEXT NOT NULL,
    fqdn TEXT NOT NULL,
    memory INTEGER NOT NULL DEFAULT 0,
    memory_allocated INTEGER NOT NULL DEFAULT 0,
    disk INTEGER NOT NULL DEFAULT 0,
    disk_allocated INTEGER NOT NULL DEFAULT 0,
    free_allocations INTEGER NOT NULL DEFAULT 0,
    total_allocations INTEGER NOT NULL DEFAULT 0,
    maintenance INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1,
    display_name TEXT,
    subtitle TEXT,
    country_code TEXT DEFAULT 'IN',
    region_label TEXT DEFAULT 'asia-south',
    max_slots INTEGER NOT NULL DEFAULT 500
  );

  CREATE TABLE IF NOT EXISTS eggs_cache (
    ptero_egg_id INTEGER PRIMARY KEY,
    nest_id INTEGER NOT NULL,
    nest_name TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    docker_image TEXT NOT NULL,
    startup TEXT NOT NULL,
    environment_json TEXT NOT NULL DEFAULT '{}',
    enabled INTEGER NOT NULL DEFAULT 1,
    category TEXT DEFAULT 'Game Servers'
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    type TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shortlink_providers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    url_template TEXT NOT NULL DEFAULT '',
    reward_credits REAL NOT NULL DEFAULT 300,
    cooldown_hours INTEGER NOT NULL DEFAULT 12,
    max_claims INTEGER NOT NULL DEFAULT 24,
    enabled INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS shortlink_claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id INTEGER NOT NULL REFERENCES shortlink_providers(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY,
    credits REAL NOT NULL,
    max_uses INTEGER NOT NULL DEFAULT 100,
    uses INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS coupon_redemptions (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code TEXT NOT NULL REFERENCES coupons(code) ON DELETE CASCADE,
    redeemed_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, code)
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    server_name TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ticket_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_admin INTEGER NOT NULL DEFAULT 0,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS changelog (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    icon TEXT NOT NULL DEFAULT '🚀',
    title TEXT NOT NULL,
    version TEXT DEFAULT '',
    tag TEXT NOT NULL DEFAULT 'FEATURE',
    body TEXT NOT NULL,
    date_label TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Safe migrations for existing databases
const serverCols = new Set(db.prepare('PRAGMA table_info(servers)').all().map((c) => c.name));
for (const [col, def] of [
  ['plan_id', 'INTEGER'],
  ['plan_name', "TEXT DEFAULT 'Custom'"],
  ['hourly_cost', 'REAL NOT NULL DEFAULT 0'],
  ['suspended_reason', "TEXT DEFAULT ''"],
  ['last_billed_at', 'TEXT'],
]) {
  if (!serverCols.has(col)) {
    db.exec(`ALTER TABLE servers ADD COLUMN ${col} ${def};`);
  }
}

const userCols = new Set(db.prepare('PRAGMA table_info(users)').all().map((c) => c.name));
if (!userCols.has('ad_free')) {
  db.exec('ALTER TABLE users ADD COLUMN ad_free INTEGER NOT NULL DEFAULT 0;');
}

export function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

export function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function addCredits(userId, amount, type, description) {
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET credits = MAX(0, ROUND(credits + ?, 2)) WHERE id = ?').run(amount, userId);
    db.prepare('INSERT INTO transactions (user_id, amount, type, description) VALUES (?, ?, ?, ?)')
      .run(userId, amount, type, description);
  });
  tx();
}

export function seedDefaults() {
  const defaults = {
    site_name: 'VolyxHost',
    site_subtitle: 'Free Panel',
    site_url: 'https://claim.volyxhost.com',
    main_website_url: 'https://volyxhost.com',
    panel_url: process.env.VOLYX_PANEL_URL || 'https://fp.volyxhost.com',
    panel_api_key: process.env.VOLYX_PANEL_KEY || '',
    discord_url: 'https://discord.gg/volyxhost',
    jwt_secret: crypto.randomBytes(32).toString('hex'),
    starter_credits: '0',
    starter_ram_mb: '4096',
    starter_cpu_pct: '200',
    starter_disk_mb: '10240',
    starter_server_slots: '2',
    starter_backup_slots: '0',
    starter_allocation_slots: '0',
    starter_bypass_slots: '0',
    max_server_ram_mb: '16384',
    max_server_cpu_pct: '200',
    max_server_disk_mb: '30720',
    daily_reward_credits: '150',
    afk_credits_per_min: '5',
    afk_daily_limit_mins: '180',
    referral_bonus_credits: '250',
    chatearn_daily_credits: '100',
    renewal_hours: '48',
    renewal_cost_credits: '500',
    store_price_ram_1gb: '400',
    store_price_cpu_50: '350',
    store_price_disk_5gb: '300',
    store_price_slot: '600',
    store_price_backup: '200',
    store_price_allocation: '250',
    store_price_bypass: '1200',
    store_bypass_days: '15',
  };

  for (const [k, v] of Object.entries(defaults)) {
    const existing = db.prepare('SELECT value FROM settings WHERE key = ?').get(k);
    if (!existing) {
      db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(k, v);
    } else if (k === 'panel_api_key' && process.env.VOLYX_PANEL_KEY && !existing.value) {
      setSetting(k, process.env.VOLYX_PANEL_KEY);
    }
  }

  // Seed initial admin user when VOLYX_ADMIN_EMAIL and VOLYX_ADMIN_PASSWORD are provided
  const adminEmail = (process.env.VOLYX_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPass = process.env.VOLYX_ADMIN_PASSWORD || '';
  if (adminEmail && adminPass) {
    const admin = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(adminEmail);
    if (!admin) {
      const hash = bcrypt.hashSync(adminPass, 10);
      const ref = 'VOLYXADMIN';
      const info = db.prepare(`
        INSERT INTO users (email, username, password_hash, role, credits, ram_mb, cpu_pct, disk_mb, server_slots, backup_slots, allocation_slots, bypass_slots, referral_code)
        VALUES (?, ?, ?, 'admin', 5000, 16384, 400, 51200, 5, 3, 3, 2, ?)
      `).run(adminEmail, adminEmail.split('@')[0].slice(0, 20) || 'admin', hash, ref);
      db.prepare('INSERT INTO transactions (user_id, amount, type, description) VALUES (?, ?, ?, ?)')
        .run(Number(info.lastInsertRowid), 5000, 'admin', 'Initial admin account balance');
      db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)')
        .run(Number(info.lastInsertRowid), 'Welcome to VolyxHost Free Panel', 'Connect your fp.volyxhost.com Application API key in Admin → Panel & Nodes to enable one-click server creation.');
    }
  }

  // Seed sample changelog if empty
  const clCount = db.prepare('SELECT COUNT(*) AS c FROM changelog').get().c;
  if (clCount === 0) {
    const ins = db.prepare('INSERT INTO changelog (icon, title, version, tag, body, date_label) VALUES (?, ?, ?, ?, ?, ?)');
    ins.run('🚀', 'VolyxHost Free Panel Dashboard Launched', 'v1.0.0', 'FEATURE', 'Create free Minecraft & game servers directly connected to fp.volyxhost.com, earn Credits via Daily Rewards, AFK Page, ShortLinks & Referrals, and upgrade resources anytime.', 'Today');
    ins.run('✨', 'ShortLinks & AFK Economy Live', '', 'IMPROVEMENT', 'Earn 5 Credits/min on the AFK page and up to 300 Credits per completed ShortLink every 12 hours. Use Credits to renew servers or buy permanent RAM, CPU, Disk & slots in the Store.', 'Today');
    ins.run('🛡️', 'AMD 4.3GHz India Node Online', '', 'FEATURE', 'High-clock AMD 4.3GHz game node is online at fp.volyxhost.com with full Pterodactyl panel access, file manager, backups, subdomains, and plugin manager.', 'Today');
  }

  // Seed default plans if empty
  const planCount = db.prepare('SELECT COUNT(*) AS c FROM plans').get().c;
  if (planCount === 0) {
    const insPlan = db.prepare(`
      INSERT INTO plans (name, description, badge, ram_mb, cpu_pct, disk_mb, backup_slots, allocation_slots, create_cost, hourly_cost, sort_order, enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insPlan.run('Starter 2GB', 'Lightweight plan for small friend worlds or Discord bots.', 'BUDGET', 2048, 100, 5120, 1, 0, 100, 2, 1);
    insPlan.run('Standard 4GB', 'Balanced 4 GB RAM, 2 Core CPU & 10 GB NVMe for Paper/Spigot SMPs.', 'POPULAR', 4096, 200, 10240, 1, 0, 200, 5, 2);
    insPlan.run('Pro 8GB', 'High-memory 8 GB RAM & 4 Core CPU for modded Forge/Fabric packs.', 'PRO', 8192, 400, 20480, 2, 1, 400, 10, 3);
  }

  // Seed default shortlink provider if empty
  const slCount = db.prepare('SELECT COUNT(*) AS c FROM shortlink_providers').get().c;
  if (slCount === 0) {
    db.prepare(`
      INSERT INTO shortlink_providers (name, url_template, reward_credits, cooldown_hours, max_claims, enabled)
      VALUES (?, ?, ?, ?, ?, 1)
    `).run('VolyxHost Link Boost', '', 300, 12, 24);
  }
}

seedDefaults();
