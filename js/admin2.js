/* admin2.js — Sasaran Siklus Hidup (+Studio Ekspor), SDM & Jejaring, Berita, Ekspor Laporan. */
(function (w) {
  'use strict';
  const APP = w.APP, esc = APP.esc, ic = APP.ic, nf = APP.nf, d = document, D = () => APP.D();
  const YEAR = new Date().getFullYear(), head = (t, s, r) => APP.pghead(t, s, r);
  const today = () => new Date().toISOString().slice(0, 10);

  // =====================================================================
  //  SASARAN SIKLUS HIDUP
  // =====================================================================
  const sf = APP.sf = { ctx: '', kampung: null, tahun: 0, f: '' };
  const S = APP.SAS;
  const rowsOf = (dt, th) => dt.sasaran.filter(r => Number(r.tahun_data) === Number(th)).sort((a, b) => String(a.nama_kampung).localeCompare(String(b.nama_kampung)));
  function sasInit(dt) {
    if (sf.ctx !== dt.p.id_puskesmas) { sf.ctx = dt.p.id_puskesmas; sf.kampung = null; sf.tahun = 0; sf.f = ''; }
    if (!sf.tahun) sf.tahun = APP.latestYear(dt.sasaran) || YEAR;
    const rows = rowsOf(dt, sf.tahun);
    if (sf.kampung === null || (sf.kampung !== '__new' && !rows.some(r => r.nama_kampung === sf.kampung))) sf.kampung = rows[0] ? rows[0].nama_kampung : '__new';
    return rows;
  }
  const inp = (k, v) => '<div class="field"><label for="s_' + k + '">' + esc(S.LBL[k]) + '</label><input class="input num" id="s_' + k + '" name="' + k + '" inputmode="numeric" autocomplete="off" data-in="sinp" value="' + (v ? v : '') + '" placeholder="0" maxlength="9"></div>';
  function sasTable(rows) {
    const q = sf.f.toLowerCase(), list = rows.filter(r => !q || r.nama_kampung.toLowerCase().indexOf(q) > -1), t = APP.sumRows(list);
    return '<div class="tw"><table class="t"><thead><tr><th>Kampung</th><th class="n">Penduduk</th><th class="n">Klaster 2</th><th class="n">Klaster 3</th><th class="n">KK</th><th>Diperbarui</th></tr></thead><tbody>' +
      (list.length ? list.map(r => { const s = APP.sum(r); return '<tr class="' + (r.nama_kampung === sf.kampung ? 'sel' : '') + '" style="cursor:pointer" data-act="spick" data-k="' + esc(r.nama_kampung) + '"><td><b>' + esc(r.nama_kampung) + '</b></td><td class="n">' + nf(s.total) + '</td><td class="n">' + nf(s.k2) + '</td><td class="n" style="color:#7a5a00">' + nf(s.k3) + '</td><td class="n">' + nf(r.total_kk) + '</td><td class="small muted">' + esc(APP.date(r.updated_at)) + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="center muted">Tidak ada kampung.</td></tr>') +
      '</tbody>' + (list.length ? '<tfoot><tr><td>Jumlah (' + list.length + ')</td><td class="n">' + nf(t.total) + '</td><td class="n">' + nf(t.k2) + '</td><td class="n">' + nf(t.k3) + '</td><td class="n">' + nf(t.total_kk) + '</td><td></td></tr></tfoot>' : '') + '</table></div>';
  }
  function distCard(rows) {
    const cur = rows.filter(r => r.nama_kampung === sf.kampung)[0], src = cur ? [cur] : rows, t = APP.sumRows(src), tot = t.total || 1;
    return '<div class="card pad"><div class="card-h"><div><h3>Distribusi Sasaran per Klaster</h3><p class="small muted">' + (cur ? 'Kampung ' + esc(cur.nama_kampung) : 'Seluruh wilayah kerja') + ' • Tahun ' + sf.tahun + '</p></div></div>' +
      [['Klaster 2 (Ibu, Bayi, Balita, Anak & Remaja)', t.k2, ''], ['Klaster 3 (Usia Produktif & Lansia)', t.k3, 'gold']].map(x => '<div class="mb16"><div class="row between small"><b>' + x[0] + '</b><span class="tn">' + nf(x[1]) + ' Jiwa (' + APP.pct(x[1], tot) + '%)</span></div><div class="bar ' + x[2] + ' mt8"><i style="width:' + APP.pct(x[1], tot) + '%"></i></div></div>').join('') + '</div>';
  }
  function fitPreview() {
    const w1 = APP.$('#pvw'), a4 = APP.$('#pva4'); if (!w1 || !a4) return;
    const sc = Math.min(1, w1.clientWidth / a4.offsetWidth); a4.style.transform = 'scale(' + sc + ')'; w1.style.height = Math.ceil(a4.offsetHeight * sc) + 'px';
  }
  w.addEventListener('resize', APP.debounce(fitPreview, 150));
  APP.aroute('/admin/sasaran', 'Sasaran Siklus Hidup & Studio Ekspor', view => {
    const dt = D(), rows = sasInit(dt), cur = rows.filter(r => r.nama_kampung === sf.kampung)[0] || null, isNew = !cur;
    const years = Array.from(new Set(dt.sasaran.map(r => Number(r.tahun_data)).concat([YEAR, YEAR - 1, sf.tahun]))).sort((a, b) => b - a);
    const v = cur || {}, s = cur ? APP.sum(cur) : { k2: 0, k3: 0, total: 0 };
    view.innerHTML = '<div class="page">' + head('Sasaran Siklus Hidup &amp; Studio Ekspor', 'Input data sasaran per kampung, analisis distribusi klaster, dan ekspor laporan resmi Dinas Kesehatan.', '<span class="chip">' + ic('building', 'sm') + esc(dt.p.nama_puskesmas) + ' • ' + rows.length + ' Kampung</span>') +
      '<div class="layout2" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);align-items:start"><div class="col gap16">' +
      '<form class="card pad" data-form="sasaran" data-keep id="sasform"><div class="card-h"><div class="row"><span class="kpi"><span class="ib" style="width:36px;height:36px">' + ic('edit') + '</span></span><div><h3>Form Input Sasaran</h3><p class="small muted">Data terstruktur per kampung</p></div></div>' + APP.statusBadge(dt.p.status_verifikasi || 'Draft') + '</div>' +
      '<div class="grid2 mb16"><div class="field"><label for="s_kamp">Pilih Kampung</label><select class="input" id="s_kamp" data-ch="skamp">' + rows.map(r => '<option' + (r.nama_kampung === sf.kampung ? ' selected' : '') + ' value="' + esc(r.nama_kampung) + '">' + esc(r.nama_kampung) + '</option>').join('') + '<option value="__new"' + (isNew ? ' selected' : '') + '>➕ Kampung baru…</option></select></div><div class="field"><label for="s_th">Tahun Data</label><select class="input" id="s_th" data-ch="stahun">' + years.map(y => '<option' + (y === sf.tahun ? ' selected' : '') + '>' + y + '</option>').join('') + '</select></div></div>' +
      '<div class="field mb16"><label for="s_nama">Nama Kampung ' + (isNew ? '(baru)' : '(dapat diubah)') + '</label><input class="input" id="s_nama" name="nama" maxlength="100" value="' + esc(cur ? cur.nama_kampung : '') + '" placeholder="mis. Kalomdol" required></div>' +
      '<fieldset class="box"><legend>Demografi Dasar</legend><div class="grid2"><div class="field"><label for="s_tot">Total Penduduk (otomatis)</label><input class="input num" id="s_tot" readonly value="' + nf(s.total) + '"></div><div class="field"><label for="s_kk">Total KK</label><input class="input num" id="s_kk" name="total_kk" inputmode="numeric" data-in="sinp" value="' + (v.total_kk || '') + '" placeholder="0" maxlength="9"></div></div></fieldset>' +
      '<fieldset class="box"><legend>Klaster 2: Ibu &amp; Anak <span class="sub" id="sub2">Subtotal: ' + nf(s.k2) + '</span></legend><div class="grid2">' + S.K2.map(k => inp(k, v[k])).join('') + '</div></fieldset>' +
      '<fieldset class="box"><legend>Klaster 3: Dewasa &amp; Lansia <span class="sub g" id="sub3">Subtotal: ' + nf(s.k3) + '</span></legend><div class="grid2">' + S.K3.map(k => inp(k, v[k])).join('') + '</div></fieldset>' +
      '<div class="sbtns"><button class="btn primary grow" type="submit">' + ic('save', 'sm') + 'Simpan Data</button><button class="btn" type="button" data-act="sreset">' + ic('undo', 'sm') + 'Reset</button>' + (cur ? '<button class="btn danger" type="button" data-act="sdel">' + ic('trash', 'sm') + 'Hapus Data</button>' : '') + '</div></form></div>' +
      '<div class="col gap16"><div class="card pad"><div class="card-h"><h3 class="row">' + ic('chart') + 'Studio Ekspor &amp; Analitik</h3></div><div class="sbtns"><button class="btn" data-act="sexp" data-f="csv">' + ic('table', 'sm') + 'Unduh CSV</button><button class="btn" data-act="sexp" data-f="xlsx">' + ic('file', 'sm') + 'Unduh XLSX</button><button class="btn primary" data-act="sexp" data-f="pdf">' + ic('print', 'sm') + 'Cetak PDF A4</button></div></div>' +
      distCard(rows) +
      '<div class="card pad"><div class="card-h"><h3>Rekapitulasi Sasaran Kampung</h3><div class="with-ic" style="width:200px">' + ic('search', 'sm') + '<input class="input" style="height:34px" data-in="stf" placeholder="Filter kampung…" value="' + esc(sf.f) + '" aria-label="Filter kampung"></div></div><div id="sast">' + (rows.length ? sasTable(rows) : '<div class="empty"><div class="ico">' + ic('folder', 'lg') + '</div><b>Belum ada data sasaran untuk tahun ' + sf.tahun + '</b><p class="small mt8">Isi formulir di samping untuk menambahkan kampung pertama.</p></div>') + '</div></div></div></div>' +
      '<div class="card pad mt16"><div class="card-h"><div><h3>Pratinjau Dokumen A4</h3><p class="small muted">Tampilan yang sama dengan hasil cetak / simpan PDF.</p></div></div><div class="pvwrap"><div class="pvscale" id="pvw"><div class="a4 doc" id="pva4">' + APP.doc.sasaran(dt, sf.tahun, cur ? cur.nama_kampung : '') + '<div class="foot">Benediktus Mite Wae, SKM</div></div></div></div></div></div>';
    requestAnimationFrame(fitPreview);
  });
  APP.ins.stf = APP.debounce(el => { sf.f = el.value; const dt = D(); APP.$('#sast').innerHTML = sasTable(rowsOf(dt, sf.tahun)); }, 60);
  APP.ins.sinp = el => {
    el.value = el.value.replace(/\D/g, '');
    const f = APP.$('#sasform'); let a = 0, b = 0; S.K2.forEach(k => a += APP.num(f[k].value)); S.K3.forEach(k => b += APP.num(f[k].value));
    APP.$('#sub2').textContent = 'Subtotal: ' + nf(a); APP.$('#sub3').textContent = 'Subtotal: ' + nf(b); APP.$('#s_tot').value = nf(a + b);
  };
  APP.chs.skamp = el => { sf.kampung = el.value; APP.render(true); };
  APP.chs.stahun = el => { sf.tahun = +el.value; sf.kampung = null; APP.render(true); };
  APP.acts.spick = el => { sf.kampung = el.dataset.k; APP.render(true); const f = APP.$('#sasform'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  APP.acts.sreset = () => APP.render(true);
  APP.forms.sasaran = f => {
    const dt = D(), idp = dt.p.id_puskesmas, nama = f.nama.value.trim(), th = sf.tahun, sg = APP.slug(nama);
    if (!nama || !sg) return APP.toast('Nama kampung wajib diisi (huruf/angka).', 'error');
    const lama = sf.kampung !== '__new' ? dt.sasaran.filter(r => r.nama_kampung === sf.kampung && Number(r.tahun_data) === th)[0] : null;
    const id = idp + '|' + sg + '|' + th, bentrok = dt.sasaran.filter(r => r.id_sasaran === id && (!lama || r.id_sasaran !== lama.id_sasaran))[0];
    const go = () => {
      const val = { nama_kampung: nama, tahun_data: th, total_kk: APP.num(f.total_kk.value) }; S.ALL.forEach(k => val[k] = APP.num(f[k].value));
      const sm = APP.sum(val), row = Object.assign({ id_puskesmas: idp, id_sasaran: id, total_penduduk: sm.total, k2: sm.k2, k3: sm.k3, updated_at: new Date().toISOString(), updated_by: APP.st.user.username }, val);
      const snap = dt.sasaran.slice(), data = Object.assign({}, val);
      if (lama && lama.id_sasaran !== id) data.id_lama = lama.id_sasaran;
      APP.mutate({ apply: x => { x.sasaran = x.sasaran.filter(r => r.id_sasaran !== id && (!lama || r.id_sasaran !== lama.id_sasaran)); x.sasaran.push(row); sf.kampung = nama; }, undo: x => { x.sasaran = snap; }, action: 'sasaran.simpan', data, ok: 'Data sasaran ' + nama + ' (' + th + ') disimpan.' });
    };
    if (bentrok) APP.confirm({ title: 'Timpa data?', msg: 'Kampung <b>' + esc(nama) + '</b> tahun ' + th + ' sudah ada. Timpa dengan isian ini?', ok: 'Ya, timpa' }).then(y => { if (y) go(); }); else go();
  };
  APP.acts.sdel = async () => {
    const dt = D(), r = dt.sasaran.filter(x => x.nama_kampung === sf.kampung && Number(x.tahun_data) === sf.tahun)[0]; if (!r) return;
    if (!(await APP.confirm({ danger: true, title: 'Konfirmasi Hapus Data', msg: 'Apakah Anda yakin ingin menghapus data sasaran siklus hidup untuk Kampung <b>' + esc(r.nama_kampung) + '</b> (Tahun ' + sf.tahun + ')? Tindakan ini tidak dapat dibatalkan.', ok: 'Ya, Hapus Data' }))) return;
    const snap = dt.sasaran.slice();
    APP.mutate({ apply: x => { x.sasaran = x.sasaran.filter(q => q.id_sasaran !== r.id_sasaran); sf.kampung = null; }, undo: x => { x.sasaran = snap; sf.kampung = r.nama_kampung; }, action: 'sasaran.hapus', data: { id: r.id_sasaran }, ok: 'Data sasaran dihapus.' });
  };
  const stamp = () => new Date().toISOString().slice(0, 10);
  APP.acts.sexp = el => {
    const dt = D(), rows = rowsOf(dt, sf.tahun), nm = 'Sasaran-' + APP.slug(dt.p.nama_puskesmas) + '-' + sf.tahun + '-' + stamp();
    if (!rows.length) return APP.toast('Belum ada data sasaran untuk tahun ' + sf.tahun + '.', 'warn');
    const f = el.dataset.f;
    if (f === 'csv') APP.downloadCsv(nm, APP.sasTable(rows));
    else if (f === 'xlsx') APP.downloadXlsx(nm, [{ name: 'Sasaran ' + sf.tahun, rows: APP.sasTable(rows) }]);
    else APP.cetak(APP.doc.sasaran(dt, sf.tahun, ''), nm);
  };

  // =====================================================================
  //  SDM & JEJARING
  // =====================================================================
  const tabs = APP.tabs = { sdm: 'sdm', berita: 'pkm' };
  const STAT_PEG = ['ASN', 'PPPK', 'Kontrak', 'Nusantara Sehat', 'Honor', 'Lainnya'];
  APP.aroute('/admin/sdm', 'SDM & Jejaring', view => {
    const dt = D(), t = tabs.sdm;
    view.innerHTML = '<div class="page">' + head('SDM &amp; Jejaring Pustu / Posyandu', 'Daftar tenaga kesehatan dan unit jejaring pelayanan kesehatan tingkat kampung.', '<button class="btn primary" data-act="' + (t === 'sdm' ? 'sdmadd' : 'jejadd') + '">' + ic('plus', 'sm') + (t === 'sdm' ? 'Tambah SDM' : 'Tambah Unit') + '</button>') +
      '<div class="card"><div class="tabs" role="tablist" style="padding:0 12px"><button class="tab" role="tab" aria-selected="' + (t === 'sdm') + '" data-act="sdmtab" data-t="sdm">Tenaga Kesehatan (' + dt.sdm.length + ')</button><button class="tab" role="tab" aria-selected="' + (t === 'jej') + '" data-act="sdmtab" data-t="jej">Jejaring Pustu/Posyandu (' + dt.jejaring.length + ')</button></div><div class="pad" style="padding:16px">' +
      (t === 'sdm' ? (dt.sdm.length ? '<div class="tw"><table class="t"><thead><tr><th>Nama</th><th>Jabatan / Profesi</th><th>Status</th><th class="n">Urutan</th><th class="right">Aksi</th></tr></thead><tbody>' + dt.sdm.map(s => '<tr><td><div class="row"><span class="avatar" style="width:34px;height:34px;font-size:13px;margin:0">' + (APP.safeUrl(s.url_foto) ? '<img loading="lazy" alt="" src="' + esc(s.url_foto) + '">' : esc(APP.initials(s.nama_lengkap))) + '</span><b>' + esc(s.nama_lengkap) + '</b></div></td><td>' + esc(s.profesi_jabatan) + '</td><td>' + esc(s.status_kepegawaian) + '</td><td class="n">' + (s.urutan_tampil || 0) + '</td><td class="right"><button class="btn sm" data-act="sdmedit" data-id="' + esc(s.id_sdm) + '">' + ic('edit', 'sm') + 'Ubah</button> <button class="btn sm ghost" aria-label="Hapus" data-act="sdmdel" data-id="' + esc(s.id_sdm) + '">' + ic('trash', 'sm') + '</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty"><div class="ico">' + ic('badge', 'lg') + '</div><b>Belum ada data SDM</b></div>')
        : (dt.jejaring.length ? '<div class="tw"><table class="t"><thead><tr><th>Nama Unit</th><th>Jenis</th><th>Kampung/Desa</th><th>Penanggung Jawab</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>' + dt.jejaring.map(j => '<tr><td><b>' + esc(j.nama_unit) + '</b></td><td>' + esc(j.jenis) + '</td><td>' + esc(j.kampung_desa) + '</td><td>' + esc(j.penanggung_jawab) + '</td><td><span class="badge ' + (j.status_operasional === 'Aktif' ? 'ok' : j.status_operasional === 'Menunggu' ? 'warn' : 'draft') + '">' + esc(j.status_operasional) + '</span></td><td class="right"><button class="btn sm" data-act="jejedit" data-id="' + esc(j.id_unit) + '">' + ic('edit', 'sm') + 'Ubah</button> <button class="btn sm ghost" aria-label="Hapus" data-act="jejdel" data-id="' + esc(j.id_unit) + '">' + ic('trash', 'sm') + '</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty"><div class="ico">' + ic('net', 'lg') + '</div><b>Belum ada unit jejaring</b></div>')) + '</div></div></div>';
  });
  APP.acts.sdmtab = el => { tabs.sdm = el.dataset.t; APP.render(true); };
  const sortSdm = a => a.sort((x, y) => (Number(x.urutan_tampil) || 0) - (Number(y.urutan_tampil) || 0));
  function sdmModal(s) {
    const n = !s; s = s || { urutan_tampil: D().sdm.length + 1 };
    APP.modal({ title: n ? 'Tambah SDM' : 'Ubah SDM', body: '<form data-form="sdmf" data-id="' + esc(s.id_sdm || '') + '" class="col gap16"><div class="field"><label for="m1">Nama lengkap *</label><input class="input" id="m1" name="nama" value="' + esc(s.nama_lengkap || '') + '" maxlength="150" required></div><div class="grid2"><div class="field"><label for="m2">Jabatan / profesi</label><input class="input" id="m2" name="jab" value="' + esc(s.profesi_jabatan || '') + '" maxlength="100" placeholder="Bidan, Perawat, Dokter…"></div><div class="field"><label for="m3">Status kepegawaian</label><input class="input" id="m3" name="stat" list="sp" value="' + esc(s.status_kepegawaian || '') + '" maxlength="50"><datalist id="sp">' + STAT_PEG.map(x => '<option>' + x + '</option>').join('') + '</datalist></div></div><div class="grid2"><div class="field"><label for="m4">Urutan tampil</label><input class="input num" id="m4" name="urut" inputmode="numeric" value="' + (s.urutan_tampil || 0) + '"></div><div class="field"><label for="m5">Foto (https)</label><div class="row"><input class="input" id="url_sdm" name="foto" value="' + esc(s.url_foto || '') + '" maxlength="600" placeholder="https://…"><button class="btn" type="button" data-act="pickup" data-t="url_sdm" data-j="sdm">' + ic('upload', 'sm') + '</button></div></div></div><button class="btn primary block" type="submit">' + ic('save', 'sm') + 'Simpan</button></form>' });
  }
  APP.acts.sdmadd = () => sdmModal(null);
  APP.acts.sdmedit = el => sdmModal(D().sdm.filter(s => s.id_sdm === el.dataset.id)[0]);
  APP.forms.sdmf = f => {
    const id = f.dataset.id || APP.uid(), dt = D(), ex = dt.sdm.filter(s => s.id_sdm === id)[0], snap = dt.sdm.slice(), before = ex ? Object.assign({}, ex) : null;
    const v = { nama_lengkap: f.nama.value.trim(), profesi_jabatan: f.jab.value.trim(), status_kepegawaian: f.stat.value.trim(), url_foto: f.foto.value.trim(), urutan_tampil: APP.num(f.urut.value) };
    if (!v.nama_lengkap) return APP.toast('Nama wajib diisi.', 'error'); APP.closeModal();
    APP.mutate({ apply: x => { if (ex) Object.assign(ex, v); else x.sdm.push(Object.assign({ id_sdm: id, id_puskesmas: x.p.id_puskesmas }, v)); sortSdm(x.sdm); }, undo: x => { x.sdm = snap; if (before) Object.assign(ex, before); }, action: 'sdm.simpan', data: Object.assign({ id_sdm: id }, v), ok: 'SDM disimpan.' });
  };
  APP.acts.sdmdel = async el => {
    const dt = D(), s = dt.sdm.filter(x => x.id_sdm === el.dataset.id)[0]; if (!s) return;
    if (!(await APP.confirm({ danger: true, title: 'Hapus SDM', msg: 'Hapus <b>' + esc(s.nama_lengkap) + '</b> dari daftar SDM?', ok: 'Hapus' }))) return;
    const snap = dt.sdm.slice(); APP.mutate({ apply: x => { x.sdm = x.sdm.filter(q => q.id_sdm !== s.id_sdm); }, undo: x => { x.sdm = snap; }, action: 'sdm.hapus', data: { id: s.id_sdm }, ok: 'SDM dihapus.' });
  };
  function jejModal(j) {
    const n = !j; j = j || { jenis: 'Pustu', status_operasional: 'Aktif' }; const kampung = Array.from(new Set(D().sasaran.map(r => r.nama_kampung)));
    APP.modal({ title: n ? 'Tambah Unit Jejaring' : 'Ubah Unit Jejaring', body: '<form data-form="jejf" data-id="' + esc(j.id_unit || '') + '" class="col gap16"><div class="grid2"><div class="field"><label for="j1">Jenis</label><select class="input" id="j1" name="jenis">' + ['Pustu', 'Posyandu Prima', 'Posyandu'].map(x => '<option' + (j.jenis === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div><div class="field"><label for="j5">Status operasional</label><select class="input" id="j5" name="status">' + ['Aktif', 'Menunggu', 'Nonaktif'].map(x => '<option' + (j.status_operasional === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div></div><div class="field"><label for="j2">Nama unit *</label><input class="input" id="j2" name="nama" value="' + esc(j.nama_unit || '') + '" maxlength="150" required></div><div class="grid2"><div class="field"><label for="j3">Kampung / desa</label><input class="input" id="j3" name="kampung" list="jk" value="' + esc(j.kampung_desa || '') + '" maxlength="100"><datalist id="jk">' + kampung.map(x => '<option>' + esc(x) + '</option>').join('') + '</datalist></div><div class="field"><label for="j4">Penanggung jawab</label><input class="input" id="j4" name="pj" value="' + esc(j.penanggung_jawab || '') + '" maxlength="150"></div></div><button class="btn primary block" type="submit">' + ic('save', 'sm') + 'Simpan</button></form>' });
  }
  APP.acts.jejadd = () => jejModal(null);
  APP.acts.jejedit = el => jejModal(D().jejaring.filter(j => j.id_unit === el.dataset.id)[0]);
  APP.forms.jejf = f => {
    const id = f.dataset.id || APP.uid(), dt = D(), ex = dt.jejaring.filter(j => j.id_unit === id)[0], snap = dt.jejaring.slice(), before = ex ? Object.assign({}, ex) : null;
    const v = { jenis: f.jenis.value, nama_unit: f.nama.value.trim(), kampung_desa: f.kampung.value.trim(), penanggung_jawab: f.pj.value.trim(), status_operasional: f.status.value };
    if (!v.nama_unit) return APP.toast('Nama unit wajib diisi.', 'error'); APP.closeModal();
    APP.mutate({ apply: x => { if (ex) Object.assign(ex, v); else x.jejaring.push(Object.assign({ id_unit: id, id_puskesmas: x.p.id_puskesmas }, v)); }, undo: x => { x.jejaring = snap; if (before) Object.assign(ex, before); }, action: 'jejaring.simpan', data: Object.assign({ id_unit: id }, v), ok: 'Unit jejaring disimpan.' });
  };
  APP.acts.jejdel = async el => {
    const dt = D(), j = dt.jejaring.filter(x => x.id_unit === el.dataset.id)[0]; if (!j) return;
    if (!(await APP.confirm({ danger: true, title: 'Hapus unit', msg: 'Hapus <b>' + esc(j.nama_unit) + '</b> dari jejaring?', ok: 'Hapus' }))) return;
    const snap = dt.jejaring.slice(); APP.mutate({ apply: x => { x.jejaring = x.jejaring.filter(q => q.id_unit !== j.id_unit); }, undo: x => { x.jejaring = snap; }, action: 'jejaring.hapus', data: { id: j.id_unit }, ok: 'Unit dihapus.' });
  };

  // =====================================================================
  //  BERITA & PENGUMUMAN
  // =====================================================================
  const list = () => tabs.berita === 'dinas' && APP.isDinkes() ? APP.st.berita_dinas : D().berita;
  const byTgl = a => a.sort((x, y) => String(y.tanggal_publikasi).localeCompare(String(x.tanggal_publikasi)));
  APP.aroute('/admin/berita', 'Berita & Pengumuman', view => {
    const dk = APP.isDinkes(), t = dk ? tabs.berita : 'pkm', L = byTgl(list().slice());
    view.innerHTML = '<div class="page">' + head('Berita &amp; Pengumuman', t === 'dinas' ? 'Pengumuman tingkat kabupaten — tampil di halaman Direktori.' : 'Tampil di landing page Puskesmas bila berstatus Tayang.', '<button class="btn primary" data-act="bradd">' + ic('plus', 'sm') + 'Tulis baru</button>') +
      (dk ? '<div class="tabs mb16" role="tablist"><button class="tab" role="tab" aria-selected="' + (t === 'pkm') + '" data-act="brtab" data-t="pkm">Berita Puskesmas</button><button class="tab" role="tab" aria-selected="' + (t === 'dinas') + '" data-act="brtab" data-t="dinas">Pengumuman Dinas (Kabupaten)</button></div>' : '') +
      (L.length ? '<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + L.map(b => '<div class="card pad col" style="gap:10px">' + (APP.safeUrl(b.url_gambar) ? '<img loading="lazy" decoding="async" alt="" src="' + esc(b.url_gambar) + '" style="border-radius:8px;max-height:140px;width:100%;object-fit:cover">' : '') + '<div class="row between"><span class="badge ' + (b.kategori === 'Pengumuman' ? 'warn' : 'ok') + '">' + esc(b.kategori) + '</span><span class="badge ' + (b.status_tayang === 'Tayang' ? 'ok' : 'draft') + ' dot">' + esc(b.status_tayang) + '</span></div><b>' + esc(b.judul) + '</b><p class="small muted">' + esc(b.isi_ringkas) + '</p><div class="row between mt8" style="margin-top:auto"><span class="small muted">' + esc(APP.date(b.tanggal_publikasi)) + '</span><div class="row"><button class="btn sm" data-act="bredit" data-id="' + esc(b.id_post) + '">' + ic('edit', 'sm') + 'Ubah</button><button class="btn sm ghost" aria-label="Hapus" data-act="brdel" data-id="' + esc(b.id_post) + '">' + ic('trash', 'sm') + '</button></div></div></div>').join('') + '</div>' : '<div class="card pad empty"><div class="ico">' + ic('mega', 'lg') + '</div><b>Belum ada tulisan</b><p class="small mt8">Klik “Tulis baru” untuk membuat berita atau pengumuman.</p></div>') + '</div>';
  });
  APP.acts.brtab = el => { tabs.berita = el.dataset.t; APP.render(true); };
  function brModal(b) {
    const n = !b; b = b || { kategori: tabs.berita === 'dinas' ? 'Pengumuman' : 'Berita', status_tayang: 'Tayang', tanggal_publikasi: today() };
    APP.modal({ title: n ? 'Tulis baru' : 'Ubah tulisan', wide: true, body: '<form data-form="brf" data-id="' + esc(b.id_post || '') + '" class="col gap16"><div class="field"><label for="b1">Judul *</label><input class="input" id="b1" name="judul" value="' + esc(b.judul || '') + '" maxlength="200" required></div><div class="grid3"><div class="field"><label for="b2">Kategori</label><select class="input" id="b2" name="kat">' + ['Berita', 'Pengumuman', 'Jadwal Posyandu'].map(x => '<option' + (b.kategori === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div><div class="field"><label for="b3">Tanggal</label><input class="input" id="b3" type="date" name="tgl" value="' + esc(String(b.tanggal_publikasi || today()).slice(0, 10)) + '"></div><div class="field"><label for="b4">Status</label><select class="input" id="b4" name="stat">' + ['Tayang', 'Draft'].map(x => '<option' + (b.status_tayang === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div></div><div class="field"><label for="b5">Isi ringkas</label><textarea class="input" id="b5" name="isi" rows="4" maxlength="2000">' + esc(b.isi_ringkas || '') + '</textarea></div><div class="field"><label for="url_brt">Gambar (https, opsional)</label><div class="row"><input class="input" id="url_brt" name="img" value="' + esc(b.url_gambar || '') + '" maxlength="600" placeholder="https://…"><button class="btn" type="button" data-act="pickup" data-t="url_brt" data-j="berita">' + ic('upload', 'sm') + 'Unggah</button></div></div><button class="btn primary block" type="submit">' + ic('save', 'sm') + 'Simpan</button></form>' });
  }
  APP.acts.bradd = () => brModal(null);
  APP.acts.bredit = el => brModal(list().filter(b => b.id_post === el.dataset.id)[0]);
  APP.forms.brf = f => {
    const dinas = tabs.berita === 'dinas' && APP.isDinkes(), id = f.dataset.id || APP.uid(), L = list(), ex = L.filter(b => b.id_post === id)[0], snap = L.slice(), before = ex ? Object.assign({}, ex) : null, st = APP.st;
    const v = { judul: f.judul.value.trim(), kategori: f.kat.value, tanggal_publikasi: f.tgl.value || today(), status_tayang: f.stat.value, isi_ringkas: f.isi.value.trim(), url_gambar: f.img.value.trim() };
    if (!v.judul) return APP.toast('Judul wajib diisi.', 'error'); APP.closeModal();
    const idp = dinas ? 'DINKES' : st.ctx;
    APP.mutate({ apply: x => { if (ex) Object.assign(ex, v); else L.push(Object.assign({ id_post: id, id_puskesmas: idp }, v)); }, undo: x => { L.length = 0; snap.forEach(i => L.push(i)); if (before) Object.assign(ex, before); }, action: 'berita.simpan', data: Object.assign({ id_post: id, id_puskesmas: idp }, v), ok: 'Tulisan disimpan.' });
  };
  APP.acts.brdel = async el => {
    const dinas = tabs.berita === 'dinas' && APP.isDinkes(), L = list(), b = L.filter(x => x.id_post === el.dataset.id)[0]; if (!b) return;
    if (!(await APP.confirm({ danger: true, title: 'Hapus tulisan', msg: 'Hapus <b>' + esc(b.judul) + '</b>?', ok: 'Hapus' }))) return;
    const snap = L.slice();
    APP.mutate({ apply: x => { const i = L.indexOf(b); if (i > -1) L.splice(i, 1); }, undo: x => { L.length = 0; snap.forEach(i => L.push(i)); }, action: 'berita.hapus', data: { id: b.id_post, id_puskesmas: dinas ? 'DINKES' : APP.st.ctx }, ok: 'Tulisan dihapus.' });
  };

  // =====================================================================
  //  EKSPOR LAPORAN
  // =====================================================================
  const xf = { tahun: 0, tkab: '' };
  const btns = (k) => '<div class="sbtns"><button class="btn" data-act="exp" data-k="' + k + '" data-f="csv">' + ic('table', 'sm') + 'CSV</button><button class="btn" data-act="exp" data-k="' + k + '" data-f="xlsx">' + ic('file', 'sm') + 'XLSX</button><button class="btn primary" data-act="exp" data-k="' + k + '" data-f="pdf">' + ic('print', 'sm') + 'Cetak PDF A4</button></div>';
  APP.aroute('/admin/ekspor', 'Ekspor Laporan', view => {
    const dt = D(), dk = APP.isDinkes(), years = Array.from(new Set(dt.sasaran.map(r => Number(r.tahun_data)).concat([YEAR]))).sort((a, b) => b - a); if (!xf.tahun) xf.tahun = APP.latestYear(dt.sasaran) || YEAR;
    view.innerHTML = '<div class="page">' + head('Ekspor Laporan', 'Unduh CSV/XLSX atau cetak PDF A4 siap pakai (kop resmi, tanpa format ulang manual).') + '<div class="layout2">' +
      '<div class="card pad col gap16"><div><h3>Profil ' + esc(dt.p.nama_puskesmas) + '</h3><p class="small muted">Identitas, klaster ILP, SDM, jejaring, dan sasaran seluruh tahun.</p></div>' + btns('profil') + '</div>' +
      '<div class="card pad col gap16"><div><h3>Sasaran Siklus Hidup</h3><p class="small muted">Rekap per kampung untuk KAK, RAB, dan Dana Otsus.</p></div><div class="field" style="max-width:200px"><label for="xt">Tahun data</label><select class="input" id="xt" data-ch="xtahun">' + years.map(y => '<option' + (y === xf.tahun ? ' selected' : '') + '>' + y + '</option>').join('') + '</select></div>' + btns('sasaran') + '</div>' +
      (dk ? '<div class="card pad col gap16"><div><h3>Rekap Sasaran Kabupaten</h3><p class="small muted">Gabungan seluruh Puskesmas per kampung (mengambil data terbaru dari server).</p></div><div class="field" style="max-width:200px"><label for="xk">Tahun data</label><select class="input" id="xk" data-ch="xkab"><option value="">Terbaru</option>' + [YEAR, YEAR - 1, YEAR - 2, YEAR - 3].map(y => '<option' + (String(y) === xf.tkab ? ' selected' : '') + '>' + y + '</option>').join('') + '</select></div>' + btns('kab') + '</div>' +
        '<div class="card pad col gap16"><div><h3>Kelengkapan Profil Puskesmas</h3><p class="small muted">Status verifikasi dan kelengkapan seluruh Puskesmas.</p></div>' + btns('kel') + '</div>' : '') + '</div></div>';
  });
  APP.chs.xtahun = el => { xf.tahun = +el.value; };
  APP.chs.xkab = el => { xf.tkab = el.value; };
  const kvRows = p => [['Bidang', 'Isi'], ['Nama Puskesmas', p.nama_puskesmas], ['Kode Registrasi', p.kode_registrasi], ['Kategori', p.kategori], ['Distrik', p.alamat_distrik], ['Visi & Misi', p.visi_misi], ['Motto', p.motto], ['Tata Nilai', p.tata_nilai], ['Jam Layanan', p.jam_layanan.replace(/\|/g, ' | ')], ['Kontak WhatsApp', p.kontak_wa], ['Koordinat', p.koordinat_peta], ['Status Verifikasi', p.status_verifikasi], ['Pemutakhiran', p.tahun_update]];
  APP.acts.exp = async el => {
    const k = el.dataset.k, f = el.dataset.f, dt = D(), st = APP.st, nm0 = APP.slug(dt.p.nama_puskesmas) + '-' + stamp();
    try {
      if (k === 'profil') {
        const sheets = [{ name: 'Profil', rows: kvRows(dt.p) }, { name: 'Klaster ILP', rows: [['Klaster', 'Layanan', 'Penanggung Jawab', 'Jadwal']].concat(dt.klaster.map(x => [x.nama_klaster, x.deskripsi_layanan, x.penanggung_jawab, x.jadwal_layanan])) }, { name: 'SDM', rows: [['Nama', 'Jabatan', 'Status', 'Urutan']].concat(dt.sdm.map(s => [s.nama_lengkap, s.profesi_jabatan, s.status_kepegawaian, Number(s.urutan_tampil) || 0])) }, { name: 'Jejaring', rows: [['Nama Unit', 'Jenis', 'Kampung/Desa', 'Penanggung Jawab', 'Status']].concat(dt.jejaring.map(j => [j.nama_unit, j.jenis, j.kampung_desa, j.penanggung_jawab, j.status_operasional])) }, { name: 'Sasaran', rows: APP.sasTable(dt.sasaran.slice().sort((a, b) => b.tahun_data - a.tahun_data || a.nama_kampung.localeCompare(b.nama_kampung))) }];
        if (f === 'csv') APP.downloadCsv('Profil-' + nm0, sheets[0].rows); else if (f === 'xlsx') APP.downloadXlsx('Profil-' + nm0, sheets); else APP.cetak(APP.doc.profil(dt), 'Profil ' + dt.p.nama_puskesmas);
      } else if (k === 'sasaran') {
        const rows = rowsOf(dt, xf.tahun); if (!rows.length) return APP.toast('Belum ada data sasaran untuk tahun ' + xf.tahun + '.', 'warn');
        if (f === 'csv') APP.downloadCsv('Sasaran-' + nm0 + '-' + xf.tahun, APP.sasTable(rows)); else if (f === 'xlsx') APP.downloadXlsx('Sasaran-' + nm0 + '-' + xf.tahun, [{ name: 'Sasaran ' + xf.tahun, rows: APP.sasTable(rows) }]); else APP.cetak(APP.doc.sasaran(dt, xf.tahun, ''), 'Sasaran ' + dt.p.nama_puskesmas + ' ' + xf.tahun);
      } else if (k === 'kab') {
        el.disabled = true; const r = await APP.call('rekap.sasaran', { tahun: xf.tkab || '' }); el.disabled = false;
        if (!r.rows.length) return APP.toast('Belum ada data sasaran untuk tahun tersebut.', 'warn');
        const nm = 'Rekap-Sasaran-Kabupaten-' + r.tahun + '-' + stamp();
        if (f === 'csv') APP.downloadCsv(nm, APP.sasTable(r.rows, true)); else if (f === 'xlsx') APP.downloadXlsx(nm, [{ name: 'Rekap ' + r.tahun, rows: APP.sasTable(r.rows, true) }]); else APP.cetak(APP.doc.rekapKab(r), nm);
      } else if (k === 'kel') {
        const rows = [['Puskesmas', 'Distrik', 'Kategori', 'Kelengkapan (%)', 'SDM', 'Pustu/Posyandu', 'Kampung', 'Sasaran (jiwa)', 'Status']].concat(st.katalog.map(x => [x.nama, x.distrik, x.kategori, x.kel, x.sdm, x.jejaring, x.kampung, x.sasaran, x.status]));
        const nm = 'Kelengkapan-Profil-' + stamp(); if (f === 'csv') APP.downloadCsv(nm, rows); else if (f === 'xlsx') APP.downloadXlsx(nm, [{ name: 'Kelengkapan', rows }]); else APP.cetak(APP.doc.kelengkapan(st.katalog), nm);
      }
    } catch (e) { el.disabled = false; APP.toast(e.message, 'error'); }
  };
})(window);
