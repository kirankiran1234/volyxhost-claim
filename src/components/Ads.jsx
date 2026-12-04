import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const AdsContext = createContext({ ads: null, reload: () => {} });

export function AdsProvider({ children }) {
  const { user } = useAuth();
  const [ads, setAds] = useState(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch('/api/public/ads', { credentials: 'include', cache: 'no-store' });
      setAds(res.ok ? await res.json() : null);
    } catch {
      setAds(null);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload, user?.id, user?.ad_free]);

  return <AdsContext.Provider value={{ ads, reload }}>{children}</AdsContext.Provider>;
}

export function useAds() {
  return useContext(AdsContext);
}

// Re-create <script> tags so the browser actually runs them.
function injectHtml(target, html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  for (const node of Array.from(tpl.content.childNodes)) {
    if (node.nodeName === 'SCRIPT') {
      const s = document.createElement('script');
      for (const attr of Array.from(node.attributes)) s.setAttribute(attr.name, attr.value);
      s.text = node.textContent;
      target.appendChild(s);
    } else {
      target.appendChild(node);
    }
  }
}

const injectedGlobals = new Set();

// Social bar / popunder: page-wide scripts, loaded once per page load.
export function GlobalAds({ allowed }) {
  const { ads } = useAds();
  useEffect(() => {
    if (!allowed || !ads?.enabled) return;
    for (const id of ['social_bar', 'popunder']) {
      const code = ads.slots?.[id];
      if (code && !injectedGlobals.has(id)) {
        injectedGlobals.add(id);
        const holder = document.createElement('div');
        holder.dataset.vxAd = id;
        document.body.appendChild(holder);
        injectHtml(holder, code);
      }
    }
  }, [allowed, ads]);

  // Smartlink: opens in a new tab on a user's click, at most once per interval.
  const allowedRef = useRef(allowed);
  allowedRef.current = allowed;
  const link = ads?.enabled ? ads.slots?.direct_link : null;
  const everyMs = (ads?.direct_link_every || 30) * 60 * 1000;
  useEffect(() => {
    if (!link) return undefined;
    const onClick = (e) => {
      if (!allowedRef.current || e.button !== 0) return;
      const last = Number(localStorage.getItem('vx_sl_at') || 0);
      if (Date.now() - last < everyMs) return;
      localStorage.setItem('vx_sl_at', String(Date.now()));
      window.open(link, '_blank', 'noopener');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [link, everyMs]);

  return null;
}

function readSize(code) {
  const w = code.match(/['"]?width['"]?\s*[:=]\s*['"]?(\d{2,4})/i);
  const h = code.match(/['"]?height['"]?\s*[:=]\s*['"]?(\d{2,4})/i);
  if (w && h) return { w: Number(w[1]), h: Number(h[1]) };
  return null;
}

function frameDoc(code, centered) {
  const layout = centered ? 'body{display:flex;justify-content:center}' : '';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="dark"><style>:root{color-scheme:dark}html,body{margin:0;padding:0;background:transparent;color:#ededed;font-family:Outfit,Inter,system-ui,sans-serif;overflow:hidden}${layout}</style></head><body>${code}</body></html>`;
}

// One ad box. Banners keep their native size and scale down on narrow screens;
// native ads grow to fit their content.
export function AdSlot({ slot, className = '' }) {
  const { ads } = useAds();
  const code = ads?.enabled ? ads.slots?.[slot] : null;
  const wrapRef = useRef(null);
  const frameRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [autoHeight, setAutoHeight] = useState(0);
  const size = code ? readSize(code) : null;

  useLayoutEffect(() => {
    if (!size || !wrapRef.current) return undefined;
    const el = wrapRef.current;
    const fit = () => setScale(Math.min(1, el.clientWidth / size.w));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [size?.w]);

  useEffect(() => {
    if (!code || size) return undefined;
    const measure = () => {
      try {
        const body = frameRef.current?.contentDocument?.body;
        if (body) setAutoHeight(body.scrollHeight);
      } catch {}
    };
    const t = setInterval(measure, 800);
    const stop = setTimeout(() => clearInterval(t), 20000);
    return () => {
      clearInterval(t);
      clearTimeout(stop);
    };
  }, [code, size]);

  if (!code) return null;

  return (
    <div className={`vx-ad ${className}`} data-empty={!size && autoHeight < 10}>
      <div className="vx-ad-label">Advertisement</div>
      <div ref={wrapRef} className="vx-ad-box" style={size ? { height: size.h * scale } : undefined}>
        <iframe
          ref={frameRef}
          title="Advertisement"
          srcDoc={frameDoc(code, Boolean(size))}
          scrolling="no"
          style={
            size
              ? { width: size.w, height: size.h, transform: `scale(${scale})`, transformOrigin: 'top center' }
              : { width: '100%', height: autoHeight }
          }
        />
      </div>
    </div>
  );
}
