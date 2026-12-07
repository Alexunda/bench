/**
 * Bench's service worker (ADR 0024). Hand-written: hash routing means one HTML file, so the
 * whole job is "keep every file of this build, serve them when offline, swap builds cleanly".
 *
 * `build/service-worker.ts` copies this into `dist/sw.js` with the two placeholders filled: the
 * build's version and the list of files it is made of. Everything environmental goes through
 * `self`, so `service-worker.test.ts` can run this file against a fake one.
 */

const VERSION = '__BENCH_VERSION__';
const PRECACHE = self.__BENCH_PRECACHE__;
const PREFIX = 'bench-';
const CACHE = `${PREFIX}${VERSION}`;

// Install: fetch every file of this build. If one fails the install fails, and the previous
// build stays in charge — never half a build.
self.addEventListener('install', (event) => {
  event.waitUntil(self.caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

// Activate: drop earlier builds' caches, then take over open pages so the first visit is
// already offline-capable without a reload.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    self.caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
            .map((key) => self.caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// A new build waits until the page says the user chose to reload — a calculator half filled in
// is never swapped out from under them.
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Every page is the same page: the route lives in the hash, which never reaches the server.
  if (request.mode === 'navigate') {
    const shell = new URL('./index.html', self.registration.scope).href;
    event.respondWith(
      self.caches
        .open(CACHE)
        .then((cache) => cache.match(shell))
        .then((cached) => cached ?? self.fetch(request)),
    );
    return;
  }

  // Build files are content-hashed, so a cached one is always right. Anything not in the build
  // (a font format this browser never asks for) goes to the network as usual.
  event.respondWith(
    self.caches
      .open(CACHE)
      .then((cache) => cache.match(request, { ignoreSearch: true }))
      .then((cached) => cached ?? self.fetch(request)),
  );
});
