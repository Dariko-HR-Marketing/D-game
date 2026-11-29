/* Tajriba24 service worker (PWA). Maqsad: ilova sifatida o'rnatish va internet yo'qolganda tushunarli sahifa.
 * Xavfsizlik: faqat o'z manzilimizdagi GET so'rovlar; API (boshqa domen), WebSocket va POST'ga tegmaydi. HTML har doim tarmoqdan olinadi
 * (eski versiya qolib ketmasin); keshda faqat oflayn sahifa va ikonka. build belgisi eksportda almashtiriladi — har deploy'da yangi versiya. */
const V = "__BUILD__", SHELL = "t24-shell-" + V, PRE = ["/offline.html", "/icons/icon-192.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("t24-") && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url); if (u.origin !== self.location.origin) return;
  if (r.mode === "navigate") e.respondWith(fetch(r).catch(() => caches.match("/offline.html")));
});
