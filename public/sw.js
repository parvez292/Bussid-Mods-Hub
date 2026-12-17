/*
 * BUSSID Mods Hub — service worker.
 * Registered by public/legacy/02-sw-register.js as ./sw.js (scope = the folder the site is served from).
 *
 *  - Precache : the app shell (index.html, bundled JS/CSS, legacy scripts, icons, manifest). The list is
 *               injected at build time by the `pwaServiceWorker` plugin in vite.config.js.
 *  - Pages    : network-first, falling back to the cached shell when offline.
 *  - Same-origin static files : stale-while-revalidate.
 *  - Pinned third-party libs (Firebase SDK, EmailJS, Google Fonts): cached after first use so the app can start offline.
 *  - NEVER cached: Firestore / Auth / Firebase APIs, image-upload APIs, bots, AI endpoint, user content.
 *  - Push     : generic `push` + `notificationclick` handlers (works with FCM payloads once push is configured).
 */
const VERSION = '__SW_VERSION__';
const SHELL_CACHE = 'bmh-shell-' + VERSION;
const RUNTIME_CACHE = 'bmh-runtime-v1';
const PRECACHE = /*__PRECACHE_LIST__*/[];

const CACHEABLE_THIRD_PARTY = [
  /^https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/.+\.js$/,
  /^https:\/\/cdn\.jsdelivr\.net\/npm\/@emailjs\//,
  /^https:\/\/fonts\.googleapis\.com\//,
  /^https:\/\/fonts\.gstatic\.com\//,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      // one missing file must not break installation
      Promise.all(PRECACHE.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bmh-shell-') && k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Page navigations: network first, offline -> cached shell
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then((c) => c.put(new URL('./', self.registration.scope).href, copy));
        return res;
      }).catch(async () => (await caches.match(new URL('./', self.registration.scope).href)) || (await caches.match(new URL('index.html', self.registration.scope).href)) || Response.error())
    );
    return;
  }

  // Same-origin static files: stale-while-revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then((c) => c.put(req, copy)); }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  // Pinned third-party libraries / fonts: cache-first
  if (CACHEABLE_THIRD_PARTY.some((re) => re.test(req.url))) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(req).then((hit) => hit || fetch(req).then((res) => { cache.put(req, res.clone()); return res; }))
      )
    );
  }
  // everything else (Firestore, Auth, uploads, APIs, images from users) goes straight to the network
});

/* ---- Push notifications (inactive until the page enables FCM; no change needed here afterwards) ---- */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { notification: { body: event.data && event.data.text() } }; }
  const n = data.notification || {};
  const d = data.data || {};
  const title = n.title || d.title || 'BUSSID Mods Hub';
  event.waitUntil(self.registration.showNotification(title, {
    body: n.body || d.body || '',
    icon: n.icon || d.icon || 'icon-192.png',
    badge: 'icons/favicon-48.png',
    data: { url: d.url || d.link || (data.fcmOptions && data.fcmOptions.link) || './' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
    for (const w of wins) if (w.url.startsWith(self.registration.scope) && 'focus' in w) return w.focus();
    return self.clients.openWindow(target);
  }));
});
