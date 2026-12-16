// ビート横丁 — Scoped PWA Service Worker (GitHub Pages Subdirectory & Multi-Game Safe)
// Cache version & core file list are automatically synced by scripts/update-pwa-manifest.mjs (npm run build / npm run pwa:sync).

const GAME_ID = 'street-jam';
const CACHE_PREFIX = 'street-jam-pwa-';
const APP_CACHE_VERSION = 'v4.0-74286af280';
const CORE_CACHE = `${CACHE_PREFIX}core-${APP_CACHE_VERSION}`;
const ASSET_CACHE = `${CACHE_PREFIX}assets-${APP_CACHE_VERSION}`;
const FONT_CACHE = `${CACHE_PREFIX}fonts-v1`;

const CORE_FILES = [
  './',
  './index.html',
  './style.css',
  './game.js',
  './art.js',
  './music.js',
  './songs.js',
  './world.js',
  './progress.js',
  './pwa.js',
  './manifest.json',
  './pwa-assets.json',
  './icons/icon.svg',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

const scopedUrl = rel => new URL(rel, self.registration.scope).href;
const isInsideScope = urlHref => urlHref.startsWith(self.registration.scope);

let warmingPromise = null;

async function broadcast(payload) {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clients) {
    try {
      client.postMessage(payload);
    } catch {}
  }
}

async function precacheCoreAtomic() {
  const requests = CORE_FILES.map(rel => ({
    url: scopedUrl(rel),
    req: new Request(scopedUrl(rel), { cache: 'reload' })
  }));

  const responses = await Promise.all(
    requests.map(async ({ url, req }) => {
      const resp = await fetch(req);
      if (!resp || !resp.ok) {
        throw new Error(`Core precache failed (${resp ? resp.status : 'network'}): ${url}`);
      }
      return { url, resp };
    })
  );

  const cache = await caches.open(CORE_CACHE);
  for (const { url, resp } of responses) {
    await cache.put(url, resp);
  }
}

async function warmOfflineAssets() {
  if (warmingPromise) return warmingPromise;
  warmingPromise = (async () => {
    try {
      const manifestUrl = scopedUrl('./pwa-assets.json');
      const coreCache = await caches.open(CORE_CACHE);
      let resp = await coreCache.match(manifestUrl);
      if (!resp) {
        resp = await fetch(manifestUrl, { cache: 'no-store' });
      }
      if (!resp || !resp.ok) return;
      const data = await resp.json();
      const assets = Array.isArray(data?.assetFiles) ? data.assetFiles : [];
      if (!assets.length) return;

      const assetCache = await caches.open(ASSET_CACHE);
      let cached = 0;
      const total = assets.length;
      const toFetch = [];

      for (const rel of assets) {
        const url = scopedUrl(rel);
        const existing = await assetCache.match(url);
        if (existing) {
          cached++;
        } else {
          toFetch.push(url);
        }
      }

      await broadcast({
        type: 'OFFLINE_CACHE_PROGRESS',
        gameId: GAME_ID,
        version: APP_CACHE_VERSION,
        cached,
        total,
        ready: cached >= total
      });

      const BATCH_SIZE = 6;
      for (let i = 0; i < toFetch.length; i += BATCH_SIZE) {
        const batch = toFetch.slice(i, i + BATCH_SIZE);
        await Promise.all(
          batch.map(async url => {
            try {
              const r = await fetch(url, { cache: 'default' });
              if (r && r.ok) {
                await assetCache.put(url, r);
                cached++;
              }
            } catch {
              // Offline or transient asset fetch error: skip safely and retry on next launch
            }
          })
        );
        await broadcast({
          type: 'OFFLINE_CACHE_PROGRESS',
          gameId: GAME_ID,
          version: APP_CACHE_VERSION,
          cached,
          total,
          ready: cached >= total
        });
      }
    } catch {
      // Never break app startup on background asset warming error
    } finally {
      warmingPromise = null;
    }
  })();
  return warmingPromise;
}

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      await precacheCoreAtomic();
      // Only activate immediately on brand-new install (zero active clients).
      // Existing installed sessions wait until the client approves SKIP_WAITING at a safe screen!
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: false });
      if (clients.length === 0) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keep = new Set([CORE_CACHE, ASSET_CACHE, FONT_CACHE]);
      const names = await caches.keys();
      await Promise.all(
        names
          // STRICT MULTI-GAME ISOLATION: ONLY delete caches belonging to ビート横丁 (street-jam)!
          .filter(name => name.startsWith(CACHE_PREFIX) && !keep.has(name))
          .map(name => caches.delete(name))
      );
      await self.clients.claim();
      await broadcast({
        type: 'SW_ACTIVATED',
        gameId: GAME_ID,
        version: APP_CACHE_VERSION
      });
    })()
  );
});

self.addEventListener('message', event => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (msg.type === 'WARM_OFFLINE_ASSETS') {
    event.waitUntil(warmOfflineAssets());
    return;
  }
  if (msg.type === 'GET_SW_STATUS') {
    event.source?.postMessage?.({
      type: 'SW_STATUS',
      gameId: GAME_ID,
      version: APP_CACHE_VERSION,
      cachePrefix: CACHE_PREFIX
    });
  }
});

async function handleNavigation(request) {
  const coreCache = await caches.open(CORE_CACHE);
  const indexUrl = scopedUrl('./index.html');
  // Serve the exact version-locked shell from CORE_CACHE for instant offline boot & zero JS/HTML version skew
  const cached = await coreCache.match(indexUrl, { ignoreSearch: true }) ||
    await coreCache.match(scopedUrl('./'), { ignoreSearch: true });
  if (cached) return cached;
  try {
    const resp = await fetch(request);
    if (resp && resp.ok) {
      await coreCache.put(indexUrl, resp.clone());
    }
    return resp;
  } catch {
    return new Response('Offline — ビート横丁 cached shell unavailable.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function handleScopedAsset(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const isImageAsset = /\/assets\//i.test(path);

  if (isImageAsset) {
    const assetCache = await caches.open(ASSET_CACHE);
    const cached = await assetCache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const resp = await fetch(request);
      if (resp && resp.ok) {
        await assetCache.put(request, resp.clone());
      }
      return resp;
    } catch {
      return new Response('', { status: 503, statusText: 'Offline Asset Unavailable' });
    }
  }

  // Core code / CSS / manifest / icons: strict version-matched Cache-First from CORE_CACHE
  const coreCache = await caches.open(CORE_CACHE);
  const cached = await coreCache.match(request, { ignoreSearch: true });
  if (cached) return cached;

  try {
    const resp = await fetch(request);
    if (resp && resp.ok) {
      await coreCache.put(request, resp.clone());
    }
    return resp;
  } catch {
    return new Response('', { status: 503, statusText: 'Offline Resource Unavailable' });
  }
}

async function handleFontRequest(request) {
  const fontCache = await caches.open(FONT_CACHE);
  const cached = await fontCache.match(request);
  const networkPromise = fetch(request)
    .then(resp => {
      if (resp && (resp.ok || resp.type === 'opaque')) {
        fontCache.put(request, resp.clone()).catch(() => {});
      }
      return resp;
    })
    .catch(() => null);

  if (cached) return cached;
  const networkResp = await networkPromise;
  return networkResp || new Response('', { status: 504, statusText: 'Font Offline' });
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never cache sw.js itself inside SW cache so browser update checks always hit the server
  if (url.href === scopedUrl('./sw.js')) return;

  if (request.mode === 'navigate' && isInsideScope(url.href)) {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (url.origin === self.location.origin && isInsideScope(url.href)) {
    event.respondWith(handleScopedAsset(request));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(handleFontRequest(request));
  }
});
