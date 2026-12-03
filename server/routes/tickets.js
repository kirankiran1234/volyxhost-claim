import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const tickets = db.prepare('SELECT * FROM tickets WHERE user_id = ? ORDER BY updated_at DESC').all(req.user.id);
  const enriched = tickets.map((t) => ({
    ...t,
    messages: db.prepare(`
      SELECT m.*, u.username FROM ticket_messages m
      JOIN users u ON u.id = m.user_id
      WHERE m.ticket_id = ? ORDER BY m.id ASC
    `).all(t.id),
  }));
  res.json({ tickets: enriched });
});

router.post('/', requireAuth, (req, res) => {
  const subject = String(req.body?.subject || '').trim();
  const category = String(req.body?.category || 'General').trim();
  const serverName = String(req.body?.server_name || '').trim();
  const message = String(req.body?.message || '').trim();

  if (!subject || subject.length < 3) return res.status(400).json({ error: 'Subject must be at least 3 characters' });
  if (!message || message.length < 5) return res.status(400).json({ error: 'Message must be at least 5 characters' });

  const tx = db.transaction(() => {
    const info = db.prepare('INSERT INTO tickets (user_id, subject, category, server_name) VALUES (?, ?, ?, ?)')
      .run(req.user.id, subject, category, serverName);
    db.prepare('INSERT INTO ticket_messages (ticket_id, user_id, is_admin, message) VALUES (?, ?, 0, ?)')
      .run(Number(info.lastInsertRowid), req.user.id, message);
    return Number(info.lastInsertRowid);
  });
  const id = tx();
  res.json({ ticket_id: id });
});

router.post('/:id/reply', requireAuth, (req, res) => {
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const message = String(req.body?.message || '').trim();
  if (!message) return res.status(400).json({ error: 'Reply cannot be empty' });

  const tx = db.transaction(() => {
    db.prepare('INSERT INTO ticket_messages (ticket_id, user_id, is_admin, message) VALUES (?, ?, 0, ?)')
      .run(ticket.id, req.user.id, message);
    db.prepare("UPDATE tickets SET status = 'open', updated_at = datetime('now') WHERE id = ?").run(ticket.id);
  });
  tx();
  res.json({ ok: true });
});

const CRASH_RULES = [
  {
    pattern: /OutOfMemoryError|Java heap space|GC overhead limit exceeded/i,
    title: 'Out of Memory (RAM Exhausted)',
    severity: 'high',
    explanation: 'Your server ran out of allocated RAM.',
    fixes: [
      'Upgrade RAM on this server from Servers → Edit Resources (or buy extra RAM in the Store).',
      'Add Aikar’s JVM flags in Startup settings or remove heavy plugins/mods.',
      'Lower view-distance and simulation-distance in server.properties (e.g. 6–8).',
    ],
  },
  {
    pattern: /UnsupportedClassVersionError|class file version (\d+)/i,
    title: 'Java Version Mismatch',
    severity: 'high',
    explanation: 'A plugin, mod, or server JAR requires a newer Java version than currently selected.',
    fixes: [
      'Minecraft 1.20.5+ / 1.21+ requires Java 21.',
      'Minecraft 1.18 – 1.20.4 requires Java 17.',
      'Open fp.volyxhost.com → Startup → change the Docker Image to match the required Java version.',
    ],
  },
  {
    pattern: /You need to agree to the EULA|eula\.txt/i,
    title: 'Minecraft EULA Not Accepted',
    severity: 'medium',
    explanation: 'eula.txt has eula=false.',
    fixes: [
      'Accept the EULA prompt when starting the server on fp.volyxhost.com, or open File Manager → eula.txt and set eula=true.',
    ],
  },
  {
    pattern: /FAILED TO BIND TO PORT|Address already in use/i,
    title: 'Port Binding Error',
    severity: 'medium',
    explanation: 'server.properties has a custom server-ip or wrong server-port.',
    fixes: [
      'Open File Manager → server.properties and leave server-ip= blank.',
      'Ensure server-port matches the primary allocation port shown in Network on fp.volyxhost.com.',
    ],
  },
  {
    pattern: /Exception in server tick loop|Watching Server|ServerHangWatchdog/i,
    title: 'Server Tick Loop / Watchdog Freeze',
    severity: 'high',
    explanation: 'A tick took too long (>60s) and the watchdog killed the server.',
    fixes: [
      'Check the stack trace right above "Exception in server tick loop" for a broken plugin or ticking entity.',
      'If a corrupted chunk or entity is crashing on startup, temporarily set max-tick-time=-1 in server.properties or restore a Backup.',
    ],
  },
  {
    pattern: /ModLoadingException|Missing or unsupported mandatory dependencies/i,
    title: 'Missing or Incompatible Mod Dependency',
    severity: 'medium',
    explanation: 'Forge/Fabric could not load a mod because a required library mod is missing or for the wrong MC version.',
    fixes: [
      'Read the line right below ModLoadingException — it names the missing mod (e.g., GeckoLib, Architectury, Cloth Config).',
      'Upload the exact matching mod version into /mods and restart.',
    ],
  },
];

router.post('/crash-helper/analyze', requireAuth, (req, res) => {
  const log = String(req.body?.log || '');
  if (!log.trim()) return res.status(400).json({ error: 'Paste a console or crash log to analyze' });

  const matches = CRASH_RULES.filter((r) => r.pattern.test(log)).map(({ pattern, ...rest }) => rest);
  if (matches.length === 0) {
    matches.push({
      title: 'No known critical crash signature matched',
      severity: 'info',
      explanation: 'Look at the last [ERROR] or [FATAL] lines in your console output.',
      fixes: [
        'Verify your Java version matches your Minecraft version (Java 21 for 1.20.5+, Java 17 for 1.18–1.20.4).',
        'Try removing the most recently added plugin/mod and restarting.',
        'If the issue continues, open a Support Ticket and paste the full log.',
      ],
    });
  }
  res.json({ matches });
});

export default router;
