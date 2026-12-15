// Service Worker: App offline verfügbar machen.
// App-Dateien: erst Netz (damit Updates sofort ankommen), sonst Cache.
// Audio: Dateinamen ändern sich nie -> direkt aus dem Cache, alle werden bei der Installation vorgeladen.
importScripts('js/audio-map.js', 'js/real-audio.js');
const CACHE = 'darija-v8';
const AUDIO_CACHE = 'darija-audio-v1';
const SHELL = ['./', 'index.html', 'manifest.json', 'css/style.css', 'js/data.js', 'js/scenes.js', 'js/srs.js', 'js/speech.js', 'js/audio-map.js', 'js/real-audio.js', 'js/app.js', 'js/reels.js', 'js/stats.js', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await caches.open(CACHE).then(c => c.addAll(SHELL));
    const ac = await caches.open(AUDIO_CACHE);
    const have = new Set((await ac.keys()).map(r => new URL(r.url).pathname));
    await Promise.all(Object.values(AUDIO_MAP).concat(REAL_CREDITS.map(c => c.f)).filter(f => !have.has(new URL(f, location).pathname)).map(f => ac.add(f).catch(() => { })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== AUDIO_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/audio/')) {
    e.respondWith(caches.open(AUDIO_CACHE).then(async c => {
      const hit = await c.match(url.pathname, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(url.href); // ganze Datei holen (ohne Range), dann merken
      if (res.status === 200) c.put(url.pathname, res.clone());
      return res;
    }));
    return;
  }
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
