import React from 'react';

export function gameImage(egg) {
  const name = String(egg?.name || '').toLowerCase();
  if (name.includes('ark')) return '/media/ark.jpg';
  if (name.includes('rust')) return '/media/rust.jpg';
  if (name.includes('garry')) return '/media/garrys-mod.jpg';
  if (name.includes('insurgency')) return '/media/insurgency.jpg';
  if (name.includes('team fortress')) return '/media/team-fortress.jpg';
  if (/mumble|teamspeak|voice/.test(name)) return '/media/voice.jpg';
  if (/minecraft|forge|paper|sponge|bungee/.test(name) || /minecraft/i.test(egg?.nest_name || '')) return '/hero-minecraft.jpg';
  return null;
}

export function GameArtwork({ egg }) {
  const src = gameImage(egg);
  return (
    <div className="vx-game-art">
      {src ? (
        <img src={src} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      ) : (
        <span className="vx-art-fallback">{egg.name}</span>
      )}
    </div>
  );
}

function country(node) {
  const raw = String(node.country_code || '').trim().toUpperCase();
  if (raw === 'US' || raw === 'USA') return 'US';
  if (raw === 'SG') return 'SG';
  if (raw === 'IN') return 'IN';
  const name = `${node.display_name || ''} ${node.location_short || ''} ${node.name || ''} ${node.region_label || ''}`.toLowerCase();
  if (/sing|sg/.test(name)) return 'SG';
  if (/\bus\b|usa|united states|america|na-east|na-west|na-central/.test(name)) return 'US';
  if (/india|mumbai|delhi|asia-south|\bin\b/.test(name)) return 'IN';
  return raw || 'GL';
}

export function locationName(node) {
  const code = country(node);
  if (code === 'SG') return 'Singapore';
  if (code === 'US') {
    const d = String(node.display_name || '').trim();
    return !d || /^us(\s+cen)?$/i.test(d) ? 'United States' : d;
  }
  return node.display_name || node.location_short;
}

export function locationSubtitle(node) {
  const code = country(node);
  if (code === 'SG') return 'Singapore · Asia Pacific';
  if (code === 'IN') return 'India · Asia Pacific';
  if (code === 'US') return 'United States · North America';
  return node.subtitle || node.location_long;
}

export function locationImage(node) {
  const code = country(node);
  return code === 'SG'
    ? '/media/singapore.jpg'
    : code === 'IN'
    ? '/media/india.jpg'
    : code === 'US'
    ? '/media/us.jpg'
    : null;
}

export function LocationArtwork({ node, ping }) {
  const code = country(node);
  const src = locationImage(node);

  const alt =
    code === 'SG'
      ? 'Singapore skyline'
      : code === 'IN'
      ? 'Taj Mahal in India'
      : code === 'US'
      ? 'New York City skyline in the United States'
      : node.name;

  let pingLabel = 'Measuring...';
  let pingTone = 'is-pending';
  if (ping) {
    if (ping.ms === null || ping.ms === undefined) {
      pingLabel = 'Unreachable';
      pingTone = 'is-bad';
    } else {
      pingLabel = `${ping.ms} ms`;
      pingTone = ping.ms < 90 ? 'is-good' : ping.ms < 180 ? 'is-mid' : 'is-bad';
    }
  }

  return (
    <div className="vx-location-art">
      {src && (
        <img
          src={src}
          alt={alt}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
      )}
      <span className={`vx-ping-tag ${pingTone}`} title="Live latency from your connection">
        <span className="vx-ping-dot" />
        <span>{pingLabel}</span>
      </span>
      <span className="vx-region-tag">
        {node.maintenance ? 'MAINTENANCE' : 'SERVER LOCATION'}
      </span>
    </div>
  );
}

export function CountryFlag({ node }) {
  const code = country(node);
  return (
    <span className={`vx-country-flag vx-flag-${code.toLowerCase()}`} aria-label={code}>
      {code === 'SG' ? '☾' : code === 'IN' ? '◉' : code === 'US' ? '★' : code}
    </span>
  );
}
