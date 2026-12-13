const CACHE_VERSION = 'v2';
const SHELL_CACHE_NAME = `readora-shell-${CACHE_VERSION}`;

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

function isDevModulePath(path) {
  return (
    path.startsWith('/src/') ||
    path.startsWith('/@vite/') ||
    path.startsWith('/@react-refresh') ||
    path.startsWith('/@id/') ||
    path.startsWith('/@fs/') ||
    path.startsWith('/node_modules/')
  );
}

function isPermittedStaticAsset(url) {
  if (url.origin !== self.location.origin) {
    return false;
  }
  const path = url.pathname;
  if (path.startsWith('/api/') || path.startsWith('/socket.io/')) {
    return false;
  }
  if (
    path.startsWith('/assets/') ||
    path.startsWith('/icons/') ||
    isDevModulePath(path) ||
    path === '/' ||
    path === '/index.html' ||
    path === '/manifest.webmanifest' ||
    path === '/favicon.svg' ||
    /\.(js|mjs|css|svg|png|woff2|webp|ico)$/i.test(path)
  ) {
    return true;
  }
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL_URLS.map((url) =>
            fetch(url, { cache: 'reload' }).then((resp) => {
              if (resp && resp.ok) {
                return cache.put(url, resp.clone());
              }
              return null;
            }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('readora-shell-') && key !== SHELL_CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // Security invariant: NEVER cache API responses, Socket.IO traffic, or Authorization-bearing requests.
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/socket.io/') ||
    request.headers.has('authorization')
  ) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(SHELL_CACHE_NAME).then((cache) => cache.put('/index.html', copy)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE_NAME);
          const cachedShell = (await cache.match('/index.html')) || (await cache.match('/'));
          if (cachedShell) return cachedShell;
          return new Response('Offline — app shell unavailable', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }),
    );
    return;
  }

  if (!isPermittedStaticAsset(url)) {
    return;
  }

  // Dev module paths keep non-hashed URLs and update optimizeDeps hashes on restart,
  // so use network-first online and fall back to cache only when offline.
  if (isDevModulePath(url.pathname)) {
    event.respondWith(
      caches.open(SHELL_CACHE_NAME).then(async (cache) => {
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok && fresh.type === 'basic') {
            cache.put(request, fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          const cached = await cache.match(request);
          if (cached) return cached;
          return new Response('Asset unavailable offline', { status: 503 });
        }
      }),
    );
    return;
  }

  event.respondWith(
    caches.open(SHELL_CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      const networkFetch = fetch(request)
        .then((resp) => {
          if (resp && resp.ok && resp.type === 'basic') {
            cache.put(request, resp.clone()).catch(() => {});
          }
          return resp;
        })
        .catch(() => null);

      if (cached) {
        return cached;
      }

      const fresh = await networkFetch;
      if (fresh) return fresh;
      return new Response('Asset unavailable offline', { status: 503 });
    }),
  );
});
