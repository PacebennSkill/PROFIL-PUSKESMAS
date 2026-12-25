/* public.js — kerangka publik, direktori, landing page Puskesmas, halaman Klaster ILP & Jadwal, login. */
(function (w) {
  'use strict';
  const APP = w.APP, esc = APP.esc, ic = APP.ic, nf = APP.nf, d = document;
  const YEAR = new Date().getFullYear();
  const COPY = '© ' + YEAR + ' <b>Benediktus Mite Wae, SKM</b> — Dinas Kesehatan Kabupaten Pegunungan Bintang';

  const footer = () => '<footer class="foot"><div class="in"><span>' + COPY + '</span><span>Permenkes No. 19 Tahun 2024 &nbsp;•&nbsp; KMK No. HK.01.07/MENKES/2015/2023</span></div></footer>';

  // ---------- kerangka ----------
  APP.shells.pub = (r, path, same, set) => {
    const app = APP.$('#app');
    if (!same) {
      app.innerHTML = '<header class="pubnav"><div class="in"><a class="brand" href="#/">' +
        '<span class="lg">' + ic('cross', 'lg') + '</span><span>PROFIL PUSKESMAS</span></a>' +
        '<nav aria-label="Navigasi publik"><a href="#/" data-n="/">Direktori</a><a href="#/klaster" data-n="/klaster">Klaster ILP</a><a href="#/jadwal" data-n="/jadwal">Jadwal Layanan</a></nav>' +
        '<label class="sr">' + ic('search', 'sm') + '<input id="gsearch" type="search" placeholder="Cari Puskesmas atau layanan…" aria-label="Cari Puskesmas" data-in="gsearch" autocomplete="off"></label>' +
        '<span class="sync" title="Tersinkron" style="margin:0 2px"></span>' +
        '<a class="btn gold" id="adminbtn" href="#/login"></a></div></header><main id="view"></main>' + footer();
      set();
    }
    APP.$$('.pubnav nav a').forEach(a => a.classList.toggle('on', a.dataset.n === (path.indexOf('/p/') === 0 ? '/' : path)));
    const ab = APP.$('#adminbtn');
    ab.href = APP.isAuth() ? '#/admin' : '#/login';
    ab.innerHTML = ic('lock', 'sm') + (APP.isAuth() ? 'Dasbor Admin' : 'Admin Login');
    return APP.$('#view');
  };
  APP.shells.bare = (r, path, same, set) => {
    APP.$('#app').innerHTML = '<div class="loginw"><div class="loginc"><div id="view"></div></div><footer class="foot" style="margin:0;text-align:center"><div class="in" style="justify-content:center"><span>' + COPY + '</span></div></footer></div>';
    set(); APP.layout = 'bare'; return APP.$('#view');
  };
  APP.ins.gsearch = APP.debounce(el => { APP.filter = Object.assign(APP.filter || {}, { q: el.value }); if (APP.path() !== '/') APP.go('/'); else paintCards(); }, 120);

  // ---------- util tampilan ----------
  const statusBadge = s => s === 'Terverifikasi' ? '<span class="badge ok dot">Terverifikasi</span>' : s === 'Menunggu' ? '<span class="badge warn dot">Menunggu</span>' : s === 'Ditolak' ? '<span class="badge err dot">Ditolak</span>' : '<span class="badge draft dot">Draft</span>';
  APP.statusBadge = statusBadge;
  const errBox = (msg, retry) => '<div class="card pad empty"><div class="ico">' + ic('cloudoff', 'lg') + '</div><b>Data belum dapat dimuat</b><p class="small mt8">' + esc(msg) + '</p>' + (retry ? '<button class="btn mt16" data-act="retry">' + ic('refresh', 'sm') + 'Coba lagi</button>' : '') + '</div>';
  APP.errBox = errBox;
  APP.acts.retry = () => APP.render();
  const sk = n => Array.from({ length: n }, () => '<div class="card pk"><div class="sk" style="height:22px;width:60%"></div><div class="sk" style="height:28px;width:80%"></div><div class="sk" style="height:60px"></div></div>').join('');

  // ---------- DIREKTORI ----------
  APP.filter = APP.filter || { q: '', distrik: '', kategori: '' };
  function paintFilters(cat) {
    const ds = Array.from(new Set(cat.puskesmas.map(p => p.distrik).filter(Boolean))).sort();
    const ks = Array.from(new Set(cat.puskesmas.map(p => p.kategori).filter(Boolean))).sort();
    const F = APP.filter;
    const sd = APP.$('#fd'), sk2 = APP.$('#fk'); if (!sd) return;
    sd.innerHTML = '<option value="">Semua Distrik (' + ds.length + ' Distrik)</option>' + ds.map(x => '<option' + (F.distrik === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
    sk2.innerHTML = '<option value="">Semua Kategori</option>' + ks.map(x => '<option' + (F.kategori === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
  }
  function paintCards() {
    const cat = APP.cat, box = APP.$('#cards'); if (!cat || !box) return;
    const F = APP.filter, q = (F.q || '').toLowerCase().trim();
    const list = cat.puskesmas.filter(p => (!q || (p.nama + ' ' + p.kode + ' ' + p.distrik).toLowerCase().indexOf(q) > -1) && (!F.distrik || p.distrik === F.distrik) && (!F.kategori || p.kategori === F.kategori));
    box.innerHTML = list.length ? list.map(p =>
      '<a class="card pk" href="#/p/' + esc(p.id) + '" data-pf="pf" data-id="' + esc(p.id) + '">' +
      '<div class="row between"><span class="badge">' + esc(p.kategori || 'Puskesmas') + '</span>' + statusBadge(p.status) + '</div>' +
      '<h3>' + esc(p.nama) + '</h3><div class="meta"><div>' + ic('hash', 'sm') + 'Kode Registrasi: <b>' + esc(p.kode || '-') + '</b></div><div>' + ic('pin', 'sm') + 'Distrik: <b>' + esc(p.distrik || '-') + '</b></div><div>' + ic('building', 'sm') + 'Jumlah Kampung: <b>' + p.kampung + ' Kampung</b></div></div>' +
      '<div class="ft"><span>' + (p.status === 'Terverifikasi' && p.klaster ? p.klaster + ' Klaster ILP Aktif' : 'Pemutakhiran Data') + '</span><span class="go">Lihat Profil ' + ic('right', 'sm') + '</span></div></a>').join('')
      : '<div class="card pad empty" style="grid-column:1/-1"><div class="ico">' + ic('search', 'lg') + '</div><b>Tidak ada Puskesmas yang cocok</b><p class="small mt8">Ubah kata kunci atau reset filter.</p></div>';
    const aktif = [F.q && '“' + F.q + '”', F.distrik, F.kategori].filter(Boolean);
    APP.$('#fa').innerHTML = '<span class="small muted">Filter Aktif:</span><span class="chip">Kab. Pegunungan Bintang</span>' + aktif.map(x => '<span class="chip">' + esc(x) + '</span>').join('') + '<span class="chip ok">Menampilkan ' + list.length + ' dari ' + cat.puskesmas.length + ' Puskesmas</span>';
  }
  function paintNews(list) {
    const el = APP.$('#news'); if (!el) return;
    el.innerHTML = list && list.length ? '<div class="card pad mt24"><div class="card-h"><h2 class="row">' + ic('mega') + 'Pengumuman Dinas Kesehatan</h2></div><div class="news">' + list.map(b =>
      '<div><div class="row between mb8"><span class="badge warn">' + esc(b.kategori) + '</span><span class="small muted">' + esc(APP.date(b.tanggal_publikasi)) + '</span></div><b>' + esc(b.judul) + '</b><p class="small muted mt8">' + esc(b.isi_ringkas) + '</p></div>').join('') + '</div></div>' : '';
  }
  APP.ins.fq = APP.debounce(el => { APP.filter.q = el.value; paintCards(); }, 60);
  APP.chs.fd = el => { APP.filter.distrik = el.value; paintCards(); };
  APP.chs.fk = el => { APP.filter.kategori = el.value; paintCards(); };
  APP.acts.freset = () => { APP.filter = { q: '', distrik: '', kategori: '' }; APP.$('#fq').value = ''; const g = APP.$('#gsearch'); if (g) g.value = ''; paintFilters(APP.cat); paintCards(); };
  APP.pf.pf = id => { APP.swr('pf:' + id, 'profil', { p: id }, { ttl: 120000 }).catch(() => { }); }; // prefetch saat hover/sentuh

  APP.route('/', {
    layout: 'pub', title: 'Direktori Puskesmas',
    render(params, view, tok) {
      const F = APP.filter;
      view.innerHTML = '<div class="wrap"><span class="chip ok">' + ic('shield', 'sm') + 'Dinas Kesehatan Kabupaten Pegunungan Bintang</span>' +
        '<h1 class="h-display mt16">Direktori 35 Puskesmas Kabupaten Pegunungan Bintang</h1>' +
        '<p class="mt8 muted" style="max-width:820px;font-size:16px;line-height:24px">Portal informasi resmi fasilitas pelayanan kesehatan tingkat pertama sesuai <b style="color:var(--text)">Permenkes No. 19 Tahun 2024</b> &amp; <b style="color:var(--text)">KMK No. HK.01.07/MENKES/2015/2023</b> (ILP).</p>' +
        '<div class="card filters mt24"><div class="with-ic">' + ic('search') + '<input class="input" id="fq" data-in="fq" placeholder="Cari nama Puskesmas atau kode registrasi…" value="' + esc(F.q) + '" aria-label="Cari Puskesmas" autocomplete="off"></div>' +
        '<select class="input" id="fd" data-ch="fd" aria-label="Filter distrik"><option value="">Semua Distrik</option></select><select class="input" id="fk" data-ch="fk" aria-label="Filter kategori"><option value="">Semua Kategori</option></select>' +
        '<div class="row wrap" style="grid-column:1/-1;border-top:1px solid var(--border);padding-top:12px;justify-content:space-between"><div class="row wrap" id="fa"></div><button class="btn ghost sm" data-act="freset">Reset Filter</button></div></div>' +
        '<div class="cards mt24" id="cards">' + sk(6) + '</div><div id="news"></div></div>';
      let painted = false;
      const paint = cat => { if (!APP.alive(tok)) return; APP.cat = cat; painted = true; paintFilters(cat); paintCards(); paintNews(cat.berita); };
      const c0 = APP.cached('cat'); if (c0 && !APP.cat) APP.cat = c0;
      APP.swr('cat', 'katalog', {}, { ttl: 300000, onData: paint }).then(c => { if (!painted && APP.alive(tok)) paint(c); }).catch(e => { if (!painted && APP.alive(tok)) APP.$('#cards').innerHTML = '<div style="grid-column:1/-1">' + errBox(e.message, true) + '</div>'; });
    }
  });

  // ---------- LANDING PAGE PUSKESMAS ----------
  const KL_ICON = ['cross', 'heart', 'users', 'shield', 'net'];
  function landing(dt) {
    const p = dt.p, vm = APP.parseVisiMisi(p.visi_misi), jam = APP.parseJam(p.jam_layanan), kr = APP.koor(p.koordinat_peta);
    const foto = APP.safeUrl(p.url_foto_gedung), sas = dt.sasaran, rows = sas.rows.slice().sort((a, b) => b.total_penduduk - a.total_penduduk), mx = rows.length ? rows[0].total_penduduk : 1;
    APP.land = dt;
    let h = '<div class="wrap"><div class="hero">' + (foto ? '<img src="' + esc(foto) + '" alt="Gedung ' + esc(p.nama_puskesmas) + '" fetchpriority="high" decoding="async">' : '') +
      '<div class="tx"><div><span class="chip">' + ic('shield', 'sm') + 'Kode Reg: ' + esc(p.kode_registrasi || '-') + ' • ' + esc(p.kategori || 'Puskesmas') + ' • ' + esc(p.status_verifikasi === 'Terverifikasi' ? 'Terverifikasi' : 'Belum diverifikasi') + '</span>' +
      '<h1 class="mt8">' + esc(p.nama_puskesmas) + '</h1><p style="max-width:640px;opacity:.92;margin-top:6px">Distrik ' + esc(p.alamat_distrik || '-') + ', Kabupaten Pegunungan Bintang, Provinsi Papua Pegunungan • Pelayanan Kesehatan Primer Terintegrasi (ILP)</p></div>' +
      '<button class="btn" data-act="cetakprofil">' + ic('print', 'sm') + 'Cetak Profil A4</button></div></div>';
    h += '<div class="layout2 mt16"><section class="card pad accent"><div class="card-h"><h2 class="row">' + ic('flag') + 'Visi, Misi &amp; Tata Nilai</h2></div>' +
      (vm.visi ? '<div class="lbl muted">VISI</div><p class="mt8" style="font-style:italic">“' + esc(vm.visi) + '”</p>' : '<p class="muted">Visi belum diisi.</p>') +
      (vm.misi.length ? '<div class="lbl muted mt16">MISI UTAMA</div><ul style="margin:6px 0 0;padding-left:18px">' + vm.misi.map(m => '<li class="mb8">' + esc(m) + '</li>').join('') + '</ul>' : '') +
      '<div class="grid2 mt16" style="border-top:1px solid var(--border);padding-top:12px"><div><div class="lbl muted">MOTTO</div><p class="mt8">' + esc(p.motto || '-') + '</p></div><div><div class="lbl muted">TATA NILAI</div><p class="mt8 b">' + esc(p.tata_nilai || '-') + '</p></div></div></section>' +
      '<section class="card pad accent"><div class="card-h"><h2 class="row">' + ic('clock') + 'Jam Layanan &amp; Kontak Resmi</h2></div><div class="grid2">' +
      (jam.length ? jam.map(j => '<div class="kv"><div class="k">' + esc(j.label) + '</div><div class="v">' + esc(j.hari) + '</div><div class="small muted">' + esc(j.jam) + '</div></div>').join('') : '<p class="muted" style="grid-column:1/-1">Jam layanan belum diisi.</p>') +
      '</div><div class="row between wrap mt24" style="border-top:1px solid var(--border);padding-top:14px"><div><div class="lbl muted">KONTAK WHATSAPP LAYANAN</div><div class="b tn" style="font-size:18px">' + esc(APP.waFmt(p.kontak_wa) || '-') + '</div></div>' +
      (p.kontak_wa ? '<a class="btn primary" target="_blank" rel="noopener" href="' + esc(APP.waLink(p.kontak_wa)) + '">' + ic('wa', 'sm') + 'Hubungi WA Puskesmas</a>' : '') + '</div></section></div>';
    h += '<section class="card pad mt16"><div class="card-h"><div><h2>Integrasi Layanan Primer (5 Klaster ILP)</h2><p class="small muted">Berdasarkan KMK No. HK.01.07/MENKES/2015/2023 tentang Petunjuk Teknis Integrasi Pelayanan Kesehatan Primer</p></div></div>' +
      '<div class="pills" role="tablist" id="ktabs">' + dt.klaster.map((k, i) => '<button class="pill" role="tab" aria-selected="' + (i === 1 ? 'true' : 'false') + '" data-act="ktab" data-i="' + i + '">' + esc(k.nama_klaster) + '</button>').join('') + '</div><div id="kpanel" class="mt16"></div></section>';
    h += '<div class="layout2 w mt16"><section class="card pad"><div class="card-h"><div><h2>Sasaran Siklus Hidup per Kampung</h2><p class="small muted">Distribusi sasaran aktif Tahun ' + esc(sas.tahun || '-') + ' (Jiwa)</p></div>' + (rows.length ? '<span class="badge ok">Total: ' + nf(sas.tot.total_penduduk) + ' Jiwa</span>' : '') + '</div>' +
      (rows.length ? rows.map((r, i) => '<div class="mb16"><div class="row between small"><span>Kampung ' + esc(r.nama_kampung) + '</span><span class="tn muted">' + nf(r.total_penduduk) + ' Jiwa</span></div><div class="bar ' + (i === 0 ? '' : i < rows.length - 1 || rows.length < 3 ? 'mid' : 'gold') + '" style="margin-top:6px"><i style="width:' + Math.max(2, Math.round(r.total_penduduk * 100 / mx)) + '%"></i></div></div>').join('') : '<div class="empty small">Data sasaran belum tersedia.</div>') + '</section>' +
      '<section class="card pad"><div class="card-h"><div><h2>Koordinat &amp; Lokasi Fasilitas</h2><p class="small muted">Distrik ' + esc(p.alamat_distrik || '-') + ', Kab. Pegunungan Bintang</p></div></div><div class="mapph" id="mapbox">' +
      (kr ? '<div><div class="mb8">' + ic('pin', 'lg') + '</div><button class="btn" data-act="showmap">Tampilkan peta</button> <a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + kr.lat + ',' + kr.lng + '">' + ic('ext', 'sm') + 'Buka di Maps</a></div>' : '<span class="small">Koordinat belum diisi.</span>') + '</div>' +
      '<div class="grid2 mt16"><div class="kv"><div class="k">Latitude</div><div class="v tn">' + (kr ? kr.lat + '°' : '-') + '</div></div><div class="kv"><div class="k">Longitude</div><div class="v tn">' + (kr ? kr.lng + '°' : '-') + '</div></div></div></section></div>';
    h += '<section class="card pad mt16"><div class="card-h"><div><h2>Jejaring Pustu &amp; Posyandu</h2><p class="small muted">Status operasional unit pelayanan tingkat kampung</p></div></div>' +
      (dt.jejaring.length ? '<div class="tw"><table class="t"><thead><tr><th>Nama Unit Jejaring</th><th>Jenis</th><th>Kampung</th><th>Status</th></tr></thead><tbody>' + dt.jejaring.map(j => '<tr><td><b>' + esc(j.nama_unit) + '</b></td><td>' + esc(j.jenis) + '</td><td>' + esc(j.kampung_desa) + '</td><td><span class="badge ' + (j.status_operasional === 'Aktif' ? 'ok' : j.status_operasional === 'Menunggu' ? 'warn' : 'draft') + '">' + esc(j.status_operasional) + '</span></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty small">Belum ada data jejaring.</div>') + '</section>';
    if (dt.sdm.length) h += '<section class="card pad mt16"><div class="card-h"><div><h2>Tenaga Kesehatan</h2><p class="small muted">Sumber daya manusia kesehatan Puskesmas</p></div></div><div class="sdm">' + dt.sdm.map(s => '<div class="card flat p pad" style="text-align:center"><div class="avatar">' + (APP.safeUrl(s.url_foto) ? '<img loading="lazy" decoding="async" alt="" src="' + esc(s.url_foto) + '">' : esc(APP.initials(s.nama_lengkap))) + '</div><b>' + esc(s.nama_lengkap) + '</b><div class="small muted">' + esc(s.profesi_jabatan) + '</div><div class="small muted">' + esc(s.status_kepegawaian) + '</div></div>').join('') + '</div></section>';
    h += '<section class="card pad mt16"><div class="card-h"><h2 class="row">' + ic('mega') + 'Pengumuman &amp; Informasi Publik</h2></div>' +
      (dt.berita.length ? '<div class="news">' + dt.berita.map(b => '<div>' + (APP.safeUrl(b.url_gambar) ? '<img loading="lazy" decoding="async" alt="" src="' + esc(b.url_gambar) + '" style="border-radius:8px;margin-bottom:10px;max-height:160px;width:100%;object-fit:cover">' : '') + '<div class="row between mb8"><span class="badge ' + (b.kategori === 'Pengumuman' ? 'warn' : 'ok') + '">' + esc(b.kategori) + '</span><span class="small muted">' + esc(APP.date(b.tanggal_publikasi)) + '</span></div><b>' + esc(b.judul) + '</b><p class="small muted mt8">' + esc(b.isi_ringkas) + '</p></div>').join('') + '</div>' : '<div class="empty small">Belum ada pengumuman.</div>') + '</section></div>';
    return h;
  }
  function klasterPanel(i) {
    const k = APP.land.klaster[i], box = APP.$('#kpanel'); if (!k || !box) return;
    APP.$$('#ktabs .pill').forEach((b, j) => b.setAttribute('aria-selected', j === i ? 'true' : 'false'));
    box.innerHTML = '<div class="klaster-box"><div><span class="badge ok">' + esc(k.nama_klaster) + '</span><h3 class="mt8" style="font-size:20px">' + esc(k.nama_klaster.replace(/^Klaster \d\s*/, '')) + '</h3><p class="mt8 muted">' + esc(k.deskripsi_layanan || 'Deskripsi layanan belum diisi.') + '</p></div>' +
      '<div class="kv" style="background:#fff"><div class="k">Penanggung Jawab</div><div class="v" style="font-size:15px">' + esc(k.penanggung_jawab || '-') + '</div><div class="k mt16">Jadwal Layanan</div><div class="small">' + esc(k.jadwal_layanan || '-') + '</div></div></div>';
  }
  APP.acts.ktab = el => klasterPanel(+el.dataset.i);
  APP.acts.showmap = () => { const kr = APP.koor(APP.land.p.koordinat_peta); if (kr) APP.$('#mapbox').innerHTML = '<iframe title="Peta lokasi" loading="lazy" referrerpolicy="no-referrer" src="https://maps.google.com/maps?q=' + kr.lat + ',' + kr.lng + '&z=13&output=embed"></iframe>'; };
  APP.acts.cetakprofil = () => APP.cetak(APP.doc.profil(APP.land), 'Profil ' + APP.land.p.nama_puskesmas);
  APP.route('/p/:id', {
    layout: 'pub', title: p => 'Profil ' + p.id,
    render(params, view, tok) {
      const id = params.id.toLowerCase(); let painted = false;
      view.innerHTML = '<div class="wrap"><div class="sk" style="height:260px;border-radius:12px"></div><div class="layout2 mt16"><div class="sk" style="height:240px"></div><div class="sk" style="height:240px"></div></div></div>';
      const paint = data => {
        if (!APP.alive(tok)) return; painted = true; view.innerHTML = landing(data); klasterPanel(Math.min(1, data.klaster.length - 1));
        d.title = 'Profil ' + data.p.nama_puskesmas + ' — PROFIL PUSKESMAS';
      };
      APP.swr('pf:' + id, 'profil', { p: id }, { ttl: 120000, onData: paint }).then(x => { if (!painted && APP.alive(tok)) paint(x); })
        .catch(e => { if (!painted && APP.alive(tok)) view.innerHTML = '<div class="wrap">' + (e.message.indexOf('tidak ditemukan') > -1 ? '<div class="card pad empty"><div class="ico">' + ic('search', 'lg') + '</div><b>Puskesmas tidak ditemukan</b><p class="small mt8">Periksa tautan atau pilih dari direktori.</p><a class="btn primary mt16" href="#/">Ke Direktori</a></div>' : errBox(e.message, true)) + '</div>'; });
    }
  });

  // ---------- KLASTER ILP (informasi umum) ----------
  const ILP = [
    ['Klaster 1 — Manajemen', 'cross', 'Perencanaan, penganggaran, tata kelola, manajemen sumber daya, mutu, dan sistem informasi Puskesmas sebagai penggerak seluruh klaster.'],
    ['Klaster 2 — Ibu & Anak', 'heart', 'Layanan ibu hamil, bersalin, nifas, bayi baru lahir, bayi, balita, anak prasekolah, serta anak sekolah dan remaja.'],
    ['Klaster 3 — Usia Dewasa & Lansia', 'users', 'Layanan kesehatan usia produktif (skrining dan pengendalian penyakit tidak menular) serta kesehatan lansia.'],
    ['Klaster 4 — Penanggulangan Penyakit Menular', 'shield', 'Pencegahan, deteksi dini, dan penanggulangan penyakit menular serta kewaspadaan dini kejadian luar biasa.'],
    ['Lintas Klaster', 'net', 'Layanan penunjang yang melintasi klaster, seperti gawat darurat, farmasi, laboratorium, dan kesehatan lingkungan.']
  ];
  APP.route('/klaster', {
    layout: 'pub', title: 'Klaster ILP',
    render(p, view) {
      view.innerHTML = '<div class="wrap"><span class="chip ok">' + ic('info', 'sm') + 'KMK No. HK.01.07/MENKES/2015/2023</span><h1 class="h-display mt16">Integrasi Layanan Primer (ILP)</h1><p class="muted mt8" style="max-width:760px;font-size:16px;line-height:24px">Pelayanan kesehatan primer diselenggarakan terintegrasi dalam 5 klaster. Setiap profil Puskesmas menampilkan layanan, penanggung jawab, dan jadwal untuk tiap klaster.</p><div class="cards mt24">' +
        ILP.map(k => '<div class="card pk"><span class="badge ok" style="align-self:flex-start;height:36px;width:36px;padding:0;justify-content:center;border-radius:10px">' + ic(k[1]) + '</span><h3>' + k[0] + '</h3><p class="muted">' + k[2] + '</p></div>').join('') + '</div><div class="row mt24"><a class="btn primary" href="#/">' + ic('search', 'sm') + 'Cari Puskesmas</a></div></div>';
    }
  });

  // ---------- JADWAL LAYANAN (agregat) ----------
  APP.route('/jadwal', {
    layout: 'pub', title: 'Jadwal Layanan',
    render(p, view, tok) {
      view.innerHTML = '<div class="wrap"><h1 class="h-display">Jadwal Layanan Puskesmas</h1><p class="muted mt8" style="font-size:16px">Jam layanan resmi tiap Puskesmas. Hubungi nomor WhatsApp layanan untuk informasi terbaru.</p><div class="card pad mt24"><div class="with-ic">' + ic('search') + '<input class="input" id="jq" data-in="jq" placeholder="Cari Puskesmas atau distrik…" autocomplete="off"></div><div class="tw mt16"><table class="t"><thead><tr><th>Puskesmas</th><th>Distrik</th><th>Jam Layanan</th><th>Kontak</th><th></th></tr></thead><tbody id="jb"><tr><td colspan="5"><div class="sk" style="height:60px"></div></td></tr></tbody></table></div></div></div>';
      const paint = () => {
        if (!APP.alive(tok) || !APP.cat) return; const q = (APP.$('#jq') ? APP.$('#jq').value : '').toLowerCase();
        const list = APP.cat.puskesmas.filter(x => !q || (x.nama + ' ' + x.distrik).toLowerCase().indexOf(q) > -1);
        APP.$('#jb').innerHTML = list.length ? list.map(x => { const j = APP.parseJam(x.jam); return '<tr><td><b>' + esc(x.nama) + '</b></td><td>' + esc(x.distrik) + '</td><td>' + (j.length ? j.map(r => '<div><b>' + esc(r.label) + ':</b> ' + esc(r.hari + ' ' + r.jam) + '</div>').join('') : '<span class="muted">Belum diisi</span>') + '</td><td class="tn">' + (x.wa ? '<a class="b" target="_blank" rel="noopener" href="' + esc(APP.waLink(x.wa)) + '">' + esc(APP.waFmt(x.wa)) + '</a>' : '-') + '</td><td><a class="btn sm" href="#/p/' + esc(x.id) + '">Profil</a></td></tr>'; }).join('') : '<tr><td colspan="5" class="center muted">Tidak ada hasil.</td></tr>';
      };
      APP.ins.jq = APP.debounce(paint, 60);
      const c0 = APP.cached('cat'); if (c0) { APP.cat = c0; paint(); }
      APP.swr('cat', 'katalog', {}, { ttl: 300000, onData: c => { APP.cat = c; paint(); } }).then(c => { if (!APP.cat) { APP.cat = c; } paint(); }).catch(e => { if (APP.alive(tok)) APP.$('#jb').innerHTML = '<tr><td colspan="5">' + errBox(e.message, true) + '</td></tr>'; });
    }
  });

  // ---------- LOGIN ----------
  APP.route('/login', {
    layout: 'bare', title: 'Masuk Portal Manajemen',
    guard() { if (APP.isAuth()) { APP.go('/admin'); return false; } },
    render(p, view) {
      if (APP.flash) { APP.toast(APP.flash, 'warn', 7000); APP.flash = ''; }
      view.innerHTML = '<div class="card logincard"><div class="center" style="margin-bottom:22px"><div class="brand" style="justify-content:center"><span class="lg" style="width:48px;height:48px;border-radius:12px;background:var(--primary);position:relative">' + ic('cross', 'lg') + '<i style="position:absolute;right:-3px;bottom:-3px;width:14px;height:14px;border-radius:50%;background:var(--gold);border:2px solid #fff"></i></span></div>' +
        '<span class="badge ok mt16">PROFIL PUSKESMAS</span><h1 style="font-size:24px;line-height:32px;margin-top:8px">Masuk Portal Manajemen</h1><p class="muted mt8">Dinas Kesehatan Kabupaten Pegunungan Bintang</p></div>' +
        '<form data-form="login" class="col gap16" novalidate><div class="field"><label for="lu">Username / Email</label><div class="with-ic">' + ic('user') + '<input class="input" id="lu" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="mis. admin.kalomdol" required></div></div>' +
        '<div class="field"><label for="lp">Kata Sandi</label><div class="with-ic">' + ic('lock') + '<input class="input" id="lp" name="password" type="password" autocomplete="current-password" placeholder="Masukkan kata sandi" style="padding-right:44px" required><button type="button" class="btn ghost icon sm eye" aria-label="Tampilkan atau sembunyikan kata sandi" data-act="eye">' + ic('eye', 'sm') + '</button></div><p class="err-msg" id="lerr" hidden></p></div>' +
        '<div class="row between"><a class="small b" style="color:var(--primary)" href="#" data-act="lupa">Lupa kata sandi?</a><a class="small muted" href="#/">← Ke Direktori</a></div>' +
        '<button class="btn primary block" id="lbtn" type="submit">Masuk ke Dashboard ' + ic('right', 'sm') + '</button></form>' +
        '<div class="kv mt24" style="background:var(--bg)"><div class="row top"><span style="color:var(--primary);margin-top:2px">' + ic('shield') + '</span><div><b class="small">Isolasi Akses Berbasis Peran (RBAC)</b><p class="small muted mt8">Sesi login otomatis memisahkan data antara <b style="color:var(--primary)">ADMIN_DINKES</b> (akses penuh 35 Puskesmas) dan <b style="color:var(--primary)">ADMIN_PUSKESMAS</b> (terbatas pada 1 Puskesmas terdaftar).</p></div></div></div></div>';
      setTimeout(() => { const u = APP.$('#lu'); if (u) u.focus(); }, 30);
      if (APP.gasUrl()) APP.apiGet('warm').catch(() => { }); // bangunkan backend selagi pengguna mengetik
    }
  });
  APP.acts.eye = el => { const i = APP.$('#lp'); const s = i.type === 'password'; i.type = s ? 'text' : 'password'; el.innerHTML = ic(s ? 'eyeoff' : 'eye', 'sm'); };
  APP.acts.lupa = () => APP.modal({ title: 'Lupa kata sandi', body: '<p>Reset kata sandi dilakukan oleh <b>Admin Dinas Kesehatan</b>. Hubungi Admin Dinkes (Oksibil) untuk mendapat sandi sementara, lalu ganti sandi di menu <b>Pengaturan</b> setelah masuk.</p><p class="small muted mt16">Admin Dinkes yang lupa sandi dapat mengatur ulang lewat editor Apps Script (fungsi <code>resetSandiAdminDinkes</code>).</p>', foot: '<button class="btn primary" data-act="mclose">Mengerti</button>' });
  APP.forms.login = async f => {
    const u = f.username.value.trim(), pw = f.password.value, er = APP.$('#lerr'), btn = APP.$('#lbtn');
    const show = m => { er.hidden = false; er.innerHTML = ic('alert', 'sm') + '<span>' + esc(m) + '</span>'; f.password.classList.add('err'); };
    er.hidden = true; f.password.classList.remove('err');
    if (!u || !pw) return show('Username dan kata sandi wajib diisi.');
    btn.disabled = true; btn.innerHTML = 'Memeriksa…';
    try {
      const r = await APP.apiPost('login', { username: u, password: pw }, { anon: true });
      if (!r.success) throw new Error(r.message);
      APP.setAuth(r); APP.go('/admin');
    } catch (e) { show(e.message === 'Failed to fetch' ? 'Tidak dapat terhubung ke server. Periksa jaringan Anda.' : e.message); btn.disabled = false; btn.innerHTML = 'Masuk ke Dashboard ' + ic('right', 'sm'); }
  };
})(window);
