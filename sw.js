// Offline-Cache für Gym Log. Bei Änderungen an den Dateien die Versionsnummer erhöhen.
const CACHE = 'gym-log-v21';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './sounds/schreibmaschine.wav', './sounds/triangel.wav', './fonts/barlow-400.woff2', './fonts/barlow-500.woff2', './fonts/barlow-600.woff2', './fonts/barlow-condensed-600.woff2', './fonts/barlow-condensed-700.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const ok = url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!ok) return;
  // Ausdrückliche Update-Prüfungen der Seite (no-store/reload) immer direkt ans Netz.
  if (req.cache === 'no-store' || req.cache === 'reload') return;
  // Sofort aus dem Cache starten, im Hintergrund aktualisieren; bei neuer Version Seite informieren.
  let finish; e.waitUntil(new Promise(r => { finish = r; }));
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req.url, {cache: 'no-cache'}).then(async res => {
      if (res.ok) {
        const old = hit ? await hit.clone().text() : null;
        await c.put(req, res.clone());
        if (old !== null && req.mode === 'navigate' && old !== await res.clone().text()) {
          const cl = await self.clients.matchAll();
          cl.forEach(x => x.postMessage('updated'));
        }
      }
      return res;
    }).catch(() => hit || c.match('./index.html'));
    net.finally(finish);
    return hit || net;
  }).catch(err => { finish(); throw err; }));
});
