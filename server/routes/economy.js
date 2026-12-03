import { Router } from 'express';
import crypto from 'node:crypto';
import { db, getSetting, addCredits } from '../db.js';
import { requireAuth, sanitizeUser } from '../auth.js';

const router = Router();

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

router.get('/summary', requireAuth, (req, res) => {
  const transactions = db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 40').all(req.user.id);
  const providers = db.prepare('SELECT id, name, url_template, reward_credits, cooldown_hours, max_claims FROM shortlink_providers WHERE enabled = 1').all();
  const referrals = db.prepare('SELECT id, username, created_at FROM users WHERE referred_by = ? ORDER BY id DESC LIMIT 30').all(req.user.id);

  const today = todayStr();
  const afkUsed = req.user.afk_today_date === today ? req.user.afk_today_mins : 0;

  const storeItems = [
    { id: 'ram_1gb', name: '+1 GB RAM', desc: 'Permanent extra RAM capacity', amount: 1024, price: Number(getSetting('store_price_ram_1gb', '400')) },
    { id: 'cpu_50', name: '+50% CPU', desc: 'Permanent extra CPU cores', amount: 50, price: Number(getSetting('store_price_cpu_50', '350')) },
    { id: 'disk_5gb', name: '+5 GB NVMe Disk', desc: 'Permanent extra SSD storage', amount: 5120, price: Number(getSetting('store_price_disk_5gb', '300')) },
    { id: 'slot', name: '+1 Server Slot', desc: 'Create one additional server', amount: 1, price: Number(getSetting('store_price_slot', '600')) },
    { id: 'backup', name: '+1 Backup Slot', desc: 'Additional backup slot per server', amount: 1, price: Number(getSetting('store_price_backup', '200')) },
    { id: 'allocation', name: '+1 Port Allocation', desc: 'Extra port slot per server', amount: 1, price: Number(getSetting('store_price_allocation', '250')) },
    { id: 'bypass', name: `${getSetting('store_bypass_days', '15')}-Day Renewal Bypass`, desc: 'Skip 48h renewals on 1 server', amount: 1, price: Number(getSetting('store_price_bypass', '1200')) },
  ];

  const recentClaimsByProvider = {};
  for (const p of providers) {
    const cutoff = new Date(Date.now() - p.cooldown_hours * 3600 * 1000).toISOString();
    const c = db.prepare('SELECT COUNT(*) AS cnt FROM shortlink_claims WHERE user_id = ? AND provider_id = ? AND completed = 1 AND completed_at >= ?')
      .get(req.user.id, p.id, cutoff).cnt;
    recentClaimsByProvider[p.id] = c;
  }

  res.json({
    transactions,
    providers: providers.map((p) => ({ ...p, claims_used: recentClaimsByProvider[p.id] || 0 })),
    referrals,
    store_items: storeItems,
    economy: {
      daily_reward_credits: Number(getSetting('daily_reward_credits', '150')),
      afk_credits_per_min: Number(getSetting('afk_credits_per_min', '5')),
      afk_daily_limit_mins: Number(getSetting('afk_daily_limit_mins', '180')),
      afk_today_mins: afkUsed,
      referral_bonus_credits: Number(getSetting('referral_bonus_credits', '250')),
      chatearn_daily_credits: Number(getSetting('chatearn_daily_credits', '100')),
      site_url: getSetting('site_url', 'https://claim.volyxhost.com'),
      discord_url: getSetting('discord_url', 'https://discord.gg/volyxhost'),
    },
  });
});

router.post('/daily', requireAuth, (req, res) => {
  const reward = Number(getSetting('daily_reward_credits', '150'));
  const last = req.user.last_daily_at ? new Date(req.user.last_daily_at).getTime() : 0;
  const elapsed = Date.now() - last;
  const dayMs = 24 * 3600 * 1000;
  if (elapsed < dayMs) {
    const minsLeft = Math.ceil((dayMs - elapsed) / 60000);
    return res.status(400).json({ error: `Daily reward already claimed. Come back in ${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m.` });
  }

  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET last_daily_at = ? WHERE id = ?').run(new Date().toISOString(), req.user.id);
    addCredits(req.user.id, reward, 'daily', 'Daily reward claim');
  });
  tx();

  res.json({
    reward,
    user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)),
  });
});

router.post('/afk/tick', requireAuth, (req, res) => {
  const perMin = Number(getSetting('afk_credits_per_min', '5'));
  const limitMins = Number(getSetting('afk_daily_limit_mins', '180'));
  const today = todayStr();
  const usedToday = req.user.afk_today_date === today ? req.user.afk_today_mins : 0;

  if (usedToday >= limitMins) {
    return res.status(400).json({ error: `Daily AFK cap reached (${limitMins} mins/day). Reset at UTC midnight.` });
  }

  const lastTick = req.user.last_afk_at ? new Date(req.user.last_afk_at).getTime() : 0;
  if (Date.now() - lastTick < 55000) {
    return res.status(429).json({ error: 'AFK heartbeat too soon — wait 60 seconds between ticks' });
  }

  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET last_afk_at = ?, afk_today_date = ?, afk_today_mins = ? WHERE id = ?')
      .run(new Date().toISOString(), today, usedToday + 1, req.user.id);
    addCredits(req.user.id, perMin, 'afk', 'AFK Page 1-minute reward');
  });
  tx();

  res.json({
    earned: perMin,
    afk_today_mins: usedToday + 1,
    afk_daily_limit_mins: limitMins,
    user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)),
  });
});

router.post('/shortlinks/start', requireAuth, (req, res) => {
  const providerId = Number(req.body?.provider_id);
  const provider = db.prepare('SELECT * FROM shortlink_providers WHERE id = ? AND enabled = 1').get(providerId);
  if (!provider) return res.status(404).json({ error: 'ShortLink provider not found' });

  const cutoff = new Date(Date.now() - provider.cooldown_hours * 3600 * 1000).toISOString();
  const claimsCount = db.prepare('SELECT COUNT(*) AS cnt FROM shortlink_claims WHERE user_id = ? AND provider_id = ? AND completed = 1 AND completed_at >= ?')
    .get(req.user.id, provider.id, cutoff).cnt;
  if (claimsCount >= provider.max_claims) {
    return res.status(400).json({ error: `Claim limit reached (${provider.max_claims} every ${provider.cooldown_hours}h)` });
  }

  const token = crypto.randomBytes(16).toString('hex');
  db.prepare('INSERT INTO shortlink_claims (user_id, provider_id, token) VALUES (?, ?, ?)').run(req.user.id, provider.id, token);

  const siteUrl = (getSetting('site_url', 'https://claim.volyxhost.com') || '').replace(/\/+$/, '');
  const callbackUrl = `${siteUrl}/shortlinks/verify/${token}`;
  const externalUrl = provider.url_template
    ? provider.url_template.replace('{url}', encodeURIComponent(callbackUrl))
    : null;

  res.json({ token, callback_url: callbackUrl, external_url: externalUrl, provider });
});

router.post('/shortlinks/claim', requireAuth, (req, res) => {
  const token = String(req.body?.token || '').trim();
  const claim = db.prepare('SELECT * FROM shortlink_claims WHERE token = ? AND user_id = ?').get(token, req.user.id);
  if (!claim) return res.status(404).json({ error: 'Invalid ShortLink token' });
  if (claim.completed) return res.status(400).json({ error: 'This ShortLink has already been claimed' });

  // Enforce at least 8 seconds after start
  const createdMs = new Date(claim.created_at + 'Z').getTime();
  if (Date.now() - createdMs < 8000) {
    return res.status(400).json({ error: 'Please wait for the verification countdown to finish' });
  }

  const provider = db.prepare('SELECT * FROM shortlink_providers WHERE id = ?').get(claim.provider_id);
  if (!provider) return res.status(404).json({ error: 'Provider missing' });

  const tx = db.transaction(() => {
    db.prepare('UPDATE shortlink_claims SET completed = 1, completed_at = ? WHERE id = ?')
      .run(new Date().toISOString(), claim.id);
    addCredits(req.user.id, provider.reward_credits, 'shortlink', `Completed ShortLink (${provider.name})`);
  });
  tx();

  res.json({
    reward: provider.reward_credits,
    user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)),
  });
});

router.post('/coupons/redeem', requireAuth, (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!code) return res.status(400).json({ error: 'Enter a coupon code' });
  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND enabled = 1').get(code);
  if (!coupon) return res.status(404).json({ error: 'Invalid or disabled coupon code' });
  if (coupon.uses >= coupon.max_uses) return res.status(400).json({ error: 'This coupon has reached its max uses' });

  const already = db.prepare('SELECT 1 FROM coupon_redemptions WHERE user_id = ? AND code = ?').get(req.user.id, code);
  if (already) return res.status(400).json({ error: 'You already redeemed this coupon' });

  const tx = db.transaction(() => {
    db.prepare('INSERT INTO coupon_redemptions (user_id, code) VALUES (?, ?)').run(req.user.id, code);
    db.prepare('UPDATE coupons SET uses = uses + 1 WHERE code = ?').run(code);
    addCredits(req.user.id, coupon.credits, 'coupon', `Redeemed promo code ${code}`);
  });
  tx();

  res.json({
    credits: coupon.credits,
    user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)),
  });
});

router.post('/store/buy', requireAuth, (req, res) => {
  const itemId = String(req.body?.item_id || '');
  const map = {
    ram_1gb: { col: 'ram_mb', amount: 1024, price: Number(getSetting('store_price_ram_1gb', '400')), label: '+1 GB RAM' },
    cpu_50: { col: 'cpu_pct', amount: 50, price: Number(getSetting('store_price_cpu_50', '350')), label: '+50% CPU' },
    disk_5gb: { col: 'disk_mb', amount: 5120, price: Number(getSetting('store_price_disk_5gb', '300')), label: '+5 GB Disk' },
    slot: { col: 'server_slots', amount: 1, price: Number(getSetting('store_price_slot', '600')), label: '+1 Server Slot' },
    backup: { col: 'backup_slots', amount: 1, price: Number(getSetting('store_price_backup', '200')), label: '+1 Backup Slot' },
    allocation: { col: 'allocation_slots', amount: 1, price: Number(getSetting('store_price_allocation', '250')), label: '+1 Allocation Slot' },
    bypass: { col: 'bypass_slots', amount: 1, price: Number(getSetting('store_price_bypass', '1200')), label: 'Renewal Bypass Slot' },
  };
  const item = map[itemId];
  if (!item) return res.status(400).json({ error: 'Unknown store item' });
  if (req.user.credits < item.price) {
    return res.status(400).json({ error: `Need ${item.price} Credits (you have ${req.user.credits.toFixed(2)})` });
  }

  const tx = db.transaction(() => {
    addCredits(req.user.id, -item.price, 'store', `Purchased ${item.label}`);
    db.prepare(`UPDATE users SET ${item.col} = ${item.col} + ? WHERE id = ?`).run(item.amount, req.user.id);
  });
  tx();

  res.json({
    purchased: item.label,
    user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)),
  });
});

export default router;
