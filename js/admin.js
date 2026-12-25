/* admin.js — kerangka admin, boot data, mutasi optimistik, Dashboard, Profil, Klaster ILP, Master Puskesmas, Pengaturan. */
(function (w) {
  'use strict';
  const APP = w.APP, esc = APP.esc, ic = APP.ic, nf = APP.nf, d = document;
  const isDinkes = () => APP.st && APP.st.user.role === 'ADMIN_DINKES';
  const D = () => APP.st && APP.st.data;
  APP.D = D; APP.isDinkes = isDinkes;
  const YEAR = new Date().getFullYear();

  // ---------- kelengkapan (cermin logika server, agar dashboard langsung berubah saat data diubah) ----------
  APP.kel = dt => {
    const p = dt.p;
    const cek = [['Nama Puskesmas', p.nama_puskesmas], ['Kode registrasi', p.kode_registrasi], ['Kategori', p.kategori], ['Distrik', p.alamat_distrik], ['Visi & misi', p.visi_misi], ['Motto', p.motto], ['Tata nilai', p.tata_nilai], ['Jam layanan', p.jam_layanan], ['Kontak WhatsApp', p.kontak_wa], ['Koordinat peta', p.koordinat_peta], ['Logo', p.url_logo], ['Foto gedung', p.url_foto_gedung],
      ['Deskripsi 5 klaster ILP', dt.klaster.filter(k => String(k.deskripsi_layanan || '').trim()).length >= 5 ? 'ok' : ''], ['Data SDM', dt.sdm.length ? 'ok' : ''], ['Jejaring Pustu/Posyandu', dt.jejaring.length ? 'ok' : ''], ['Sasaran siklus hidup', dt.sasaran.length ? 'ok' : '']];
    const kurang = cek.filter(x => !String(x[1] || '').trim()).map(x => x[0]);
    return { persen: Math.round((cek.length - kurang.length) * 100 / cek.length), kurang };
  };
  APP.latestYear = rows => rows.reduce((m, r) => Math.max(m, Number(r.tahun_data) || 0), 0);
  // perbarui baris katalog milik ctx dari data lokal
  APP.syncKat = () => {
    const st = APP.st, dt = st.data; if (!dt) return;
    const k = st.katalog.filter(x => x.id === st.ctx)[0]; if (!k) return;
    const th = APP.latestYear(dt.sasaran), rows = dt.sasaran.filter(r => Number(r.tahun_data) === th), t = APP.sumRows(rows);
    Object.assign(k, { nama: dt.p.nama_puskesmas, kode: dt.p.kode_registrasi, kategori: dt.p.kategori, distrik: dt.p.alamat_distrik, status: dt.p.status_verifikasi || 'Draft', catatan: dt.p.catatan_verifikasi || '', tahun_update: dt.p.tahun_update, sdm: dt.sdm.length, jejaring: dt.jejaring.length, kampung: rows.length, sasaran: t.total, k2: t.k2, k3: t.k3, tahun: th || '' });
    dt.kel = APP.kel(dt); k.kel = dt.kel.persen;
  };

  // ---------- penyimpanan snapshot (buka ulang aplikasi langsung tampil) ----------
  let pt = null;
  APP.persist = () => { clearTimeout(pt); pt = setTimeout(() => { const st = APP.st; if (!st || !APP.auth) return; try { APP.ls.set('adm:' + st.user.username, { user: st.user, katalog: st.katalog, ctx: st.ctx, data: st.data, cache: st.cache, users: st.users, berita_dinas: st.berita_dinas, uploads: [] }); } catch (e) { } }, 400); };

  // ---------- boot ----------
  function applyBoot(r) {
    const old = APP.st;
    APP.st = { user: r.user, katalog: r.katalog, ctx: r.ctx, data: r.data || null, cache: {}, cacheT: {}, users: r.users || [], berita_dinas: r.berita_dinas || [], uploads: old && old.uploads || [] };
    if (r.ctx && r.data) { APP.st.cache[r.ctx] = r.data; APP.st.cacheT[r.ctx] = Date.now(); APP.ls.set('ctx', r.ctx); }
    APP.persist();
  }
  APP.boot = () => {
    if (APP.booting) return APP.booting;
    APP.sync('loading');
    APP.booting = APP.call('boot', { ctx: APP.ls.get('ctx') }).then(r => { applyBoot(r); APP.booted = true; APP.booting = null; APP.bootErr = ''; APP.rerender(); }).catch(e => { APP.booting = null; APP.bootErr = e.message; if (!APP.st) APP.rerender(); else APP.toast('Memakai data tersimpan — ' + e.message, 'warn'); });
    return APP.booting;
  };
  APP.guardAdmin = () => {
    if (!APP.isAuth()) { APP.go('/login'); return false; }
    if (!APP.st) { const sn = APP.ls.get('adm:' + APP.auth.user.username); if (sn && sn.user) { APP.st = Object.assign({ cacheT: {}, uploads: [] }, sn); APP.st.cache = sn.cache || {}; } }
    if (!APP.booted && !APP.booting) APP.boot();
  };

  // ---------- ctx Puskesmas (Admin Dinkes) ----------
  function loadCtx(id, silent) {
    const st = APP.st;
    return APP.call('adm.data', { id_puskesmas: id }).then(r => { st.cache[id] = r.data; st.cacheT[id] = Date.now(); if (st.ctx === id) { st.data = r.data; APP.syncKat(); APP.persist(); APP.rerender(); } return r; })
      .catch(e => { if (!silent) APP.toast(e.message, 'error'); });
  }
  APP.setCtx = id => {
    const st = APP.st; if (!st || id === st.ctx) return;
    st.ctx = id; APP.ls.set('ctx', id); const c = st.cache[id];
    st.data = c || null; APP.render(true);
    if (!c || Date.now() - (st.cacheT[id] || 0) > 60000) loadCtx(id);
  };
  APP.pf.adm = id => { const st = APP.st; if (st && isDinkes() && !st.cache[id]) loadCtx(id, true); };
  APP.chs.ctxsel = el => APP.setCtx(el.value);

  // ---------- mutasi optimistik ----------
  APP.mutate = async o => {
    const st = APP.st, idp = st.ctx, dat = st.data;
    o.apply(dat); APP.syncKat(); APP.persist(); APP.render(true);
    try {
      const r = await APP.call(o.action, Object.assign({ id_puskesmas: idp }, o.data));
      if (o.after) o.after(r, dat); APP.syncKat(); APP.persist(); if (o.ok) APP.toast(o.ok); APP.rerender();
      return r;
    } catch (e) {
      if (e.code === 'AUTH') return null;
      o.undo(dat); APP.syncKat(); APP.persist(); APP.render(true); APP.toast(e.message, 'error'); return null;
    }
  };
  const profPayload = p => ({ nama_puskesmas: p.nama_puskesmas, kode_registrasi: p.kode_registrasi, kategori: p.kategori, alamat_distrik: p.alamat_distrik, visi_misi: p.visi_misi, motto: p.motto, tata_nilai: p.tata_nilai, jam_layanan: p.jam_layanan, kontak_wa: p.kontak_wa, koordinat_peta: p.koordinat_peta, url_logo: p.url_logo, url_foto_gedung: p.url_foto_gedung });
  APP.patchProfil = (patch, ok) => {
    const dat = D(), before = Object.assign({}, dat.p), nw = Object.assign({}, dat.p, patch);
    return APP.mutate({ apply: dt => Object.assign(dt.p, patch), undo: dt => { dt.p = before; }, action: 'profil.simpan', data: profPayload(nw), ok: ok || 'Profil disimpan.', after: (r, dt) => { dt.p.tahun_update = r.tahun_update; dt.p.kontak_wa = r.wa; dt.p.koordinat_peta = r.koordinat; } });
  };

  // ---------- kerangka admin ----------
  const NAV = [['/admin', 'dash', 'Dashboard'], ['/admin/profil', 'building', 'Profil Puskesmas'], ['/admin/klaster', 'klaster', '5 Klaster ILP'], ['/admin/sasaran', 'users', 'Sasaran Siklus Hidup'], ['/admin/sdm', 'badge', 'SDM & Jejaring'], ['/admin/berita', 'mega', 'Berita & Pengumuman'], ['/admin/ekspor', 'download', 'Ekspor Laporan']];
  APP.shells.adm = (r, path, same, set) => {
    const app = APP.$('#app'), dk = APP.auth && APP.auth.user.role === 'ADMIN_DINKES';
    if (!same) {
      const items = NAV.concat(dk ? [['/admin/puskesmas', 'table', 'Master Puskesmas']] : []);
      app.innerHTML = '<div class="shade" data-act="sidex"></div><aside class="side" id="side"><div><a class="brand" href="#/"><span class="lg">' + ic('cross', 'lg') + '</span><span>PROFIL PUSKESMAS<small>Dinkes Pegunungan Bintang</small></span></a><nav aria-label="Navigasi admin">' +
        items.map(i => '<a class="nv" href="#' + i[0] + '" data-n="' + i[0] + '">' + ic(i[1]) + '<span>' + i[2] + '</span></a>').join('') + '</nav></div>' +
        '<nav><a class="nv" href="#/admin/pengaturan" data-n="/admin/pengaturan">' + ic('settings') + '<span>Pengaturan</span></a><a class="nv" href="#/" >' + ic('home') + '<span>Situs Publik</span></a><a class="nv out" href="#" data-act="logout">' + ic('logout') + '<span>Keluar</span></a></nav></aside>' +
        '<div class="main"><header class="topb"><button class="btn ghost icon mnu" aria-label="Menu" data-act="sidego">' + ic('menu') + '</button><h1 id="ptitle" class="trunc"></h1><span class="sync" style="margin-left:6px"></span><span class="sp"></span>' +
        '<select class="input ctx" id="ctxsel" data-ch="ctxsel" aria-label="Puskesmas yang dikelola" hidden></select><span class="rolebadge" id="rb"></span></header>' +
        '<div id="view"></div><footer class="foot" style="margin-top:0"><div class="in"><span>' + '© ' + YEAR + ' <b>Benediktus Mite Wae, SKM</b> — Dinas Kesehatan Kabupaten Pegunungan Bintang</span><span>Permenkes No. 19 Tahun 2024 • KMK No. HK.01.07/MENKES/2015/2023</span></div></footer></div>';
      set();
    }
    const st = APP.st;
    APP.$$('.side a.nv[data-n]').forEach(a => a.classList.toggle('on', a.dataset.n === path || (a.dataset.n !== '/admin' && path.indexOf(a.dataset.n + '/') === 0)));
    APP.$('#ptitle').textContent = r.head || 'Workspace';
    const sel = APP.$('#ctxsel');
    if (dk && st && st.katalog.length && r.ctx !== false) { sel.hidden = false; sel.innerHTML = st.katalog.map(k => '<option value="' + esc(k.id) + '"' + (k.id === st.ctx ? ' selected' : '') + '>' + esc(k.nama) + '</option>').join(''); } else sel.hidden = true;
    const kn = st && st.katalog.filter(k => k.id === (st.user.idp || ''))[0];
    APP.$('#rb').innerHTML = '<span class="sync" style="width:8px;height:8px;background:var(--primary)"></span><span class="tx">' + (dk ? 'ADMIN_DINKES • Kabupaten Pegunungan Bintang' : 'ADMIN_PUSKESMAS • ' + esc(kn ? kn.nama : (APP.auth.user.idp || ''))) + '</span>';
    APP.$('#side').classList.remove('open'); APP.$('.shade').classList.remove('open');
    return APP.$('#view');
  };
  APP.acts.sidego = () => { APP.$('#side').classList.add('open'); APP.$('.shade').classList.add('open'); };
  APP.acts.sidex = () => { APP.$('#side').classList.remove('open'); APP.$('.shade').classList.remove('open'); };
  APP.acts.logout = () => { APP.apiPost('logout', {}).catch(() => { }); APP.logout(); };

  // helper rute admin
  function aroute(path, head, render, o) {
    o = o || {};
    APP.route(path, { layout: 'adm', head, title: head, ctx: o.ctx, guard: APP.guardAdmin, render(params, view, tok) {
      const st = APP.st;
      if (!st) { view.innerHTML = '<div class="page">' + (APP.bootErr ? APP.errBox(APP.bootErr, false) + '<div class="center mt16"><button class="btn primary" data-act="rebootnow">Coba lagi</button></div>' : '<div class="sk" style="height:36px;width:280px"></div><div class="kpis mt24">' + '<div class="sk" style="height:120px"></div>'.repeat(4) + '</div><div class="sk" style="height:300px"></div>') + '</div>'; return; }
      if (o.needCtx !== false && !st.data) { view.innerHTML = '<div class="page">' + (st.katalog.length ? '<div class="sk" style="height:36px;width:280px"></div><div class="sk mt16" style="height:380px"></div>' : '<div class="card pad empty"><div class="ico">' + ic('building', 'lg') + '</div><b>Belum ada Puskesmas</b><p class="small mt8">Tambahkan Puskesmas pertama di menu Master Puskesmas.</p>' + (isDinkes() ? '<a class="btn primary mt16" href="#/admin/puskesmas">Buka Master Puskesmas</a>' : '') + '</div>') + '</div>'; return; }
      render(view, tok, st);
    } });
  }
  APP.aroute = aroute;
  APP.acts.rebootnow = () => { APP.bootErr = ''; APP.boot(); APP.render(); };

  const head = (t, sub, right) => '<div class="pghead"><div><h2>' + t + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (right ? '<div class="row wrap">' + right + '</div>' : '') + '</div>';
  APP.pghead = head;
  const kpi = (lbl, val, cap, icon, cls) => '<div class="card kpi"><div class="row between"><span class="lbl">' + lbl + '</span><span class="ib ' + (cls || '') + '">' + ic(icon) + '</span></div><div><div class="val">' + val + '</div><p class="small muted mt8">' + cap + '</p></div></div>';

  // ---------- DASHBOARD ----------
  const vf = { q: '', st: '', page: 1 };
  function drvCard() {
    const dt = D(), st = APP.st;
    return '<div class="card pad"><div class="card-h"><div><h3>Aset Google Drive Puskesmas</h3><p class="small muted">Unggah SK, foto gedung/logo, atau dokumen profil resmi.</p></div></div>' +
      '<div class="field mb16"><label for="drvjenis">Jenis berkas</label><select class="input" id="drvjenis"><option value="dokumen">Dokumen / arsip</option><option value="logo">Logo Puskesmas (otomatis dipasang ke profil)</option><option value="gedung">Foto gedung (otomatis dipasang ke profil)</option></select></div>' +
      '<div class="drop" id="drop"><div class="cl">' + ic('cloud', 'lg') + '</div><b>Tarik &amp; lepas berkas di sini</b><p class="small muted mt8">JPG, PNG, WEBP, atau PDF (maks. 4 MB). Foto dikompres otomatis.</p><button class="btn mt16" data-act="pickfile">Pilih Berkas</button><input type="file" id="drvfile" data-ch="drvfile" accept="image/jpeg,image/png,image/webp,application/pdf" hidden></div>' +
      (st.uploads.length ? '<div class="mt16 col">' + st.uploads.slice(0, 4).map(u => '<div class="row small"><span class="grow trunc">' + ic('file', 'sm') + ' ' + esc(u.nama) + '</span><button class="btn sm" data-act="copylink" data-u="' + esc(u.url) + '">' + ic('copy', 'sm') + 'Salin tautan</button></div>').join('') + '</div>' : '') +
      '<div class="row mt16 kv" style="background:var(--bg)">' + ic('folder') + '<span class="grow trunc small">' + (dt.folder_url ? 'Folder Drive tersedia' : 'Folder dibuat otomatis saat unggahan pertama') + '</span>' + (dt.folder_url ? '<a class="chip ok" target="_blank" rel="noopener" href="' + esc(dt.folder_url) + '">Buka</a>' : '<span class="chip">Belum ada</span>') + '</div></div>';
  }
  function verRows() {
    const st = APP.st, q = vf.q.toLowerCase();
    return st.katalog.filter(k => (!q || (k.nama + ' ' + k.distrik).toLowerCase().indexOf(q) > -1) && (!vf.st || k.status === vf.st));
  }
  function verTable() {
    const all = verRows(), per = 8, pages = Math.max(1, Math.ceil(all.length / per)); vf.page = Math.min(vf.page, pages);
    const list = all.slice((vf.page - 1) * per, vf.page * per);
    return '<div class="tw"><table class="t"><thead><tr><th>Puskesmas</th><th>Distrik</th><th class="n">SDM</th><th class="n">Pustu</th><th>Kelengkapan</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>' +
      (list.length ? list.map(k => '<tr><td><b>' + esc(k.nama) + '</b></td><td>' + esc(k.distrik) + '</td><td class="n">' + k.sdm + '</td><td class="n">' + k.jejaring + '</td><td style="min-width:110px"><div class="row"><div class="bar grow ' + (k.kel >= 80 ? '' : 'gold') + '"><i style="width:' + k.kel + '%"></i></div><span class="small tn">' + k.kel + '%</span></div></td><td>' + APP.statusBadge(k.status) + '</td>' +
        '<td class="right"><div class="row" style="justify-content:flex-end"><button class="btn sm" data-act="vopen" data-id="' + esc(k.id) + '" data-pf="adm">' + ic('edit', 'sm') + 'Buka</button>' + (k.status !== 'Terverifikasi' ? '<button class="btn sm primary" data-act="vset" data-id="' + esc(k.id) + '" data-s="Terverifikasi">Verifikasi</button>' : '') + (k.status !== 'Ditolak' ? '<button class="btn sm" data-act="vset" data-id="' + esc(k.id) + '" data-s="Ditolak">Tolak</button>' : '') + '</div></td></tr>').join('') : '<tr><td colspan="7" class="center muted">Tidak ada data.</td></tr>') +
      '</tbody></table></div><div class="pager"><span class="small muted">Menampilkan ' + (all.length ? (vf.page - 1) * per + 1 : 0) + '–' + Math.min(all.length, vf.page * per) + ' dari ' + all.length + ' Puskesmas</span><div class="row"><button class="btn sm" data-act="vpg" data-p="' + (vf.page - 1) + '"' + (vf.page <= 1 ? ' disabled' : '') + '>Sebelumnya</button><span class="small tn">' + vf.page + ' / ' + pages + '</span><button class="btn sm" data-act="vpg" data-p="' + (vf.page + 1) + '"' + (vf.page >= pages ? ' disabled' : '') + '>Berikutnya</button></div></div>';
  }
  APP.acts.vpg = el => { vf.page = +el.dataset.p; APP.$('#vt').innerHTML = verTable(); };
  APP.ins.vq = APP.debounce(el => { vf.q = el.value; vf.page = 1; APP.$('#vt').innerHTML = verTable(); }, 60);
  APP.chs.vs = el => { vf.st = el.value; vf.page = 1; APP.$('#vt').innerHTML = verTable(); };
  APP.acts.vopen = el => { APP.setCtx(el.dataset.id); APP.go('/admin/profil'); };
  APP.acts.vset = async el => {
    const id = el.dataset.id, s = el.dataset.s, k = APP.st.katalog.filter(x => x.id === id)[0];
    if (s === 'Terverifikasi') { if (!(await APP.confirm({ title: 'Verifikasi profil', msg: 'Tayangkan profil <b>' + esc(k.nama) + '</b> sebagai <b>Terverifikasi</b>?', ok: 'Ya, verifikasi' }))) return; return setVerif(id, s, ''); }
    APP.modal({ title: 'Tolak profil ' + k.nama, body: '<form data-form="tolak" data-id="' + esc(id) + '" class="col gap16"><div class="field"><label for="tc">Catatan untuk Admin Puskesmas (wajib)</label><textarea class="input" id="tc" name="catatan" maxlength="500" placeholder="Contoh: Lengkapi jam layanan dan foto gedung." required></textarea></div><button class="btn danger block" type="submit">Kirim penolakan</button></form>' });
  };
  APP.forms.tolak = f => { const c = f.catatan.value.trim(); if (!c) return APP.toast('Catatan penolakan wajib diisi.', 'error'); const id = f.dataset.id; APP.closeModal(); setVerif(id, 'Ditolak', c); };
  async function setVerif(id, s, cat) {
    const st = APP.st, k = st.katalog.filter(x => x.id === id)[0], old = { s: k.status, c: k.catatan }, cd = st.cache[id];
    k.status = s; k.catatan = cat; if (cd) { cd.p.status_verifikasi = s; cd.p.catatan_verifikasi = cat; } APP.render(true);
    try { await APP.call('profil.verifikasi', { id_puskesmas: id, status: s, catatan: cat }); APP.toast('Status ' + k.nama + ': ' + s); APP.persist(); }
    catch (e) { k.status = old.s; k.catatan = old.c; if (cd) { cd.p.status_verifikasi = old.s; cd.p.catatan_verifikasi = old.c; } APP.render(true); APP.toast(e.message, 'error'); }
  }

  function kelCard() {
    const dt = D(), p = dt.p, k = dt.kel || APP.kel(dt), s = p.status_verifikasi || 'Draft';
    return '<div class="card pad"><div class="card-h"><div><h3>Status &amp; Kelengkapan Profil</h3><p class="small muted">Lengkapi data agar dapat diverifikasi Dinkes.</p></div>' + APP.statusBadge(s) + '</div>' +
      '<div class="row"><div class="bar grow ' + (k.persen >= 80 ? '' : 'gold') + '"><i style="width:' + k.persen + '%"></i></div><b class="tn">' + k.persen + '%</b></div>' +
      (s === 'Ditolak' && p.catatan_verifikasi ? '<div class="kv mt16" style="background:var(--error-soft);border-color:transparent"><div class="k">Catatan Dinkes</div><div>' + esc(p.catatan_verifikasi) + '</div></div>' : '') +
      (k.kurang.length ? '<p class="lbl mt16 mb8">Perlu dilengkapi</p><ul class="checklist" style="padding:0;margin:0">' + k.kurang.map(x => '<li>' + ic('alert', 'sm') + '<span>' + esc(x) + '</span></li>').join('') + '</ul>' : '<p class="mt16 row" style="color:var(--on-primary-soft)">' + ic('check') + 'Seluruh data wajib sudah terisi.</p>') +
      '<div class="row wrap mt16"><a class="btn" href="#/admin/profil">' + ic('edit', 'sm') + 'Lengkapi profil</a>' + (s === 'Draft' || s === 'Ditolak' ? '<button class="btn primary" data-act="ajukan">' + ic('shield', 'sm') + 'Ajukan Verifikasi</button>' : '') + '</div></div>';
  }
  APP.acts.ajukan = async () => {
    const dt = D(), before = { s: dt.p.status_verifikasi, c: dt.p.catatan_verifikasi };
    await APP.mutate({ apply: x => { x.p.status_verifikasi = 'Menunggu'; x.p.catatan_verifikasi = ''; }, undo: x => { x.p.status_verifikasi = before.s; x.p.catatan_verifikasi = before.c; }, action: 'profil.ajukan', data: {}, ok: 'Profil diajukan untuk verifikasi Dinkes.' });
  };
  function chartKampung() {
    const dt = D(), th = APP.latestYear(dt.sasaran), rows = dt.sasaran.filter(r => Number(r.tahun_data) === th).map(r => Object.assign({ s: APP.sum(r) }, r)).sort((a, b) => b.s.total - a.s.total), mx = rows.length ? rows[0].s.total : 1;
    return '<div class="card pad mt16"><div class="card-h"><div><h3>Sasaran per Kampung</h3><p class="small muted">Tahun ' + (th || '-') + ' • Klaster 2 <span class="sub">hijau</span> &amp; Klaster 3 <span class="sub g">emas</span></p></div><a class="btn sm" href="#/admin/sasaran">' + ic('edit', 'sm') + 'Kelola</a></div>' +
      (rows.length ? rows.map(r => '<div class="mb16"><div class="row between small"><span>' + esc(r.nama_kampung) + '</span><span class="tn muted">' + nf(r.s.total) + ' jiwa</span></div><div class="row mt8" style="gap:0;height:10px;border-radius:99px;overflow:hidden;background:#EEF0F3;width:' + Math.max(4, Math.round(r.s.total * 100 / mx)) + '%"><i style="display:block;height:100%;background:var(--primary);width:' + APP.pct(r.s.k2, r.s.total) + '%"></i><i style="display:block;height:100%;background:var(--gold);flex:1"></i></div></div>').join('') : '<div class="empty small">Belum ada data sasaran. <a class="b" style="color:var(--primary)" href="#/admin/sasaran">Input sekarang</a></div>') + '</div>';
  }
  aroute('/admin', 'Dashboard', view => {
    const st = APP.st, dk = isDinkes(), dt = D();
    if (dk) {
      const kt = st.katalog, ver = kt.filter(k => k.status === 'Terverifikasi').length, mnt = kt.filter(k => k.status === 'Menunggu').length, tlk = kt.filter(k => k.status === 'Ditolak').length;
      view.innerHTML = '<div class="page">' + head('Ringkasan Operasional Puskesmas', 'Pemantauan profil fasilitas, klaster ILP, dan jejaring pelayanan kesehatan primer.', '<button class="btn" data-act="reboot" title="Sinkronkan ulang">' + ic('refresh', 'sm') + 'Sinkronkan</button><a class="btn primary" href="#/admin/puskesmas">' + ic('plus', 'sm') + 'Tambah Puskesmas</a>') +
        '<section class="kpis" aria-label="Ringkasan KPI">' + kpi('Total Puskesmas', kt.length, 'Terdaftar di Kabupaten Pegunungan Bintang', 'cross') +
        kpi('Profil Terverifikasi', ver, '<span class="badge warn">Menunggu: ' + mnt + '</span> <span class="badge err">Ditolak: ' + tlk + '</span>', 'shield') +
        kpi('Total Sasaran Siklus Hidup', nf(kt.reduce((a, k) => a + k.sasaran, 0)), 'Jiwa tercatat (data terbaru tiap Puskesmas)', 'users', 'g') +
        kpi('Jejaring Pustu/Posyandu', nf(kt.reduce((a, k) => a + k.jejaring, 0)), 'Unit tercatat terintegrasi', 'net', 's') + '</section>' +
        '<div class="layout2" style="grid-template-columns:minmax(0,.9fr) minmax(0,1.6fr)">' + (dt ? drvCard() : '<div class="card pad empty small">Pilih Puskesmas pada bilah atas untuk mengunggah aset.</div>') +
        '<div class="card pad"><div class="card-h"><div><h3>Daftar Verifikasi Profil</h3><p class="small muted">Status kelengkapan data tiap Puskesmas.</p></div></div><div class="row wrap mb16"><div class="with-ic grow"><span></span>' + ic('search') + '<input class="input" data-in="vq" placeholder="Filter nama Puskesmas…" value="' + esc(vf.q) + '" aria-label="Filter Puskesmas"></div><select class="input" style="width:auto" data-ch="vs" aria-label="Filter status"><option value="">Semua status</option>' + ['Draft', 'Menunggu', 'Terverifikasi', 'Ditolak'].map(s => '<option' + (vf.st === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div><div id="vt">' + verTable() + '</div></div></div></div>';
    } else {
      const k = st.katalog[0] || {}, th = APP.latestYear(dt.sasaran), t = APP.sumRows(dt.sasaran.filter(r => Number(r.tahun_data) === th)), kl = dt.kel || APP.kel(dt);
      view.innerHTML = '<div class="page">' + head('Selamat bekerja, ' + esc(dt.p.nama_puskesmas), 'Perbarui profil, layanan klaster ILP, dan sasaran siklus hidup per kampung.', '<a class="btn" target="_blank" rel="noopener" href="#/p/' + esc(st.ctx) + '">' + ic('ext', 'sm') + 'Lihat landing page</a><button class="btn primary" data-act="cetakprof">' + ic('print', 'sm') + 'Cetak Profil A4</button>') +
        '<section class="kpis">' + kpi('Kelengkapan Profil', kl.persen + '%', 'Status: ' + esc(dt.p.status_verifikasi || 'Draft'), 'shield') + kpi('Total Sasaran', nf(t.total), 'Jiwa • ' + t.kampung + ' kampung • ' + (th || '-'), 'users', 'g') + kpi('Tenaga Kesehatan', dt.sdm.length, 'SDM tercatat', 'badge', 's') + kpi('Jejaring Pustu/Posyandu', dt.jejaring.length, 'Unit terintegrasi', 'net', 's') + '</section>' +
        '<div class="layout2">' + kelCard() + drvCard() + '</div>' + chartKampung() + '</div>';
    }
  }, { ctx: true, needCtx: false });
  APP.acts.reboot = () => { APP.booted = false; APP.boot(); APP.toast('Menyinkronkan data…', 'warn', 1500); };
  APP.acts.cetakprof = () => APP.cetak(APP.doc.profil(D()), 'Profil ' + D().p.nama_puskesmas);
  APP.acts.copylink = el => { (navigator.clipboard ? navigator.clipboard.writeText(el.dataset.u) : Promise.reject()).then(() => APP.toast('Tautan disalin.'), () => { const t = d.createElement('textarea'); t.value = el.dataset.u; d.body.appendChild(t); t.select(); try { d.execCommand('copy'); APP.toast('Tautan disalin.'); } catch (e) { APP.toast('Salin manual: ' + el.dataset.u, 'warn'); } t.remove(); }); };
  APP.acts.pickfile = () => APP.$('#drvfile').click();
  async function drvUpload(f) {
    const jenis = APP.$('#drvjenis').value; APP.toast('Mengunggah ' + f.name + '…', 'warn', 2000);
    try {
      const r = await APP.upload(f, jenis, APP.st.ctx); APP.st.uploads.unshift({ nama: f.name, url: r.url, jenis }); if (r.folder_url) D().folder_url = r.folder_url;
      if (!r.dibagikan) APP.toast('Berkas terunggah, tetapi pembagian publik diblokir kebijakan Google Workspace — gambar mungkin tidak tampil publik.', 'warn', 8000);
      if (jenis === 'logo') await APP.patchProfil({ url_logo: r.url }, 'Logo diunggah & dipasang ke profil.');
      else if (jenis === 'gedung') await APP.patchProfil({ url_foto_gedung: r.url }, 'Foto gedung diunggah & dipasang ke profil.');
      else APP.toast('Berkas terunggah ke Google Drive.');
      APP.render(true);
    } catch (e) { APP.toast(e.message, 'error'); }
  }
  APP.chs.drvfile = el => { const f = el.files[0]; el.value = ''; if (f) drvUpload(f); };
  ['dragover', 'dragleave', 'drop'].forEach(ev => d.addEventListener(ev, e => {
    const z = e.target.closest && e.target.closest('#drop'); if (!z) return; e.preventDefault();
    z.classList.toggle('over', ev === 'dragover'); if (ev === 'drop' && e.dataTransfer.files[0]) drvUpload(e.dataTransfer.files[0]);
  }));

  // ---------- PROFIL ----------
  const KAT = ['Kawasan Terpencil', 'Kawasan Sangat Terpencil', 'Kawasan Perdesaan', 'Rawat Inap', 'Non-Rawat Inap'];
  function jamRow(j) { j = j || { label: '', hari: '', jam: '' }; return '<div class="grid3 jr" style="grid-template-columns:1.2fr 1fr 1fr auto;align-items:center"><input class="input" name="jl" placeholder="Layanan (mis. Poliklinik)" value="' + esc(j.label) + '" maxlength="80"><input class="input" name="jh" placeholder="Hari" value="' + esc(j.hari) + '" maxlength="60"><input class="input" name="jj" placeholder="Jam" value="' + esc(j.jam) + '" maxlength="80"><button class="btn ghost icon" type="button" aria-label="Hapus baris" data-act="jdel">' + ic('trash', 'sm') + '</button></div>'; }
  APP.acts.jadd = () => APP.$('#jrows').insertAdjacentHTML('beforeend', jamRow());
  APP.acts.jdel = el => el.closest('.jr').remove();
  const upField = (id, label, val, jenis) => '<div class="field"><label for="' + id + '">' + label + '</label><div class="row"><input class="input" id="' + id + '" name="' + id + '" value="' + esc(val) + '" placeholder="https://…" maxlength="600" data-in="imgprev" data-t="' + id + '_p"><button class="btn" type="button" data-act="pickup" data-t="' + id + '" data-j="' + jenis + '">' + ic('upload', 'sm') + 'Unggah</button></div><div class="row mt8"><img class="imgprev" id="' + id + '_p" alt="" ' + (APP.safeUrl(val) ? 'src="' + esc(val) + '"' : 'hidden') + '><span class="small muted">Tempel tautan https atau unggah berkas (otomatis dikompres).</span></div></div>';
  APP.ins.imgprev = el => { const p = APP.$('#' + el.dataset.t); if (!p) return; const u = APP.safeUrl(el.value.trim()); if (u) { p.src = u; p.hidden = false; } else p.hidden = true; };
  APP.acts.pickup = el => { let i = APP.$('#hfile'); if (!i) { i = d.createElement('input'); i.type = 'file'; i.id = 'hfile'; i.hidden = true; i.accept = 'image/jpeg,image/png,image/webp'; i.setAttribute('data-ch', 'upfield'); d.body.appendChild(i); } i.dataset.t = el.dataset.t; i.dataset.j = el.dataset.j; i.click(); };
  APP.chs.upfield = async el => {
    const f = el.files[0]; el.value = ''; if (!f) return; const t = APP.$('#' + el.dataset.t); APP.toast('Mengunggah…', 'warn', 1800);
    try { const r = await APP.upload(f, el.dataset.j, APP.st.ctx); if (t) { t.value = r.url; t.dispatchEvent(new Event('input', { bubbles: true })); } if (r.folder_url) D().folder_url = r.folder_url; APP.toast('Berkas terunggah. Klik Simpan untuk menerapkan.'); } catch (e) { APP.toast(e.message, 'error'); }
  };
  aroute('/admin/profil', 'Profil Puskesmas', view => {
    const dt = D(), p = dt.p, vm = APP.parseVisiMisi(p.visi_misi), jam = APP.parseJam(p.jam_layanan), kr = APP.koor(p.koordinat_peta) || { lat: '', lng: '' }, s = p.status_verifikasi || 'Draft';
    view.innerHTML = '<div class="page">' + head('Profil Puskesmas', 'Data ini tampil di landing page publik. ' + APP.statusBadge(s), '<a class="btn" target="_blank" rel="noopener" href="#/p/' + esc(p.id_puskesmas) + '">' + ic('ext', 'sm') + 'Pratinjau publik</a>' + (s === 'Draft' || s === 'Ditolak' ? '<button class="btn gold" data-act="ajukan">' + ic('shield', 'sm') + 'Ajukan Verifikasi</button>' : '')) +
      (s === 'Ditolak' && p.catatan_verifikasi ? '<div class="kv mb16" style="background:var(--error-soft);border-color:transparent"><div class="k">Catatan penolakan Dinkes</div><div>' + esc(p.catatan_verifikasi) + '</div></div>' : '') +
      '<form data-form="profil" class="col gap16" data-keep>' +
      '<div class="card pad"><div class="card-h"><h3>Identitas Fasilitas</h3></div><div class="grid2"><div class="field"><label for="f_nama">Nama Puskesmas *</label><input class="input" id="f_nama" name="nama_puskesmas" value="' + esc(p.nama_puskesmas) + '" maxlength="100" required></div><div class="field"><label for="f_kode">Kode Registrasi</label><input class="input" id="f_kode" name="kode_registrasi" value="' + esc(p.kode_registrasi) + '" maxlength="30"></div>' +
      '<div class="field"><label for="f_kat">Kategori</label><input class="input" id="f_kat" name="kategori" list="katlist" value="' + esc(p.kategori) + '" maxlength="60"><datalist id="katlist">' + KAT.map(x => '<option value="' + x + '">').join('') + '</datalist></div><div class="field"><label for="f_dis">Distrik</label><input class="input" id="f_dis" name="alamat_distrik" value="' + esc(p.alamat_distrik) + '" maxlength="100"></div></div></div>' +
      '<div class="card pad"><div class="card-h"><h3>Visi, Misi &amp; Tata Nilai</h3></div><div class="col gap16"><div class="field"><label for="f_visi">Visi</label><textarea class="input" id="f_visi" name="visi" maxlength="600">' + esc(vm.visi) + '</textarea></div><div class="field"><label for="f_misi">Misi (satu butir per baris)</label><textarea class="input" id="f_misi" name="misi" rows="4" maxlength="1800">' + esc(vm.misi.join('\n')) + '</textarea></div><div class="grid2"><div class="field"><label for="f_motto">Motto</label><input class="input" id="f_motto" name="motto" value="' + esc(p.motto) + '" maxlength="200"></div><div class="field"><label for="f_tn">Tata Nilai</label><input class="input" id="f_tn" name="tata_nilai" value="' + esc(p.tata_nilai) + '" maxlength="300" placeholder="RAMAH • SIGAP • AKUNTABEL"></div></div></div></div>' +
      '<div class="card pad"><div class="card-h"><h3>Jam Layanan &amp; Kontak</h3><button class="btn sm" type="button" data-act="jadd">' + ic('plus', 'sm') + 'Tambah baris</button></div><div class="col" id="jrows">' + (jam.length ? jam : [null]).map(jamRow).join('') + '</div><div class="field mt16" style="max-width:360px"><label for="f_wa">Kontak WhatsApp layanan</label><input class="input" id="f_wa" name="kontak_wa" inputmode="tel" value="' + esc(p.kontak_wa) + '" placeholder="0812-xxxx-xxxx" maxlength="20"></div></div>' +
      '<div class="card pad"><div class="card-h"><h3>Lokasi &amp; Media</h3></div><div class="grid3" style="grid-template-columns:1fr 1fr auto;align-items:end"><div class="field"><label for="f_lat">Latitude</label><input class="input num" id="f_lat" name="lat" inputmode="decimal" value="' + esc(kr.lat) + '" placeholder="-4.9012"></div><div class="field"><label for="f_lng">Longitude</label><input class="input num" id="f_lng" name="lng" inputmode="decimal" value="' + esc(kr.lng) + '" placeholder="140.6345"></div><button class="btn" type="button" data-act="geo">' + ic('locate', 'sm') + 'Lokasi saya</button></div>' +
      '<div class="grid2 mt16">' + upField('url_logo', 'Logo Puskesmas', p.url_logo || '', 'logo') + upField('url_foto_gedung', 'Foto Gedung (hero landing page)', p.url_foto_gedung || '', 'gedung') + '</div></div>' +
      '<div class="row wrap"><button class="btn primary" type="submit">' + ic('save', 'sm') + 'Simpan Profil</button><button class="btn" type="button" data-act="rerenderf">' + ic('undo', 'sm') + 'Batalkan perubahan</button></div></form></div>';
  });
  APP.acts.rerenderf = () => APP.render(true);
  APP.acts.geo = () => { if (!navigator.geolocation) return APP.toast('Perangkat tidak mendukung geolokasi.', 'error'); navigator.geolocation.getCurrentPosition(pos => { APP.$('#f_lat').value = pos.coords.latitude.toFixed(6); APP.$('#f_lng').value = pos.coords.longitude.toFixed(6); APP.toast('Koordinat terisi dari lokasi Anda.'); }, () => APP.toast('Izin lokasi ditolak atau tidak tersedia.', 'error')); };
  APP.forms.profil = f => {
    const lat = f.lat.value.trim().replace(',', '.'), lng = f.lng.value.trim().replace(',', '.');
    if ((lat && !lng) || (!lat && lng)) return APP.toast('Isi latitude dan longitude sekaligus.', 'error');
    const jam = APP.packJam(APP.$$('.jr', f).map(r => ({ label: APP.$('[name=jl]', r).value, hari: APP.$('[name=jh]', r).value, jam: APP.$('[name=jj]', r).value })));
    const patch = { nama_puskesmas: f.nama_puskesmas.value.trim(), kode_registrasi: f.kode_registrasi.value.trim(), kategori: f.kategori.value.trim(), alamat_distrik: f.alamat_distrik.value.trim(), visi_misi: APP.packVisiMisi(f.visi.value, f.misi.value), motto: f.motto.value.trim(), tata_nilai: f.tata_nilai.value.trim(), jam_layanan: jam, kontak_wa: f.kontak_wa.value.trim(), koordinat_peta: lat ? lat + ',' + lng : '', url_logo: f.url_logo.value.trim(), url_foto_gedung: f.url_foto_gedung.value.trim() };
    if (!patch.nama_puskesmas) return APP.toast('Nama Puskesmas wajib diisi.', 'error');
    APP.patchProfil(patch);
  };

  // ---------- KLASTER ILP ----------
  const KL = { k1: 'Klaster 1 Manajemen', k2: 'Klaster 2 Ibu & Anak', k3: 'Klaster 3 Usia Dewasa & Lansia', k4: 'Klaster 4 Penanggulangan Penyakit Menular', lk: 'Lintas Klaster' };
  aroute('/admin/klaster', '5 Klaster ILP', view => {
    const dt = D();
    view.innerHTML = '<div class="page">' + head('Matriks Klaster ILP', 'Layanan, penanggung jawab, dan jadwal tiap klaster sesuai KMK No. HK.01.07/MENKES/2015/2023.') + '<div class="layout2">' +
      Object.keys(KL).map(suf => {
        const k = dt.klaster.filter(x => x.id_klaster === dt.p.id_puskesmas + '-' + suf)[0] || { nama_klaster: KL[suf], deskripsi_layanan: '', penanggung_jawab: '', jadwal_layanan: '' };
        return '<form class="card pad col" data-form="klaster" data-suf="' + suf + '" data-keep><div class="row between"><span class="badge ok">' + esc(KL[suf]) + '</span>' + (k.deskripsi_layanan ? '<span class="badge dot ok">Terisi</span>' : '<span class="badge warn dot">Kosong</span>') + '</div>' +
          '<div class="field"><label>Deskripsi layanan</label><textarea class="input" name="deskripsi_layanan" maxlength="1500" rows="4">' + esc(k.deskripsi_layanan) + '</textarea></div><div class="grid2"><div class="field"><label>Penanggung jawab</label><input class="input" name="penanggung_jawab" maxlength="150" value="' + esc(k.penanggung_jawab) + '"></div><div class="field"><label>Jadwal layanan</label><input class="input" name="jadwal_layanan" maxlength="500" value="' + esc(k.jadwal_layanan) + '" placeholder="Senin – Sabtu, 08.00 – 14.00 WIT"></div></div>' +
          '<div><button class="btn primary sm" type="submit">' + ic('save', 'sm') + 'Simpan klaster</button></div></form>';
      }).join('') + '</div></div>';
  });
  APP.forms.klaster = f => {
    const suf = f.dataset.suf, id = D().p.id_puskesmas + '-' + suf, dt = D();
    const v = { deskripsi_layanan: f.deskripsi_layanan.value.trim(), penanggung_jawab: f.penanggung_jawab.value.trim(), jadwal_layanan: f.jadwal_layanan.value.trim() };
    const ex = dt.klaster.filter(x => x.id_klaster === id)[0], before = ex ? Object.assign({}, ex) : null;
    APP.mutate({ apply: x => { if (ex) Object.assign(ex, v); else x.klaster.push(Object.assign({ id_klaster: id, id_puskesmas: x.p.id_puskesmas, nama_klaster: KL[suf] }, v)); }, undo: x => { if (before) Object.assign(ex, before); else x.klaster = x.klaster.filter(k => k.id_klaster !== id); }, action: 'klaster.simpan', data: Object.assign({ suf }, v), ok: KL[suf] + ' disimpan.' });
  };

  // ---------- MASTER PUSKESMAS (Dinkes) ----------
  const mf = { q: '' };
  function masterRows() { const q = mf.q.toLowerCase(); return APP.st.katalog.filter(k => !q || (k.nama + ' ' + k.distrik + ' ' + k.kode).toLowerCase().indexOf(q) > -1); }
  function masterTable() {
    const list = masterRows();
    return '<div class="tw"><table class="t"><thead><tr><th>Puskesmas</th><th>Kode</th><th>Kategori</th><th>Distrik</th><th class="n">Kampung</th><th class="n">Sasaran</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>' + (list.length ? list.map(k => '<tr><td><b>' + esc(k.nama) + '</b><div class="small muted">' + esc(k.id) + '</div></td><td class="tn">' + esc(k.kode) + '</td><td>' + esc(k.kategori) + '</td><td>' + esc(k.distrik) + '</td><td class="n">' + k.kampung + '</td><td class="n">' + nf(k.sasaran) + '</td><td>' + APP.statusBadge(k.status) + '</td><td class="right"><div class="row" style="justify-content:flex-end"><button class="btn sm" data-act="vopen" data-id="' + esc(k.id) + '" data-pf="adm">' + ic('edit', 'sm') + 'Kelola</button><button class="btn sm ghost" aria-label="Hapus ' + esc(k.nama) + '" data-act="pdel" data-id="' + esc(k.id) + '">' + ic('trash', 'sm') + '</button></div></td></tr>').join('') : '<tr><td colspan="8" class="center muted">Belum ada data.</td></tr>') + '</tbody></table></div>';
  }
  APP.ins.mq = APP.debounce(el => { mf.q = el.value; APP.$('#mt').innerHTML = masterTable(); }, 60);
  aroute('/admin/puskesmas', 'Master Puskesmas', view => {
    if (!isDinkes()) { APP.go('/admin'); return; }
    view.innerHTML = '<div class="page">' + head('Master Puskesmas', 'Kelola daftar Puskesmas, buka profil untuk disunting, dan verifikasi tayang.', '<button class="btn primary" data-act="padd">' + ic('plus', 'sm') + 'Tambah Puskesmas</button>') + '<div class="card pad"><div class="with-ic mb16" style="max-width:380px">' + ic('search') + '<input class="input" data-in="mq" placeholder="Cari Puskesmas, distrik, kode…" value="' + esc(mf.q) + '"></div><div id="mt">' + masterTable() + '</div></div></div>';
  }, { needCtx: false, ctx: false });
  APP.acts.padd = () => APP.modal({ title: 'Tambah Puskesmas', body: '<form data-form="padd" class="col gap16"><div class="field"><label for="pn">Nama Puskesmas *</label><input class="input" id="pn" name="nama" required maxlength="100" placeholder="mis. Puskesmas Okaom" data-in="pslug"></div><div class="grid2"><div class="field"><label for="pid">ID / tautan unik</label><input class="input" id="pid" name="id" maxlength="40" placeholder="okaom"><span class="small muted">Dipakai di tautan ?p=…, tidak bisa diubah.</span></div><div class="field"><label for="pk">Kode registrasi</label><input class="input" id="pk" name="kode" maxlength="30"></div></div><div class="grid2"><div class="field"><label for="pka">Kategori</label><input class="input" id="pka" name="kat" list="katlist2" maxlength="60"><datalist id="katlist2">' + KAT.map(x => '<option value="' + x + '">').join('') + '</datalist></div><div class="field"><label for="pd">Distrik</label><input class="input" id="pd" name="distrik" maxlength="100"></div></div><button class="btn primary block" type="submit">Tambah Puskesmas</button></form>' });
  APP.ins.pslug = el => { const i = APP.$('#pid'); if (i && !i.dataset.manual) i.value = APP.slug(el.value); };
  d.addEventListener('input', e => { if (e.target.id === 'pid') e.target.dataset.manual = '1'; });
  APP.forms.padd = async f => {
    const nama = f.nama.value.trim(), id = (f.id.value.trim() || APP.slug(nama)).toLowerCase(); if (!nama) return;
    const b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Menyimpan…';
    try { await APP.call('puskesmas.buat', { nama_puskesmas: nama, id_puskesmas: id, kode_registrasi: f.kode.value.trim(), kategori: f.kat.value.trim(), alamat_distrik: f.distrik.value.trim() }); APP.closeModal(); APP.toast('Puskesmas ditambahkan.'); APP.ls.set('ctx', id); APP.booted = false; await APP.boot(); }
    catch (e) { b.disabled = false; b.textContent = 'Tambah Puskesmas'; APP.toast(e.message, 'error'); }
  };
  APP.acts.pdel = el => {
    const id = el.dataset.id, k = APP.st.katalog.filter(x => x.id === id)[0];
    APP.modal({ title: 'Hapus ' + k.nama, body: '<form data-form="pdel" data-id="' + esc(id) + '" class="col gap16"><div class="kv" style="background:var(--error-soft);border-color:transparent">Seluruh profil, klaster, SDM, jejaring, sasaran, dan berita milik Puskesmas ini akan <b>dihapus permanen</b>. Akun Admin Puskesmas terkait dinonaktifkan.</div><div class="field"><label for="pc">Ketik <b>' + esc(id) + '</b> untuk mengonfirmasi</label><input class="input" id="pc" name="c" autocomplete="off" required></div><button class="btn danger block" type="submit">Hapus permanen</button></form>' });
  };
  APP.forms.pdel = async f => {
    const id = f.dataset.id; if (f.c.value.trim() !== id) return APP.toast('Konfirmasi tidak cocok.', 'error');
    try { await APP.call('puskesmas.hapus', { id_puskesmas: id, konfirmasi: id }); APP.closeModal(); APP.toast('Puskesmas dihapus.'); delete APP.st.cache[id]; if (APP.st.ctx === id) APP.ls.del('ctx'); APP.booted = false; await APP.boot(); }
    catch (e) { APP.toast(e.message, 'error'); }
  };

  // ---------- PENGATURAN ----------
  function userTable() {
    const st = APP.st;
    return '<div class="tw"><table class="t"><thead><tr><th>Username</th><th>Peran</th><th>Puskesmas</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>' + st.users.map(u => '<tr><td><b>' + esc(u.username) + '</b></td><td>' + esc(u.role) + '</td><td>' + esc(u.id_puskesmas || '—') + '</td><td>' + (u.aktif ? '<span class="badge ok dot">Aktif</span>' : '<span class="badge draft dot">Nonaktif</span>') + '</td><td class="right"><div class="row" style="justify-content:flex-end"><button class="btn sm" data-act="ureset" data-id="' + esc(u.id_user) + '">' + ic('key', 'sm') + 'Reset sandi</button><button class="btn sm" data-act="ustat" data-id="' + esc(u.id_user) + '" data-a="' + (u.aktif ? '0' : '1') + '">' + (u.aktif ? 'Nonaktifkan' : 'Aktifkan') + '</button></div></td></tr>').join('') + '</tbody></table></div>';
  }
  aroute('/admin/pengaturan', 'Pengaturan', view => {
    const st = APP.st;
    view.innerHTML = '<div class="page">' + head('Pengaturan', 'Keamanan akun' + (isDinkes() ? ' dan manajemen pengguna.' : '.')) + '<div class="layout2"><div class="card pad"><div class="card-h"><h3>Ganti Kata Sandi</h3></div><form data-form="sandi" class="col gap16"><div class="kv small">Masuk sebagai <b>' + esc(st.user.username) + '</b> • ' + esc(st.user.role) + '</div><div class="field"><label for="s1">Kata sandi lama</label><input class="input" id="s1" name="lama" type="password" autocomplete="current-password" required></div><div class="field"><label for="s2">Kata sandi baru</label><input class="input" id="s2" name="baru" type="password" autocomplete="new-password" minlength="8" required><span class="small muted">Minimal 8 karakter, mengandung huruf dan angka.</span></div><div class="field"><label for="s3">Ulangi kata sandi baru</label><input class="input" id="s3" name="ulang" type="password" autocomplete="new-password" required></div><div><button class="btn primary" type="submit">' + ic('lock', 'sm') + 'Ganti kata sandi</button></div></form></div>' +
      '<div class="card pad"><div class="card-h"><h3>Data &amp; Sinkronisasi</h3></div><div class="col"><p class="small muted">Aplikasi menyimpan salinan data di perangkat agar menu terbuka seketika. Bila data terasa belum terbarui, sinkronkan ulang.</p><div class="row wrap"><button class="btn" data-act="reboot">' + ic('refresh', 'sm') + 'Sinkronkan ulang</button><button class="btn" data-act="clearcache">' + ic('trash', 'sm') + 'Bersihkan cache lokal</button></div><p class="small muted mt16">Versi antarmuka 1.0.0 • Hak cipta Benediktus Mite Wae, SKM</p></div></div></div>' +
      (isDinkes() ? '<div class="card pad mt16"><div class="card-h"><div><h3>Akun Pengguna</h3><p class="small muted">Buat akun Admin Puskesmas / Dinkes. Sandi sementara hanya tampil sekali.</p></div><button class="btn primary" data-act="uadd">' + ic('plus', 'sm') + 'Buat akun</button></div><div id="ut">' + userTable() + '</div></div>' : '') + '</div>';
  }, { needCtx: false, ctx: false });
  APP.acts.clearcache = () => { APP.ls.clearPrefix('c:'); APP.toast('Cache publik dibersihkan.'); };
  APP.forms.sandi = async f => {
    if (f.baru.value !== f.ulang.value) return APP.toast('Konfirmasi kata sandi tidak sama.', 'error');
    try { const r = await APP.call('akun.sandi', { lama: f.lama.value, baru: f.baru.value }); APP.setAuth(r); f.reset(); APP.toast('Kata sandi diganti. Sesi di perangkat lain berakhir.'); } catch (e) { APP.toast(e.message, 'error'); }
  };
  const showPw = (title, user, pw) => APP.modal({ title, body: '<p>Sampaikan sandi sementara ini kepada <b>' + esc(user) + '</b>. Sandi <b>hanya tampil sekali</b> dan tidak dapat dilihat lagi.</p><div class="kv mt16 row" style="background:var(--gold-soft)"><code class="grow b" style="font-size:18px;letter-spacing:.04em" id="pwv">' + esc(pw) + '</code><button class="btn sm" data-act="copylink" data-u="' + esc(pw) + '">' + ic('copy', 'sm') + 'Salin</button></div><p class="small muted mt16">Minta pengguna segera menggantinya di menu Pengaturan.</p>', foot: '<button class="btn primary" data-act="mclose">Selesai</button>' });
  APP.acts.uadd = () => APP.modal({ title: 'Buat akun pengguna', body: '<form data-form="uadd" class="col gap16"><div class="field"><label for="un">Username *</label><input class="input" id="un" name="username" required maxlength="80" autocapitalize="none" placeholder="admin.okaom"></div><div class="field"><label for="ur">Peran</label><select class="input" id="ur" name="role" data-ch="urole"><option value="ADMIN_PUSKESMAS">ADMIN_PUSKESMAS</option><option value="ADMIN_DINKES">ADMIN_DINKES</option></select></div><div class="field" id="upw"><label for="up">Puskesmas</label><select class="input" id="up" name="idp">' + APP.st.katalog.map(k => '<option value="' + esc(k.id) + '">' + esc(k.nama) + '</option>').join('') + '</select></div><button class="btn primary block" type="submit">Buat akun</button></form>' });
  APP.chs.urole = el => { APP.$('#upw').hidden = el.value === 'ADMIN_DINKES'; };
  APP.forms.uadd = async f => {
    try { const r = await APP.call('user.buat', { username: f.username.value.trim(), role: f.role.value, id_puskesmas: f.idp.value }); APP.st.users.push(r.user); APP.closeModal(); const t = APP.$('#ut'); if (t) t.innerHTML = userTable(); showPw('Akun dibuat', r.user.username, r.password); } catch (e) { APP.toast(e.message, 'error'); }
  };
  APP.acts.ureset = async el => {
    const u = APP.st.users.filter(x => x.id_user === el.dataset.id)[0];
    if (!(await APP.confirm({ title: 'Reset kata sandi', msg: 'Buat sandi sementara baru untuk <b>' + esc(u.username) + '</b>? Sesi aktifnya akan berakhir.', ok: 'Ya, reset' }))) return;
    try { const r = await APP.call('user.reset', { id_user: u.id_user }); showPw('Sandi sementara baru', r.username, r.password); } catch (e) { APP.toast(e.message, 'error'); }
  };
  APP.acts.ustat = async el => {
    const u = APP.st.users.filter(x => x.id_user === el.dataset.id)[0], aktif = el.dataset.a === '1';
    try { await APP.call('user.status', { id_user: u.id_user, aktif }); u.aktif = aktif; APP.$('#ut').innerHTML = userTable(); APP.toast(u.username + (aktif ? ' diaktifkan.' : ' dinonaktifkan.')); } catch (e) { APP.toast(e.message, 'error'); }
  };
})(window);
