import { Router } from 'express';
import net from 'node:net';
import { db, getSetting, addCredits } from '../db.js';
import { requireAuth, sanitizeUser } from '../auth.js';
import { ensurePteroUser, createPteroServer, updatePteroServerBuild, deletePteroServer, unsuspendPteroServer } from '../ptero.js';

const router = Router();

function probeTcpMs(host, port, timeoutMs = 2000) {
  return new Promise((resolve) => {
    const start = performance.now();
    const sock = net.createConnection({ host, port });
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      sock.destroy();
      resolve(ok ? Math.max(1, Math.round(performance.now() - start)) : null);
    };
    sock.setTimeout(timeoutMs);
    sock.on('connect', () => finish(true));
    sock.on('timeout', () => finish(false));
    sock.on('error', () => finish(false));
  });
}

async function measureNodeLatency(fqdn) {
  if (!fqdn) return null;
  for (const port of [8080, 443, 2022, 80, 22]) {
    const ms = await probeTcpMs(fqdn, port, 1800);
    if (ms !== null) return ms;
  }
  return null;
}

router.get('/ping', requireAuth, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const nodes = db.prepare('SELECT ptero_node_id, fqdn FROM nodes_cache WHERE enabled = 1').all();
  const entries = await Promise.all(
    nodes.map(async (n) => {
      const ms = await measureNodeLatency(n.fqdn);
      return [n.ptero_node_id, { ms, reachable: ms !== null }];
    })
  );
  res.json({ pings: Object.fromEntries(entries) });
});

router.get('/catalog', requireAuth, (req, res) => {
  const nodes = db.prepare(`
    SELECT n.*, (
      SELECT COUNT(*) FROM servers s WHERE s.node_id = n.ptero_node_id AND s.status = 'active'
    ) AS used_slots
    FROM nodes_cache n
    WHERE n.enabled = 1
    ORDER BY n.ptero_node_id ASC
  `).all();

  const eggs = db.prepare(`
    SELECT ptero_egg_id, nest_id, nest_name, name, description, category
    FROM eggs_cache
    WHERE enabled = 1
    ORDER BY category ASC, name ASC
  `).all();

  const plans = db.prepare(`
    SELECT * FROM plans WHERE enabled = 1 ORDER BY sort_order ASC, create_cost ASC, id ASC
  `).all();

  res.json({
    nodes,
    eggs,
    plans,
    ceilings: {
      max_ram_mb: Number(getSetting('max_server_ram_mb', '16384')),
      max_cpu_pct: Number(getSetting('max_server_cpu_pct', '200')),
      max_disk_mb: Number(getSetting('max_server_disk_mb', '30720')),
    },
    panel_url: getSetting('panel_url', 'https://fp.volyxhost.com'),
  });
});

router.get('/', requireAuth, (req, res) => {
  const servers = db.prepare(`
    SELECT * FROM servers WHERE user_id = ? AND status != 'deleted' ORDER BY id DESC
  `).all(req.user.id);
  res.json({
    servers,
    panel_url: getSetting('panel_url', 'https://fp.volyxhost.com'),
    renewal_cost: Number(getSetting('renewal_cost_credits', '500')),
    renewal_hours: Number(getSetting('renewal_hours', '48')),
  });
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const nodeId = Number(req.body?.node_id);
    const eggId = Number(req.body?.egg_id);
    const planId = req.body?.plan_id ? Number(req.body.plan_id) : null;

    if (!name || name.length < 2 || name.length > 48) {
      return res.status(400).json({ error: 'Server name must be 2–48 characters' });
    }
    if (!Number.isFinite(nodeId) || !Number.isFinite(eggId)) {
      return res.status(400).json({ error: 'Please select a location and server image' });
    }

    const userWithUsage = sanitizeUser(req.user);
    const leftSlots = req.user.server_slots - userWithUsage.usage.slots;
    if (leftSlots <= 0) return res.status(400).json({ error: 'No server slots remaining on your account' });

    let ramMb, cpuPct, diskMb, backupSlots, allocSlots, createCost = 0, hourlyCost = 0, planName = 'Custom';
    let selectedPlan = null;

    if (planId) {
      selectedPlan = db.prepare('SELECT * FROM plans WHERE id = ? AND enabled = 1').get(planId);
      if (!selectedPlan) return res.status(404).json({ error: 'Selected plan is not available' });
      ramMb = selectedPlan.ram_mb;
      cpuPct = selectedPlan.cpu_pct;
      diskMb = selectedPlan.disk_mb;
      backupSlots = selectedPlan.backup_slots;
      allocSlots = selectedPlan.allocation_slots;
      createCost = Number(selectedPlan.create_cost || 0);
      hourlyCost = Number(selectedPlan.hourly_cost || 0);
      planName = selectedPlan.name;

      if (req.user.credits < createCost) {
        return res.status(400).json({
          error: `You need ${createCost} Coins to deploy "${planName}" (you have ${req.user.credits.toFixed(2)} Coins)`,
        });
      }
    } else {
      ramMb = Math.round(Number(req.body?.ram_mb));
      cpuPct = Math.round(Number(req.body?.cpu_pct));
      diskMb = Math.round(Number(req.body?.disk_mb));
      backupSlots = req.user.backup_slots;
      allocSlots = req.user.allocation_slots;

      if (ramMb < 512 || cpuPct < 50 || diskMb < 1024) {
        return res.status(400).json({ error: 'Minimum resources: 512 MB RAM, 50% CPU, 1 GB Disk' });
      }
      const leftRam = req.user.ram_mb - userWithUsage.usage.ram_mb;
      const leftCpu = req.user.cpu_pct - userWithUsage.usage.cpu_pct;
      const leftDisk = req.user.disk_mb - userWithUsage.usage.disk_mb;
      if (ramMb > leftRam) return res.status(400).json({ error: `Not enough RAM remaining (${(leftRam / 1024).toFixed(2)} GB left)` });
      if (cpuPct > leftCpu) return res.status(400).json({ error: `Not enough CPU remaining (${leftCpu}% left)` });
      if (diskMb > leftDisk) return res.status(400).json({ error: `Not enough Disk remaining (${(leftDisk / 1024).toFixed(2)} GB left)` });
    }

    const node = db.prepare('SELECT * FROM nodes_cache WHERE ptero_node_id = ? AND enabled = 1').get(nodeId);
    if (!node) return res.status(404).json({ error: 'Selected location/node is not available' });
    if (node.maintenance) return res.status(400).json({ error: 'This location is currently under maintenance' });

    const egg = db.prepare('SELECT * FROM eggs_cache WHERE ptero_egg_id = ? AND enabled = 1').get(eggId);
    if (!egg) return res.status(404).json({ error: 'Selected server image is not available' });

    const pUser = await ensurePteroUser(req.user);
    const { server: pServer, alloc } = await createPteroServer({
      pteroUserId: pUser.id,
      name,
      egg,
      nodeId: node.ptero_node_id,
      ramMb,
      cpuPct,
      diskMb,
      backupSlots,
      allocationSlots: allocSlots,
    });

    const nowIso = new Date().toISOString();
    const renewalHours = Number(getSetting('renewal_hours', '48'));
    const expiresAt = new Date(Date.now() + renewalHours * 3600 * 1000).toISOString();
    const ipDisplay = alloc.alias || alloc.ip || node.fqdn;

    const created = db.transaction(() => {
      if (createCost > 0) {
        addCredits(req.user.id, -createCost, 'plan', `Created "${name}" on ${planName} (${createCost} Coins)`);
      }
      const info = db.prepare(`
        INSERT INTO servers (
          user_id, ptero_server_id, ptero_identifier, ptero_uuid, allocation_id,
          name, node_id, node_name, location_id, location_name, egg_id, egg_name, nest_id,
          plan_id, plan_name, ram_mb, cpu_pct, disk_mb, hourly_cost, ip_address, port,
          status, last_billed_at, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
      `).run(
        req.user.id, pServer.id, pServer.identifier, pServer.uuid, alloc.id,
        name, node.ptero_node_id, node.name, node.location_id, node.display_name || node.location_short,
        egg.ptero_egg_id, egg.name, egg.nest_id,
        selectedPlan ? selectedPlan.id : null, planName,
        ramMb, cpuPct, diskMb, hourlyCost, ipDisplay, alloc.port,
        nowIso, expiresAt
      );
      db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)')
        .run(req.user.id, `Server "${name}" created`, `Deployed on ${node.display_name || node.name} (${ipDisplay}:${alloc.port}) · ${hourlyCost} Coins/hr.`);
      return db.prepare('SELECT * FROM servers WHERE id = ?').get(Number(info.lastInsertRowid));
    })();

    res.json({ server: created, user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/:id/resources', requireAuth, async (req, res) => {
  try {
    const srv = db.prepare("SELECT * FROM servers WHERE id = ? AND user_id = ? AND status != 'deleted'").get(req.params.id, req.user.id);
    if (!srv) return res.status(404).json({ error: 'Server not found' });

    const ramMb = Math.round(Number(req.body?.ram_mb));
    const cpuPct = Math.round(Number(req.body?.cpu_pct));
    const diskMb = Math.round(Number(req.body?.disk_mb));
    if (ramMb < 512 || cpuPct < 50 || diskMb < 1024) {
      return res.status(400).json({ error: 'Minimum: 512 MB RAM, 50% CPU, 1 GB Disk' });
    }

    const userWithUsage = sanitizeUser(req.user);
    const availRam = req.user.ram_mb - (userWithUsage.usage.ram_mb - srv.ram_mb);
    const availCpu = req.user.cpu_pct - (userWithUsage.usage.cpu_pct - srv.cpu_pct);
    const availDisk = req.user.disk_mb - (userWithUsage.usage.disk_mb - srv.disk_mb);

    if (ramMb > availRam || cpuPct > availCpu || diskMb > availDisk) {
      return res.status(400).json({ error: 'Requested resources exceed your available account quota' });
    }

    if (srv.ptero_server_id && srv.allocation_id) {
      await updatePteroServerBuild(srv.ptero_server_id, {
        allocationId: srv.allocation_id,
        ramMb,
        cpuPct,
        diskMb,
        backupSlots: req.user.backup_slots,
        allocationSlots: req.user.allocation_slots,
      });
    }

    db.prepare('UPDATE servers SET ram_mb = ?, cpu_pct = ?, disk_mb = ? WHERE id = ?').run(ramMb, cpuPct, diskMb, srv.id);
    res.json({ server: db.prepare('SELECT * FROM servers WHERE id = ?').get(srv.id) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/renew', requireAuth, (req, res) => {
  const srv = db.prepare("SELECT * FROM servers WHERE id = ? AND user_id = ? AND status != 'deleted'").get(req.params.id, req.user.id);
  if (!srv) return res.status(404).json({ error: 'Server not found' });

  const cost = Number(getSetting('renewal_cost_credits', '500'));
  const hours = Number(getSetting('renewal_hours', '48'));
  if (req.user.credits < cost) {
    return res.status(400).json({ error: `You need ${cost} Credits to renew (you have ${req.user.credits.toFixed(2)})` });
  }

  const baseTime = Math.max(Date.now(), new Date(srv.expires_at).getTime());
  const nextExpiry = new Date(baseTime + hours * 3600 * 1000).toISOString();

  const tx = db.transaction(() => {
    addCredits(req.user.id, -cost, 'renew', `Renewed server "${srv.name}" for ${hours}h`);
    db.prepare('UPDATE servers SET expires_at = ? WHERE id = ?').run(nextExpiry, srv.id);
  });
  tx();

  res.json({
    server: db.prepare('SELECT * FROM servers WHERE id = ?').get(srv.id),
    user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)),
  });
});

router.post('/:id/bypass', requireAuth, (req, res) => {
  const srv = db.prepare("SELECT * FROM servers WHERE id = ? AND user_id = ? AND status != 'deleted'").get(req.params.id, req.user.id);
  if (!srv) return res.status(404).json({ error: 'Server not found' });
  if (req.user.bypass_slots <= 0) {
    return res.status(400).json({ error: 'You have no Renewal Bypass slots. Buy one in the Store first.' });
  }

  const days = Number(getSetting('store_bypass_days', '15'));
  const until = new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET bypass_slots = bypass_slots - 1 WHERE id = ?').run(req.user.id);
    db.prepare('UPDATE servers SET bypass_until = ?, expires_at = ? WHERE id = ?').run(until, until, srv.id);
  });
  tx();

  res.json({
    server: db.prepare('SELECT * FROM servers WHERE id = ?').get(srv.id),
    user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)),
  });
});

router.post('/:id/unsuspend', requireAuth, async (req, res) => {
  try {
    const srv = db.prepare("SELECT * FROM servers WHERE id = ? AND user_id = ? AND status = 'suspended'").get(req.params.id, req.user.id);
    if (!srv) return res.status(404).json({ error: 'Suspended server not found' });

    const charge = Number(srv.hourly_cost || 0);
    if (req.user.credits < charge) {
      return res.status(400).json({ error: `You need at least ${charge} Coins (1 hour) to resume this server.` });
    }

    if (srv.ptero_server_id) {
      await unsuspendPteroServer(srv.ptero_server_id);
    }

    const nowIso = new Date().toISOString();
    const tx = db.transaction(() => {
      if (charge > 0) {
        addCredits(req.user.id, -charge, 'hourly', `Resumed "${srv.name}" (1h advance: ${charge} Coins)`);
      }
      db.prepare("UPDATE servers SET status = 'active', suspended_reason = '', last_billed_at = ? WHERE id = ?").run(nowIso, srv.id);
    });
    tx();

    res.json({
      server: db.prepare('SELECT * FROM servers WHERE id = ?').get(srv.id),
      user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const srv = db.prepare("SELECT * FROM servers WHERE id = ? AND user_id = ? AND status != 'deleted'").get(req.params.id, req.user.id);
    if (!srv) return res.status(404).json({ error: 'Server not found' });

    if (srv.ptero_server_id) {
      try {
        await deletePteroServer(srv.ptero_server_id);
      } catch (err) {
        if (!String(err.message).includes('404')) throw err;
      }
    }

    db.prepare("UPDATE servers SET status = 'deleted' WHERE id = ?").run(srv.id);
    res.json({ ok: true, user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
