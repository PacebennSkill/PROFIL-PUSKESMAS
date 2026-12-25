/* core.js — fondasi: util, penyimpanan lokal, API (GAS REST), SWR cache, router, modal/toast.
   Prinsip kecepatan: render dari cache lokal SEKETIKA, validasi ke server di latar belakang,
   permintaan kembar digabung, tulis memakai optimistic UI. */
(function (w) {
  'use strict';
  const APP = w.APP = { acts: {}, ins: {}, chs: {}, forms: {}, pf: {}, nav: 0, layout: '', st: null, pending: 0 };
  const d = document;

  // ---------- util ----------
  APP.gasUrl = () => (typeof GAS_URL === 'undefined' ? '' : GAS_URL);
  APP.$ = (s, r) => (r || d).querySelector(s);
  APP.$$ = (s, r) => Array.from((r || d).querySelectorAll(s));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  APP.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
  APP.ic = (n, c) => '<svg class="ic ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  const nfm = new Intl.NumberFormat('id-ID');
  APP.nf = n => nfm.format(Number(n) || 0);
  APP.num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[^\d-]/g, ''), 10); return isFinite(n) ? n : 0; };
  APP.debounce = (f, ms) => { let t; return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(() => f.apply(c, a), ms); }; };
  APP.uid = () => { const a = new Uint8Array(8); (w.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256); return Array.from(a, b => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-4); };
  APP.slug = s => String(s || '').toLowerCase().replace(/^puskesmas\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  APP.date = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + ' ' + BLN[+m[2] - 1] + ' ' + m[1] : ''; };
  APP.initials = s => String(s || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || '?';
  APP.thisYear = () => new Date().getFullYear();
  APP.safeUrl = u => /^https:\/\//i.test(u || '') ? u : '';
  APP.pct = (a, b) => b ? Math.round(a * 1000 / b) / 10 : 0;

  // parsing teks tersimpan di Sheets
  APP.parseVisiMisi = t => {
    t = String(t || ''); const m = t.split(/\n?MISI:\s*\n?/i);
    const visi = m[0].replace(/^VISI:\s*/i, '').trim();
    const misi = (m[1] || '').split('\n').map(x => x.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
    return { visi, misi };
  };
  APP.packVisiMisi = (visi, misiLines) => {
    const mi = String(misiLines || '').split('\n').map(x => x.trim()).filter(Boolean);
    visi = String(visi || '').trim();
    if (!visi && !mi.length) return '';
    return 'VISI: ' + visi + (mi.length ? '\nMISI:\n' + mi.map(x => '- ' + x).join('\n') : '');
  };
  APP.parseJam = t => String(t || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[0]).map(a => ({ label: a[0], hari: a[1] || '', jam: a[2] || '' }));
  APP.packJam = rows => rows.filter(r => r.label).map(r => [r.label, r.hari, r.jam].map(x => String(x || '').replace(/[|\n]/g, ' ').trim()).join('|')).join('\n');
  APP.waFmt = n => { n = String(n || ''); if (!n) return ''; return '+' + n.replace(/^(\d{2})(\d{3})(\d{4})(\d*)$/, '$1 $2-$3-$4').replace(/-$/, ''); };
  APP.waLink = n => n ? 'https://wa.me/' + String(n).replace(/\D/g, '') : '';
  APP.koor = s => { const m = String(s || '').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/); return m ? { lat: +m[1], lng: +m[2] } : null; };

  // ---------- penyimpanan lokal ----------
  const LS = 'pp1:', mem = new Map();
  APP.ls = {
    get(k) { if (mem.has(k)) return mem.get(k); try { const v = localStorage.getItem(LS + k); const o = v ? JSON.parse(v) : null; mem.set(k, o); return o; } catch (e) { return null; } },
    set(k, v) { mem.set(k, v); try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* penuh: abaikan, tetap ada di memori */ } },
    del(k) { mem.delete(k); try { localStorage.removeItem(LS + k); } catch (e) { } },
    clearPrefix(p) { Array.from(mem.keys()).forEach(k => { if (k.indexOf(p) === 0) mem.delete(k); }); try { Object.keys(localStorage).forEach(k => { if (k.indexOf(LS + p) === 0) localStorage.removeItem(k); }); } catch (e) { } }
  };

  // ---------- toast & modal ----------
  APP.toast = (msg, type, ms) => {
    const t = d.createElement('div'); type = type || 'ok';
    t.className = 'toast ' + type;
    t.innerHTML = '<div class="ti">' + APP.ic(type === 'error' ? 'alert' : type === 'warn' ? 'info' : 'check') + '</div><div class="grow small" style="padding-top:5px">' + APP.esc(msg) + '</div><button class="btn ghost icon sm" aria-label="Tutup" data-act="toastx">' + APP.ic('x', 'sm') + '</button>';
    APP.$('#toasts').appendChild(t);
    setTimeout(() => t.remove(), ms || (type === 'error' ? 6000 : 3200));
  };
  APP.acts.toastx = el => el.closest('.toast').remove();

  let openModal = null;
  APP.modal = o => {
    if (openModal) openModal.close();
    const ov = d.createElement('div'); ov.className = 'ov';
    ov.innerHTML = '<div class="modal ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + APP.esc(o.title) + '"><div class="modal-h"><h3>' + APP.esc(o.title) + '</h3><button class="btn ghost icon" aria-label="Tutup" data-act="mclose">' + APP.ic('x') + '</button></div><div class="modal-b">' + o.body + '</div>' + (o.foot ? '<div class="modal-f">' + o.foot + '</div>' : '') + '</div>';
    const prev = d.activeElement;
    const close = () => { ov.remove(); openModal = null; if (APP.pendingRender) setTimeout(() => { if (APP.pendingRender && !APP.$('.ov')) { APP.pendingRender = false; APP.render(true); } }, 0); d.removeEventListener('keydown', esc); if (prev && prev.focus) try { prev.focus(); } catch (e) { } if (o.onClose) o.onClose(); };
    const esc = e => { if (e.key === 'Escape') close(); };
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
    d.addEventListener('keydown', esc);
    d.body.appendChild(ov);
    const f = APP.$('input:not([type=hidden]):not([readonly]),textarea,select,button.primary', ov); if (f) setTimeout(() => f.focus(), 30);
    openModal = { el: ov, close };
    if (o.onOpen) o.onOpen(ov, close);
    return openModal;
  };
  APP.acts.mclose = () => { if (openModal) openModal.close(); };
  APP.closeModal = () => { if (openModal) openModal.close(); };
  APP.confirm = o => new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    APP.modal({
      title: o.title || 'Konfirmasi',
      body: '<div class="row top gap16"><div class="toast ' + (o.danger ? 'error' : 'warn') + '" style="box-shadow:none;border:0;padding:0;background:none"><div class="ti">' + APP.ic('alert') + '</div></div><p style="padding-top:4px">' + o.msg + '</p></div>',
      foot: '<button class="btn" data-act="cfno">Batal</button><button class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-act="cfyes">' + APP.esc(o.ok || 'Ya, lanjutkan') + '</button>',
      onClose: () => fin(false)
    });
    APP.acts.cfyes = () => { fin(true); APP.closeModal(); };
    APP.acts.cfno = () => { fin(false); APP.closeModal(); };
  });

  // ---------- indikator sinkron ----------
  APP.sync = s => { APP.$$('.sync').forEach(e => { e.className = 'sync ' + (s === 'ok' ? '' : s); e.title = s === 'loading' ? 'Menyinkronkan…' : s === 'off' ? 'Tidak terhubung — memakai data tersimpan' : 'Tersinkron'; }); };
  const track = p => { APP.pending++; APP.sync('loading'); const done = ok => { APP.pending = Math.max(0, APP.pending - 1); if (!APP.pending) APP.sync(ok === false ? 'off' : 'ok'); }; return p.then(r => { done(true); return r; }, e => { done(false); throw e; }); };

  // ---------- API ----------
  async function rawFetch(url, opt, timeout) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeout || 25000);
    try {
      const r = await fetch(url, Object.assign({ signal: ac.signal }, opt));
      return await r.json();
    } finally { clearTimeout(t); }
  }
  const inflight = new Map();
  function needUrl() { if (!APP.gasUrl()) throw new Error('GAS_URL belum diisi. Buka js/config.js dan tempel URL Web App (/exec).'); }
  APP.apiGet = (action, params) => {
    needUrl();
    const q = new URLSearchParams(Object.assign({ action }, params || {})); Object.keys(params || {}).forEach(k => { if (params[k] == null || params[k] === '') q.delete(k); });
    const G = APP.gasUrl(), url = G + (G.indexOf('?') > -1 ? '&' : '?') + q.toString();
    if (inflight.has(url)) return inflight.get(url); // permintaan kembar menumpang satu promise
    const run = async () => { try { return await rawFetch(url, {}, 25000); } catch (e) { return await rawFetch(url, {}, 25000); } }; // retry 1x
    const p = track(run()).finally(() => inflight.delete(url));
    inflight.set(url, p); return p;
  };
  APP.apiPost = async (action, data, opt) => {
    needUrl(); opt = opt || {};
    const body = { action, data: data || {} };
    if (!opt.anon && APP.auth) body.token = APP.auth.token;
    const res = await track(rawFetch(APP.gasUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }, opt.timeout || 30000));
    if (res && res.code === 'AUTH' && !opt.anon) APP.sessionExpired();
    return res;
  };
  APP.call = async (action, data, opt) => {
    const r = await APP.apiPost(action, data, opt);
    if (!r || !r.success) { const e = new Error((r && r.message) || 'Permintaan gagal.'); e.code = r && r.code; throw e; }
    return r;
  };

  // SWR: tampilkan cache langsung, validasi di latar belakang (dengan versi data `dv` → balasan "nm" sangat kecil)
  APP.swr = (key, action, params, o) => {
    o = o || {}; const ttl = o.ttl == null ? 120000 : o.ttl, lk = 'c:' + key;
    const c = APP.ls.get(lk);
    if (c && o.onData) o.onData(c.d, true);
    if (c && !o.force && Date.now() - c.t < ttl) return Promise.resolve(c.d);
    return APP.apiGet(action, Object.assign({}, params, { dv: c && c.dv })).then(res => {
      if (!res.success) throw new Error(res.message || 'Gagal memuat data');
      if (res.nm && c) { c.t = Date.now(); APP.ls.set(lk, c); return c.d; }
      APP.ls.set(lk, { t: Date.now(), dv: res.dv, d: res.data });
      if (o.onData) o.onData(res.data, false);
      return res.data;
    }).catch(err => { if (c) { APP.sync('off'); return c.d; } throw err; });
  };
  APP.cached = key => { const c = APP.ls.get('c:' + key); return c ? c.d : null; };

  // ---------- autentikasi ----------
  APP.auth = APP.ls.get('auth');
  if (APP.auth && APP.auth.exp < Date.now()) { APP.auth = null; APP.ls.del('auth'); }
  APP.isAuth = () => !!(APP.auth && APP.auth.exp > Date.now());
  APP.setAuth = r => { APP.auth = { token: r.token, exp: r.exp, user: r.user || (APP.auth && APP.auth.user) }; APP.ls.set('auth', APP.auth); };
  APP.logout = (msg) => {
    const u = APP.auth && APP.auth.user && APP.auth.user.username;
    APP.auth = null; APP.ls.del('auth'); APP.ls.clearPrefix('adm:'); APP.st = null; APP.booted = false; APP.booting = null;
    if (msg) APP.flash = msg;
    APP.go('/login');
  };
  APP.sessionExpired = () => { if (APP.auth) APP.logout('Sesi Anda telah berakhir. Silakan masuk kembali untuk mengakses data Puskesmas.'); };

  // ---------- router ----------
  const routes = [];
  APP.route = (pattern, o) => {
    const keys = []; const re = new RegExp('^' + pattern.replace(/:[a-z]+/g, m => { keys.push(m.slice(1)); return '([^/]+)'; }) + '/?$');
    routes.push(Object.assign({ re, keys }, o));
  };
  APP.go = p => { if (location.hash === '#' + p) APP.render(); else location.hash = '#' + p; };
  APP.path = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];
  APP.query = () => { const q = (location.hash.split('?')[1] || ''); return new URLSearchParams(q); };
  APP.render = keep => {
    const path = APP.path(); let m = null;
    for (const r of routes) { const x = r.re.exec(path); if (x) { const params = {}; r.keys.forEach((k, i) => params[k] = decodeURIComponent(x[i + 1])); m = { r, params }; break; } }
    if (!m) { APP.go('/'); return; }
    if (m.r.guard && m.r.guard(m.params) === false) return;
    const tok = ++APP.nav, y = keep ? w.scrollY : 0;
    const view = APP.shell(m.r.layout, m.r, path);
    m.r.render(m.params, view, tok);
    if (m.r.title) d.title = (typeof m.r.title === 'function' ? m.r.title(m.params) : m.r.title) + ' — PROFIL PUSKESMAS';
    w.scrollTo(0, y);
  };
  APP.rerender = () => { if (APP.$('.ov')) { APP.pendingRender = true; return; } const a = d.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.closest('[data-keep]')) { APP.pendingRender = true; return; } APP.render(true); };
  w.addEventListener('hashchange', () => APP.render());
  APP.alive = tok => tok === APP.nav;
  APP.shells = {};
  APP.shell = (layout, r, path) => {
    const fn = APP.shells[layout];
    return fn(r, path, APP.layout === layout, () => { APP.layout = layout; });
  };

  // ---------- delegasi event ----------
  d.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const fn = APP.acts[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'A' && el.getAttribute('href') === '#') e.preventDefault();
    fn(el, e);
  });
  d.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && APP.ins[el.dataset.in]) APP.ins[el.dataset.in](el, e); });
  d.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el && APP.chs[el.dataset.ch]) APP.chs[el.dataset.ch](el, e); });
  d.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); if (APP.forms[f.dataset.form]) APP.forms[f.dataset.form](f, e); } });
  const pfDone = new Set();
  const pfh = e => { const el = e.target.closest && e.target.closest('[data-pf]'); if (!el) return; const k = el.dataset.pf + ':' + el.dataset.id; if (pfDone.has(k)) return; pfDone.add(k); if (APP.pf[el.dataset.pf]) APP.pf[el.dataset.pf](el.dataset.id); };
  d.addEventListener('mouseover', pfh, { passive: true }); d.addEventListener('touchstart', pfh, { passive: true });
  w.addEventListener('online', () => { APP.sync('ok'); });
  w.addEventListener('offline', () => { APP.sync('off'); });
  // render tertunda (setelah modal/ketikan selesai)
  d.addEventListener('focusout', () => { if (APP.pendingRender) setTimeout(() => { if (!APP.$('.ov') && !(d.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(d.activeElement.tagName))) { APP.pendingRender = false; APP.render(true); } }, 200); });

  // ---------- unggah ke Drive (kompres gambar di klien) ----------
  APP.fileToB64 = (file, jenis) => new Promise((res, rej) => {
    if (file.type === 'application/pdf') {
      if (file.size > 3.5 * 1024 * 1024) return rej(new Error('PDF maksimal 3,5 MB.'));
      const fr = new FileReader(); fr.onload = () => res({ mime: file.type, b64: String(fr.result).split(',')[1] }); fr.onerror = () => rej(new Error('Gagal membaca berkas.')); return fr.readAsDataURL(file);
    }
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return rej(new Error('Format harus JPG, PNG, WEBP, atau PDF.'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const max = jenis === 'logo' ? 512 : 1280, s = Math.min(1, max / Math.max(img.width, img.height));
      const c = d.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const x = c.getContext('2d'); const png = jenis === 'logo' || file.type === 'image/png' && jenis === 'logo';
      if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
      x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const mime = png ? 'image/png' : 'image/jpeg';
      res({ mime, b64: c.toDataURL(mime, 0.82).split(',')[1] });
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Gambar tidak dapat dibaca.')); };
    img.src = url;
  });
  APP.upload = async (file, jenis, idp) => {
    const f = await APP.fileToB64(file, jenis);
    return APP.call('upload.berkas', { id_puskesmas: idp, jenis, mime: f.mime, b64: f.b64 }, { timeout: 60000 });
  };
})(window);
