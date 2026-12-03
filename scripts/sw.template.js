/* Village People app-shell service worker. The build copies this file to public/sw.js with SW_VERSION injected. */
const SW_VERSION = "__SW_VERSION__";
const SHELL_CACHE = `shell-${SW_VERSION}`;
const STATIC_CACHE = `static-${SW_VERSION}`;
const SHELL_URLS = ["/", "/offering", "/village", "/calm", "/settings", "/pdfjs/pdf.worker.min.mjs"];
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // Sequential, and every response body is consumed: an unread body keeps its HTTP connection busy
      // and stalls the install once the per-host connection pool is exhausted.
      for (const url of SHELL_URLS) {
        try {
          const res = await fetch(url, { credentials: "same-origin" });
          if (res.ok) await cache.put(url, res);
          else await res.body?.cancel();
        } catch (error) {
          console.warn("[sw] precache skipped", url, error);
        }
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, STATIC_CACHE]);
      const names = await caches.keys();
      await Promise.all(names.filter((n) => !keep.has(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

function networkFirst(request, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false;
    const fallback = async () => (await caches.match(request)) || (await caches.match("/")) || Response.error();
    const timer = setTimeout(async () => {
      if (settled) return;
      const cached = await caches.match(request);
      if (cached && !settled) {
        settled = true;
        resolve(cached);
      }
    }, timeoutMs);
    fetch(request)
      .then(async (res) => {
        clearTimeout(timer);
        if (res.ok) {
          const copy = res.clone();
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(request, copy);
        }
        if (!settled) {
          settled = true;
          resolve(res);
        }
      })
      .catch(async () => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(await fallback());
        }
      });
  });
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) {
    const cache = await caches.open(STATIC_CACHE);
    await cache.put(request, res.clone());
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // API responses are never cached and pass through untouched.
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/pdfjs/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, NETWORK_TIMEOUT_MS));
  }
});
