import { db, getSetting } from './db.js';

function getBaseConfig() {
  const url = (getSetting('panel_url', 'https://fp.volyxhost.com') || '').replace(/\/+$/, '');
  const key = (getSetting('panel_api_key', '') || '').trim();
  if (!url || !key) {
    throw new Error('Pterodactyl Application API key is not configured yet (set it in Admin → Panel & Nodes).');
  }
  return { url, key };
}

export async function pteroRequest(method, endpoint, body = null, override = null) {
  const cfg = override || getBaseConfig();
  const baseUrl = cfg.url.replace(/\/+$/, '');
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${cfg.key}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const detail = data?.errors?.map((e) => e.detail).join('; ') || data?.message || text || `HTTP ${res.status}`;
    throw new Error(`Pterodactyl API error (${res.status}): ${detail}`);
  }
  return data;
}

function guessCountryAndRegion(shortCode, longName, nodeName) {
  const txt = `${shortCode} ${longName} ${nodeName}`.toLowerCase();
  if (txt.includes('in') || txt.includes('india') || txt.includes('mumbai') || txt.includes('delhi') || txt.includes('local')) {
    return { country_code: 'IN', region_label: 'asia-south' };
  }
  if (txt.includes('sg') || txt.includes('singapore')) return { country_code: 'SG', region_label: 'asia-southeast' };
  if (txt.includes('de') || txt.includes('germany') || txt.includes('eu')) return { country_code: 'DE', region_label: 'eu-central' };
  if (txt.includes('uk') || txt.includes('london')) return { country_code: 'GB', region_label: 'eu-west' };
  if (txt.includes('us') || txt.includes('america') || txt.includes('ny')) return { country_code: 'US', region_label: 'na-east' };
  if (txt.includes('au') || txt.includes('sydney')) return { country_code: 'AU', region_label: 'oceania' };
  return { country_code: 'IN', region_label: 'asia-south' };
}

function categorizeEgg(nestName, eggName) {
  const txt = `${nestName} ${eggName}`.toLowerCase();
  if (txt.includes('bot') || txt.includes('node') || txt.includes('python') || txt.includes('discord') || txt.includes('app')) {
    return 'Applications';
  }
  if (txt.includes('bungee') || txt.includes('velocity') || txt.includes('waterfall') || txt.includes('proxy')) {
    return 'Proxies';
  }
  return 'Game Servers';
}

export async function testAndSyncCatalog(override = null) {
  const locationsRes = await pteroRequest('GET', '/api/application/locations?per_page=100', null, override);
  const locationsMap = new Map();
  for (const item of locationsRes?.data || []) {
    const a = item.attributes;
    locationsMap.set(a.id, { short: a.short, long: a.long || a.short });
  }

  const nodesRes = await pteroRequest('GET', '/api/application/nodes?per_page=100', null, override);
  const existingNodes = new Map(
    db.prepare('SELECT * FROM nodes_cache').all().map((r) => [r.ptero_node_id, r])
  );

  const syncedNodes = [];
  for (const item of nodesRes?.data || []) {
    const a = item.attributes;
    const loc = locationsMap.get(a.location_id) || { short: 'local', long: 'Local' };
    let freeAllocs = 0;
    let totalAllocs = 0;
    try {
      let page = 1;
      while (page <= 10) {
        const allocs = await pteroRequest('GET', `/api/application/nodes/${a.id}/allocations?per_page=100&page=${page}`, null, override);
        const list = allocs?.data || [];
        totalAllocs += list.length;
        freeAllocs += list.filter((x) => !x.attributes.assigned).length;
        const totalPages = allocs?.meta?.pagination?.total_pages || 1;
        if (page >= totalPages) break;
        page++;
      }
    } catch {
      // Non-fatal if allocations paging fails
    }

    const prev = existingNodes.get(a.id);
    const geo = guessCountryAndRegion(loc.short, loc.long, a.name);
    const row = {
      ptero_node_id: a.id,
      location_id: a.location_id,
      location_short: loc.short,
      location_long: loc.long,
      name: a.name,
      fqdn: a.fqdn,
      memory: a.memory,
      memory_allocated: a.allocated_resources?.memory || 0,
      disk: a.disk,
      disk_allocated: a.allocated_resources?.disk || 0,
      free_allocations: freeAllocs,
      total_allocations: totalAllocs,
      maintenance: a.maintenance_mode ? 1 : 0,
      enabled: prev ? prev.enabled : 1,
      display_name: prev?.display_name || (geo.country_code === 'IN' ? 'India' : a.name),
      subtitle: prev?.subtitle || (geo.country_code === 'IN' ? 'India • Asia' : loc.long),
      country_code: prev?.country_code || geo.country_code,
      region_label: prev?.region_label || geo.region_label,
      max_slots: prev?.max_slots || Math.max(totalAllocs, 50),
    };
    db.prepare(`
      INSERT INTO nodes_cache (
        ptero_node_id, location_id, location_short, location_long, name, fqdn,
        memory, memory_allocated, disk, disk_allocated, free_allocations, total_allocations,
        maintenance, enabled, display_name, subtitle, country_code, region_label, max_slots
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(ptero_node_id) DO UPDATE SET
        location_id = excluded.location_id,
        location_short = excluded.location_short,
        location_long = excluded.location_long,
        name = excluded.name,
        fqdn = excluded.fqdn,
        memory = excluded.memory,
        memory_allocated = excluded.memory_allocated,
        disk = excluded.disk,
        disk_allocated = excluded.disk_allocated,
        free_allocations = excluded.free_allocations,
        total_allocations = excluded.total_allocations,
        maintenance = excluded.maintenance
    `).run(
      row.ptero_node_id, row.location_id, row.location_short, row.location_long, row.name, row.fqdn,
      row.memory, row.memory_allocated, row.disk, row.disk_allocated, row.free_allocations, row.total_allocations,
      row.maintenance, row.enabled, row.display_name, row.subtitle, row.country_code, row.region_label, row.max_slots
    );
    syncedNodes.push(row);
  }

  const nestsRes = await pteroRequest('GET', '/api/application/nests?per_page=100', null, override);
  const existingEggs = new Map(
    db.prepare('SELECT * FROM eggs_cache').all().map((r) => [r.ptero_egg_id, r])
  );
  const syncedEggs = [];
  for (const nestItem of nestsRes?.data || []) {
    const nest = nestItem.attributes;
    const eggsRes = await pteroRequest('GET', `/api/application/nests/${nest.id}/eggs?include=variables&per_page=100`, null, override);
    for (const eggItem of eggsRes?.data || []) {
      const e = eggItem.attributes;
      const vars = {};
      for (const v of e.relationships?.variables?.data || []) {
        const va = v.attributes;
        vars[va.env_variable] = va.default_value ?? '';
      }
      const prev = existingEggs.get(e.id);
      const row = {
        ptero_egg_id: e.id,
        nest_id: nest.id,
        nest_name: nest.name,
        name: e.name,
        description: e.description || '',
        docker_image: e.docker_image,
        startup: e.startup,
        environment_json: JSON.stringify(vars),
        enabled: prev ? prev.enabled : 1,
        category: prev?.category || categorizeEgg(nest.name, e.name),
      };
      db.prepare(`
        INSERT INTO eggs_cache (
          ptero_egg_id, nest_id, nest_name, name, description,
          docker_image, startup, environment_json, enabled, category
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(ptero_egg_id) DO UPDATE SET
          nest_id = excluded.nest_id,
          nest_name = excluded.nest_name,
          name = excluded.name,
          description = excluded.description,
          docker_image = excluded.docker_image,
          startup = excluded.startup,
          environment_json = excluded.environment_json
      `).run(
        row.ptero_egg_id, row.nest_id, row.nest_name, row.name, row.description,
        row.docker_image, row.startup, row.environment_json, row.enabled, row.category
      );
      syncedEggs.push(row);
    }
  }

  return { nodes: syncedNodes.length, eggs: syncedEggs.length, locations: locationsMap.size };
}

export async function ensurePteroUser(user, rawPassword = null) {
  if (user.ptero_user_id) {
    try {
      const existing = await pteroRequest('GET', `/api/application/users/${user.ptero_user_id}`);
      return existing.attributes;
    } catch {
      // Fall through to search/create
    }
  }

  const found = await pteroRequest('GET', `/api/application/users?filter[email]=${encodeURIComponent(user.email)}`);
  if (found?.data?.length) {
    const a = found.data[0].attributes;
    db.prepare('UPDATE users SET ptero_user_id = ?, ptero_username = ? WHERE id = ?').run(a.id, a.username, user.id);
    return a;
  }

  const cleanUsername = (user.username || user.email.split('@')[0])
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .slice(0, 20) || `user${user.id}`;
  const uniqueUsername = `${cleanUsername}_${user.id}`;
  const payload = {
    email: user.email,
    username: uniqueUsername,
    first_name: cleanUsername,
    last_name: 'VolyxHost',
  };
  if (rawPassword) payload.password = rawPassword;

  const created = await pteroRequest('POST', '/api/application/users', payload);
  const a = created.attributes;
  db.prepare('UPDATE users SET ptero_user_id = ?, ptero_username = ? WHERE id = ?').run(a.id, a.username, user.id);
  return a;
}

export async function resetPteroPassword(user, newPassword) {
  const pUser = await ensurePteroUser(user);
  await pteroRequest('PATCH', `/api/application/users/${pUser.id}`, {
    email: pUser.email,
    username: pUser.username,
    first_name: pUser.first_name || 'User',
    last_name: pUser.last_name || 'VolyxHost',
    language: pUser.language || 'en',
    password: newPassword,
  });
  return pUser;
}

export async function findFreeAllocation(nodeId) {
  let page = 1;
  while (page <= 20) {
    const res = await pteroRequest('GET', `/api/application/nodes/${nodeId}/allocations?per_page=100&page=${page}`);
    const free = (res?.data || []).find((x) => !x.attributes.assigned);
    if (free) return free.attributes;
    const totalPages = res?.meta?.pagination?.total_pages || 1;
    if (page >= totalPages) break;
    page++;
  }
  throw new Error('No free server ports (allocations) left on this node. Add more ports in fp.volyxhost.com Admin → Nodes → Allocations.');
}

export async function createPteroServer({ pteroUserId, name, egg, nodeId, ramMb, cpuPct, diskMb, backupSlots = 0, allocationSlots = 0 }) {
  const alloc = await findFreeAllocation(nodeId);
  let env = {};
  try {
    env = JSON.parse(egg.environment_json || '{}');
  } catch {
    env = {};
  }
  const body = {
    name,
    user: pteroUserId,
    egg: egg.ptero_egg_id,
    docker_image: egg.docker_image,
    startup: egg.startup,
    environment: env,
    limits: {
      memory: ramMb,
      swap: 0,
      disk: diskMb,
      io: 500,
      cpu: cpuPct,
    },
    feature_limits: {
      databases: 1,
      allocations: 1 + allocationSlots,
      backups: backupSlots,
    },
    allocation: {
      default: alloc.id,
    },
  };
  const created = await pteroRequest('POST', '/api/application/servers', body);
  return { server: created.attributes, alloc };
}

export async function updatePteroServerBuild(pteroServerId, { allocationId, ramMb, cpuPct, diskMb, backupSlots = 0, allocationSlots = 0 }) {
  return pteroRequest('PATCH', `/api/application/servers/${pteroServerId}/build`, {
    allocation: allocationId,
    memory: ramMb,
    swap: 0,
    disk: diskMb,
    io: 500,
    cpu: cpuPct,
    feature_limits: {
      databases: 1,
      allocations: 1 + allocationSlots,
      backups: backupSlots,
    },
  });
}

export async function deletePteroServer(pteroServerId) {
  return pteroRequest('DELETE', `/api/application/servers/${pteroServerId}/force`);
}

export async function suspendPteroServer(pteroServerId) {
  return pteroRequest('POST', `/api/application/servers/${pteroServerId}/suspend`);
}

export async function unsuspendPteroServer(pteroServerId) {
  return pteroRequest('POST', `/api/application/servers/${pteroServerId}/unsuspend`);
}
