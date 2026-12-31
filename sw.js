// Network pehle, offline ho to cache
const CACHE = 'zara-v3';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/storage.js', 'js/voice.js', 'js/avatar.js', 'js/ai/provider.js', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match(e.request)));
});
