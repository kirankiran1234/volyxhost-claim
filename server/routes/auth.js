import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db, getSetting, addCredits } from '../db.js';
import { signSession, setSessionCookie, clearSessionCookie, sanitizeUser, requireAuth } from '../auth.js';
import { ensurePteroUser, resetPteroPassword } from '../ptero.js';

const router = Router();

function makeRefCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

router.post('/register', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    const refCode = String(req.body?.referral_code || '').trim().toUpperCase();

    if (!email || !email.includes('@')) return res.status(400).json({ error: 'Valid email is required' });
    if (!username || username.length < 3 || username.length > 24) {
      return res.status(400).json({ error: 'Username must be 3–24 characters' });
    }
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const existing = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists' });

    let referrer = null;
    if (refCode) {
      referrer = db.prepare('SELECT id, username FROM users WHERE referral_code = ?').get(refCode);
    }

    const hash = bcrypt.hashSync(password, 10);
    const myCode = makeRefCode();
    const starterCredits = Number(getSetting('starter_credits', '0'));
    const starterRam = Number(getSetting('starter_ram_mb', '4096'));
    const starterCpu = Number(getSetting('starter_cpu_pct', '200'));
    const starterDisk = Number(getSetting('starter_disk_mb', '10240'));
    const starterSlots = Number(getSetting('starter_server_slots', '2'));
    const starterBackups = Number(getSetting('starter_backup_slots', '0'));
    const starterAllocs = Number(getSetting('starter_allocation_slots', '0'));
    const starterBypass = Number(getSetting('starter_bypass_slots', '0'));

    const info = db.prepare(`
      INSERT INTO users (
        email, username, password_hash, role, credits,
        ram_mb, cpu_pct, disk_mb, server_slots, backup_slots, allocation_slots, bypass_slots,
        referral_code, referred_by
      ) VALUES (?, ?, ?, 'user', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      email, username, hash, starterCredits,
      starterRam, starterCpu, starterDisk, starterSlots, starterBackups, starterAllocs, starterBypass,
      myCode, referrer ? referrer.id : null
    );

    const userId = Number(info.lastInsertRowid);
    if (starterCredits > 0) {
      db.prepare('INSERT INTO transactions (user_id, amount, type, description) VALUES (?, ?, ?, ?)')
        .run(userId, starterCredits, 'starter', 'Starter welcome Credits');
    }
    if (referrer) {
      const bonus = Number(getSetting('referral_bonus_credits', '250'));
      if (bonus > 0) {
        addCredits(referrer.id, bonus, 'referral', `Referral bonus for inviting ${username}`);
        addCredits(userId, Math.round(bonus / 2), 'referral', `Welcome referral bonus from ${referrer.username}`);
      }
    }

    db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)')
      .run(userId, 'Welcome to VolyxHost Free Panel', 'Head to Create Server to deploy your first free server on fp.volyxhost.com.');

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    // Try syncing with Pterodactyl immediately if API key is configured
    if (getSetting('panel_api_key', '').trim()) {
      try {
        await ensurePteroUser(user, password);
      } catch {
        // Will retry lazily when creating server or resetting password
      }
    }

    const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    setSessionCookie(res, signSession(freshUser), req.secure);
    res.json({ user: sanitizeUser(freshUser) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (user.suspended) {
    return res.status(403).json({ error: 'Your account has been suspended' });
  }
  setSessionCookie(res, signSession(user), req.secure);
  res.json({ user: sanitizeUser(user) });
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 15').all(req.user.id);
  res.json({
    user: sanitizeUser(req.user),
    notifications,
    panel_url: getSetting('panel_url', 'https://fp.volyxhost.com'),
  });
});

router.post('/notifications/read', requireAuth, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

router.post('/password', requireAuth, (req, res) => {
  const current = String(req.body?.current_password || '');
  const nextPw = String(req.body?.new_password || '');
  if (!bcrypt.compareSync(current, req.user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  if (nextPw.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }
  const hash = bcrypt.hashSync(nextPw, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.user.id);
  res.json({ ok: true });
});

router.post('/ptero-reset-password', requireAuth, async (req, res) => {
  try {
    const newPw = crypto.randomBytes(9).toString('base64url');
    const pUser = await resetPteroPassword(req.user, newPw);
    res.json({
      ok: true,
      panel_url: getSetting('panel_url', 'https://fp.volyxhost.com'),
      email: pUser.email,
      username: pUser.username,
      password: newPw,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
