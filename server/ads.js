import { getSetting, setSetting } from './db.js';

// Ad placements an admin can fill with Adsterra (or any network) code.
// `global` slots are injected once into the page; the rest render in a box.
export const AD_SLOTS = [
  { id: 'social_bar', global: true },
  { id: 'popunder', global: true },
  { id: 'banner_top', global: false },
  { id: 'banner_bottom', global: false },
  { id: 'native', global: false },
  { id: 'direct_link', global: true, link: true },
];

const MAX_CODE_LEN = 20000;

export function readAdConfig() {
  const slots = {};
  for (const s of AD_SLOTS) {
    slots[s.id] = {
      on: getSetting(`ads_${s.id}_on`, '0') === '1',
      code: getSetting(`ads_${s.id}_code`, ''),
    };
  }
  return {
    enabled: getSetting('ads_enabled', '0') === '1',
    on_public: getSetting('ads_on_public', '0') === '1',
    direct_link_every: Number(getSetting('ads_direct_link_every', '30')) || 30,
    slots,
  };
}

export function writeAdConfig(body = {}) {
  if (body.enabled !== undefined) setSetting('ads_enabled', body.enabled ? '1' : '0');
  if (body.on_public !== undefined) setSetting('ads_on_public', body.on_public ? '1' : '0');
  if (body.direct_link_every !== undefined) {
    const mins = Math.round(Number(body.direct_link_every));
    if (!Number.isFinite(mins) || mins < 1 || mins > 1440) throw new Error('Smartlink interval must be 1 to 1440 minutes');
    setSetting('ads_direct_link_every', String(mins));
  }
  const slots = body.slots || {};
  for (const s of AD_SLOTS) {
    const v = slots[s.id];
    if (!v) continue;
    if (v.on !== undefined) setSetting(`ads_${s.id}_on`, v.on ? '1' : '0');
    if (typeof v.code === 'string') {
      if (v.code.length > MAX_CODE_LEN) throw new Error(`Ad code for ${s.id} is too long`);
      if (s.link && v.code.trim() && !/^https:\/\/[^\s"'<>]+$/i.test(v.code.trim())) {
        throw new Error('Smartlink must be a single https:// link');
      }
      setSetting(`ads_${s.id}_code`, v.code.trim());
    }
  }
}

// What a visitor's browser should load: only switched-on slots that have code.
export function adsForViewer(user) {
  const cfg = readAdConfig();
  const off = { enabled: false, on_public: false, slots: {} };
  if (!cfg.enabled) return off;
  if (user && user.ad_free) return off;
  const slots = {};
  for (const s of AD_SLOTS) {
    const v = cfg.slots[s.id];
    if (v.on && v.code) slots[s.id] = v.code;
  }
  return {
    enabled: Object.keys(slots).length > 0,
    on_public: cfg.on_public,
    direct_link_every: cfg.direct_link_every,
    slots,
  };
}
