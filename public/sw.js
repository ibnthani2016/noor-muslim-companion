/**
 * Noor Companion — Offline App-Shell Service Worker
 * Scope-aware so it works identically on Cloudflare Workers (`/`), localhost (`/`), and GitHub Pages (`/noor-muslim-companion/`).
 * Leaves `noor-quran-audio-v1` and `noor-athan-audio-v3` untouched so user-downloaded audio persists across app updates.
 */

const SHELL_CACHE = "noor-app-shell-v49";
const ATHAN_CACHE = "noor-athan-audio-v3";
const PROTECTED_CACHES = new Set([
  SHELL_CACHE,
  "noor-quran-audio-v1",
  ATHAN_CACHE,
  "noor-muaalem-model-v1",
  "noor-litert-wasm-v1",
]);

function getScopeRoot() {
  try {
    return new URL(self.registration.scope).pathname;
  } catch {
    return "/";
  }
}

self.addEventListener("install", (event) => {
  const root = getScopeRoot();
  const coreAssets = [
    root,
    `${root}manifest.json`,
    `${root}icons/icon-192.png`,
    `${root}icons/icon-512.png`,
    `${root}icons/apple-touch-icon.png`,
    `${root}data/quran-uthmani-sahih-v1.json`,
    `${root}audio/pcm-worklet.js`,
  ];

  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(coreAssets.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (!PROTECTED_CACHES.has(key)) {
              return caches.delete(key);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Same-origin bundled Athan audio -> persist across shell updates (skip Range seeks)
  if (url.pathname.includes("/audio/athan_") && !req.headers.has("range")) {
    event.respondWith(
      caches.open(ATHAN_CACHE).then(async (cache) => {
        const cached = await cache.match(req.url);
        if (cached) return cached;
        try {
          const net = await fetch(req);
          if (net && net.status === 200) {
            cache.put(req.url, net.clone());
          }
          return net;
        } catch {
          return Response.error();
        }
      })
    );
    return;
  }

  // 1. HTML Navigation Requests -> Network-First, falling back to cached app shell
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(getScopeRoot(), copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          return (
            (await cache.match(req)) ||
            (await cache.match(getScopeRoot())) ||
            Response.error()
          );
        })
    );
    return;
  }

  // 2. Same-Origin Static Chunks (`/_next/static/`, self-hosted woff2 fonts, icons, manifest) -> Stale-While-Revalidate
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      const networkPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            cache.put(req, res.clone());
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkPromise;
    })
  );
});
