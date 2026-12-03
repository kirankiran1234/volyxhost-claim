import { db, addCredits } from './db.js';
import { suspendPteroServer } from './ptero.js';

const HOUR_MS = 3600 * 1000;

export async function runHourlyBillingPass() {
  const servers = db.prepare(`
    SELECT s.*, u.credits AS user_credits
    FROM servers s
    JOIN users u ON u.id = s.user_id
    WHERE s.status = 'active' AND s.hourly_cost > 0
  `).all();

  const nowMs = Date.now();
  let billedCount = 0;
  let suspendedCount = 0;

  for (const srv of servers) {
    if (srv.bypass_until && new Date(srv.bypass_until).getTime() > nowMs) {
      continue;
    }

    const baseIso = srv.last_billed_at || srv.created_at;
    const baseMs = new Date(baseIso.endsWith('Z') ? baseIso : `${baseIso}Z`).getTime();
    if (!Number.isFinite(baseMs)) continue;

    const hoursDue = Math.floor((nowMs - baseMs) / HOUR_MS);
    if (hoursDue < 1) continue;

    const freshUser = db.prepare('SELECT credits FROM users WHERE id = ?').get(srv.user_id);
    const balance = Number(freshUser?.credits || 0);
    const totalDue = Number((hoursDue * srv.hourly_cost).toFixed(2));

    if (balance >= totalDue) {
      const nextBilled = new Date(baseMs + hoursDue * HOUR_MS).toISOString();
      const tx = db.transaction(() => {
        addCredits(
          srv.user_id,
          -totalDue,
          'hourly',
          `Hourly billing: "${srv.name}" (${hoursDue}h × ${srv.hourly_cost} Coins/hr)`
        );
        db.prepare('UPDATE servers SET last_billed_at = ? WHERE id = ?').run(nextBilled, srv.id);
      });
      tx();
      billedCount++;
    } else {
      // Insufficient Coins -> suspend server on Pterodactyl and mark suspended
      if (srv.ptero_server_id) {
        try {
          await suspendPteroServer(srv.ptero_server_id);
        } catch (err) {
          console.error(`Failed to suspend Pterodactyl server ${srv.ptero_server_id}:`, err.message);
        }
      }
      const tx = db.transaction(() => {
        db.prepare("UPDATE servers SET status = 'suspended', suspended_reason = 'Insufficient Coins for hourly billing', last_billed_at = ? WHERE id = ?")
          .run(new Date(nowMs).toISOString(), srv.id);
        db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)')
          .run(
            srv.user_id,
            `Server "${srv.name}" suspended`,
            `Your balance fell below ${srv.hourly_cost} Coins/hr. Earn Coins and click Unsuspend in Servers to resume.`
          );
      });
      tx();
      suspendedCount++;
    }
  }

  return { checked: servers.length, billed: billedCount, suspended: suspendedCount };
}

export function startBillingLoop() {
  setTimeout(() => {
    runHourlyBillingPass().catch((e) => console.error('Billing pass error:', e.message));
  }, 5000);

  setInterval(() => {
    runHourlyBillingPass().catch((e) => console.error('Billing pass error:', e.message));
  }, 60 * 1000);
}
