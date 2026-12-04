import jwt from 'jsonwebtoken';
import { db, getSetting } from './db.js';

const COOKIE_NAME = 'vx_claim_session';

export function signSession(user) {
  const secret = getSetting('jwt_secret');
  return jwt.sign({ uid: user.id, role: user.role }, secret, { expiresIn: '14d' });
}

export function setSessionCookie(res, token, isSecure = false) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isSecure),
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export function sanitizeUser(u) {
  if (!u) return null;
  const { password_hash, ...safe } = u;
  const usage = db.prepare(`
    SELECT
      COALESCE(SUM(ram_mb), 0) AS used_ram_mb,
      COALESCE(SUM(cpu_pct), 0) AS used_cpu_pct,
      COALESCE(SUM(disk_mb), 0) AS used_disk_mb,
      COUNT(*) AS used_slots
    FROM servers WHERE user_id = ? AND status != 'deleted'
  `).get(u.id);
  return {
    ...safe,
    usage: {
      ram_mb: usage.used_ram_mb,
      cpu_pct: usage.used_cpu_pct,
      disk_mb: usage.used_disk_mb,
      slots: usage.used_slots,
    },
  };
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const payload = jwt.verify(token, getSetting('jwt_secret'));
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.uid);
    if (!user) return res.status(401).json({ error: 'Account not found' });
    if (user.suspended) return res.status(403).json({ error: 'This account is suspended' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// Returns the signed-in user for this request, or null. Never rejects.
export function getOptionalUser(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, getSetting('jwt_secret'));
    return db.prepare('SELECT id, role, ad_free, suspended FROM users WHERE id = ?').get(payload.uid) || null;
  } catch {
    return null;
  }
}
