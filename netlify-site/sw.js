/* Trading Desk service worker: caches the app shell so the Desk opens fast and works offline
   (lessons, trainer, journal). API calls (/api/*) are never cached here. */
const CACHE = "tdl-shell-81f596abe8de";
const SHELL = ["/","/index.html","/runtime-shim.js","/gate.js","/gate.css","/auth.js","/auth.css","/vendor/supabase-js-2.45.4.min.js","/vendor/lightweight-charts.standalone.production.js","/manifest.webmanifest","/icons/icon.svg","/icons/icon-192.png","/icons/icon-512.png","/icons/apple-touch-icon.png","/legal/disclaimer.html","/legal/privacy.html","/legal/terms.html","/legal/legal.css"];
const FONT_CACHE = "tdl-fonts-v1";
const AUDIO_CACHE = "tdl-audio-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("tdl-shell-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.startsWith("/api/")) return; // always live
    if (url.pathname.startsWith("/audio/")) {
      // narration: cached on first play (runtime cache, not precached)
      e.respondWith(caches.open(AUDIO_CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok && r.status === 200) c.put(req, r.clone()); return r; }))));
      return;
    }
    if (req.mode === "navigate") {
      // network first, so a new build shows up; cached page when offline
      e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put("/index.html", copy)); return r; }).catch(() => caches.match("/index.html")));
      return;
    }
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
    return;
  }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONT_CACHE).then((c) => c.match(req).then((hit) => {
      const net = fetch(req).then((r) => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
  }
});
