/* Service worker: cache cangkang aplikasi (HTML/CSS/JS) agar buka ulang instan. Data API TIDAK di-cache di sini. */
const V = 'pp-shell-v1';
const SHELL = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/core.js', 'js/export.js', 'js/public.js', 'js/admin.js', 'js/admin2.js', 'js/boot.js', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API & font/gambar eksternal lewat jaringan
  // stale-while-revalidate: tampil dari cache seketika, perbarui di belakang layar
  e.respondWith(caches.open(V).then(c => c.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
