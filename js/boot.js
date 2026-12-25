/* boot.js — titik awal aplikasi: tautan ?p=slug, service worker, pemanasan backend, render rute pertama. */
(function (w) {
  'use strict';
  const APP = w.APP;
  // Tautan unik per Puskesmas: index.html?p=kalomdol → #/p/kalomdol
  try {
    const u = new URL(location.href), p = u.searchParams.get('p');
    if (p && /^[a-z0-9-]{2,40}$/i.test(p)) { u.searchParams.delete('p'); history.replaceState(null, '', u.pathname + (u.search || '') + '#/p/' + p.toLowerCase()); }
  } catch (e) { }
  if (!APP.gasUrl()) {
    document.addEventListener('DOMContentLoaded', () => setTimeout(() => APP.toast('GAS_URL belum diisi di js/config.js — data belum dapat dimuat.', 'warn', 9000), 400));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  function start() {
    if (!location.hash) history.replaceState(null, '', location.pathname + location.search + '#/');
    APP.render();
    // pemanasan ringan backend + prefetch katalog saat browser senggang
    const idle = w.requestIdleCallback || (f => setTimeout(f, 1200));
    idle(() => { if (APP.gasUrl()) { APP.swr('cat', 'katalog', {}, { ttl: 300000 }).catch(() => { }); } });
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(() => { });
  }
})(window);
