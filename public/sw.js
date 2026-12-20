// Changing the name makes the activate step delete older caches.
const CACHE = "zytrixtoken-v2";
const OFFLINE_URL = "/offline";
const PRECACHE = ["/", "/offline", "/manifest.webmanifest", "/icons/icon-192.svg", "/icons/icon-512.svg"];

self.addEventListener("install", (event) => {
  // Cache each file on its own so one failure (for example a redirect) cannot leave /offline missing.
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // API responses hold private member and admin data. Never intercept or cache them.
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).then((res) => {
      save(req, res);
      return res;
    }).catch(async () => (await caches.match(req)) || (await caches.match(OFFLINE_URL)) || offlineResponse()));
    return;
  }

  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/icons") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(caches.match(req).then((cached) => cached || fetch(req).then((res) => { save(req, res); return res; })).catch(() => Response.error()));
    return;
  }

  event.respondWith(fetch(req).then((res) => {
    save(req, res);
    return res;
  }).catch(async () => (await caches.match(req)) || Response.error()));
});

// respondWith() must always get a Response. This is the last resort when nothing is cached.
function offlineResponse() {
  return new Response("You are offline. Please check your connection and try again.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

// Clone before the response is handed to the page: once the page reads the body it cannot be copied.
// Only plain successful responses are stored (not redirects or opaque ones).
function save(req, res) {
  if (!res.ok || res.type !== "basic" || res.redirected) return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
}
