/* export.js — CSV, XLSX (tanpa pustaka, ZIP "store"), dan dokumen cetak A4 berkop resmi. */
(function (w) {
  'use strict';
  const APP = w.APP, esc = APP.esc, nf = APP.nf;

  // ---------- definisi kolom sasaran (urutan sesuai PRD) ----------
  const K2 = ['ibu_hamil', 'ibu_bersalin', 'ibu_nifas', 'bayi_baru_lahir_0_28h', 'bayi_0_11b', 'balita_12_59b', 'anak_prasekolah_5_6t', 'anak_sekolah_remaja_7_18t'];
  const K3 = ['usia_produktif_18_59t', 'lansia_60t_plus'];
  const LBL = {
    ibu_hamil: 'Ibu Hamil', ibu_bersalin: 'Ibu Bersalin', ibu_nifas: 'Ibu Nifas', bayi_baru_lahir_0_28h: 'Bayi Baru Lahir (0–28 hari)',
    bayi_0_11b: 'Bayi (0–11 bulan)', balita_12_59b: 'Balita (12–59 bulan)', anak_prasekolah_5_6t: 'Anak Prasekolah (5–6 tahun)',
    anak_sekolah_remaja_7_18t: 'Anak Sekolah & Remaja (7–18 tahun)', usia_produktif_18_59t: 'Usia Produktif (18–59 tahun)', lansia_60t_plus: 'Lansia (≥60 tahun)'
  };
  APP.SAS = { K2, K3, LBL, ALL: K2.concat(K3) };
  APP.sum = (r) => { let a = 0, b = 0; K2.forEach(k => a += Number(r[k]) || 0); K3.forEach(k => b += Number(r[k]) || 0); return { k2: a, k3: b, total: a + b }; };
  APP.sumRows = rows => { const t = { kampung: rows.length, total_kk: 0, k2: 0, k3: 0, total: 0 }; K2.concat(K3).forEach(k => t[k] = 0); rows.forEach(r => { const s = APP.sum(r); t.k2 += s.k2; t.k3 += s.k3; t.total += s.total; t.total_kk += Number(r.total_kk) || 0; K2.concat(K3).forEach(k => t[k] += Number(r[k]) || 0); }); return t; };

  const sasHead = ['Kampung', 'Tahun', 'Total KK'].concat(K2.map(k => LBL[k]), ['Subtotal Klaster 2 (Ibu & Anak)'], K3.map(k => LBL[k]), ['Subtotal Klaster 3 (Dewasa & Lansia)', 'Total Penduduk']);
  APP.sasRow = r => { const s = APP.sum(r); return [r.nama_kampung, Number(r.tahun_data), Number(r.total_kk) || 0].concat(K2.map(k => Number(r[k]) || 0), [s.k2], K3.map(k => Number(r[k]) || 0), [s.k3, s.total]); };
  APP.sasTable = (rows, withPkm) => {
    const head = (withPkm ? ['Puskesmas', 'Distrik'] : []).concat(sasHead);
    const body = rows.map(r => (withPkm ? [r.nama_puskesmas, r.distrik] : []).concat(APP.sasRow(r)));
    return [head].concat(body);
  };

  // ---------- CSV ----------
  APP.csv = rows => '\ufeff' + rows.map(r => r.map(c => { const s = String(c == null ? '' : c); return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
  APP.saveBlob = (blob, name) => {
    const a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name.replace(/[^A-Za-z0-9 ._-]/g, '_'); document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(u); a.remove(); }, 1500);
  };
  APP.downloadCsv = (name, rows) => { APP.saveBlob(new Blob([APP.csv(rows)], { type: 'text/csv;charset=utf-8' }), name + '.csv'); APP.toast('CSV diunduh: ' + name + '.csv'); };

  // ---------- XLSX minimal ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const enc = new TextEncoder();
  function zipStore(files) {
    const parts = [], cd = []; let off = 0;
    const dd = ((2026 - 1980) << 9) | (1 << 5) | 1;
    files.forEach(f => {
      const nm = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, dd, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), nm, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, 0, true); ch.setUint16(14, dd, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      cd.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + data.length;
    });
    const cdSize = cd.reduce((a, b) => a + b.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(cd, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const X = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const colN = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  APP.xlsxBlob = sheets => {
    const files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => '<sheet name="' + X(String(s.name).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF163A2B"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
    ];
    sheets.forEach((s, si) => {
      const widths = []; s.rows.forEach(r => r.forEach((c, i) => { widths[i] = Math.min(48, Math.max(widths[i] || 8, String(c == null ? '' : c).length + 2)); }));
      const rows = s.rows.map((r, ri) => '<row r="' + (ri + 1) + '">' + r.map((c, ci) => {
        const ref = colN(ci) + (ri + 1);
        if (typeof c === 'number' && isFinite(c)) return '<c r="' + ref + '" s="2"><v>' + c + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr"' + (ri === 0 ? ' s="1"' : '') + '><is><t xml:space="preserve">' + X(c) + '</t></is></c>';
      }).join('') + '</row>').join('');
      files.push({ name: 'xl/worksheets/sheet' + (si + 1) + '.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + widths.map((x, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + x + '" customWidth="1"/>').join('') + '</cols><sheetData>' + rows + '</sheetData></worksheet>' });
    });
    return zipStore(files);
  };
  APP.downloadXlsx = (name, sheets) => { APP.saveBlob(APP.xlsxBlob(sheets), name + '.xlsx'); APP.toast('XLSX diunduh: ' + name + '.xlsx'); };

  // ---------- dokumen cetak ----------
  const KOP = (nama, logo) => '<div class="kop">' + (logo ? '<img src="' + esc(logo) + '" alt="" crossorigin="anonymous">' : '') + '<div class="tx"><div class="l1">PEMERINTAH KABUPATEN PEGUNUNGAN BINTANG</div><div class="l2">DINAS KESEHATAN</div>' + (nama ? '<div class="l2">' + esc(String(nama).toUpperCase()) + '</div>' : '') + '<div class="l3">Oksibil, Kabupaten Pegunungan Bintang, Provinsi Papua Pegunungan</div></div></div>';
  const tgl = () => new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const TH = (arr) => '<tr>' + arr.map(x => '<th>' + x + '</th>').join('') + '</tr>';

  APP.doc = {};
  APP.doc.sasaran = (data, tahun, kampung) => {
    const p = data.p; let rows = data.sasaran.filter(r => Number(r.tahun_data) === Number(tahun));
    let h = KOP(p.nama_puskesmas, APP.safeUrl(p.url_logo)) + '<h2>LAPORAN SASARAN SIKLUS HIDUP PROGRAM ILP</h2><div class="sub2">Tahun Data ' + esc(tahun) + '</div>';
    if (kampung) {
      const r = rows.filter(x => x.nama_kampung === kampung)[0];
      if (!r) return h + '<p>Belum ada data untuk kampung ini.</p>';
      const s = APP.sum(r);
      h += '<div class="meta"><span><b>Wilayah:</b> Kampung ' + esc(r.nama_kampung) + ' • Tahun ' + esc(tahun) + '</span><span><b>Total Penduduk:</b> ' + nf(s.total) + ' jiwa</span></div>';
      h += '<table><thead>' + TH(['Kelompok Sasaran', 'Jumlah Sasaran']) + '</thead><tbody>' +
        '<tr><td>Total Kepala Keluarga (KK)</td><td class="n">' + nf(r.total_kk) + '</td></tr>' +
        K2.map(k => '<tr><td>&nbsp;&nbsp;' + esc(LBL[k]) + '</td><td class="n">' + nf(r[k]) + '</td></tr>').join('') +
        '<tr><td><b>Subtotal Klaster 2 (Ibu, Bayi, Balita, Anak &amp; Remaja)</b></td><td class="n"><b>' + nf(s.k2) + '</b></td></tr>' +
        K3.map(k => '<tr><td>&nbsp;&nbsp;' + esc(LBL[k]) + '</td><td class="n">' + nf(r[k]) + '</td></tr>').join('') +
        '<tr><td><b>Subtotal Klaster 3 (Usia Produktif &amp; Lansia)</b></td><td class="n"><b>' + nf(s.k3) + '</b></td></tr></tbody><tfoot><tr><td>TOTAL PENDUDUK</td><td class="n">' + nf(s.total) + '</td></tr></tfoot></table>';
    } else {
      const t = APP.sumRows(rows);
      h += '<div class="meta"><span><b>Wilayah kerja:</b> ' + esc(p.nama_puskesmas) + (p.alamat_distrik ? ', Distrik ' + esc(p.alamat_distrik) : '') + '</span><span><b>Jumlah kampung:</b> ' + rows.length + '</span></div>';
      h += '<table><thead>' + TH(['No', 'Kampung', 'KK', 'Klaster 2<br>(Ibu &amp; Anak)', 'Klaster 3<br>(Dewasa &amp; Lansia)', 'Total Penduduk']) + '</thead><tbody>' +
        (rows.length ? rows.map((r, i) => { const s = APP.sum(r); return '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(r.nama_kampung) + '</td><td class="n">' + nf(r.total_kk) + '</td><td class="n">' + nf(s.k2) + '</td><td class="n">' + nf(s.k3) + '</td><td class="n">' + nf(s.total) + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="center">Belum ada data.</td></tr>') +
        '</tbody><tfoot><tr><td colspan="2">JUMLAH</td><td class="n">' + nf(t.total_kk) + '</td><td class="n">' + nf(t.k2) + '</td><td class="n">' + nf(t.k3) + '</td><td class="n">' + nf(t.total) + '</td></tr></tfoot></table>';
      h += '<div class="sec">Rincian Kelompok Sasaran (seluruh wilayah kerja)</div><table><thead>' + TH(['Kelompok Sasaran', 'Jumlah']) + '</thead><tbody>' + K2.concat(K3).map(k => '<tr><td>' + esc(LBL[k]) + '</td><td class="n">' + nf(t[k]) + '</td></tr>').join('') + '</tbody></table>';
    }
    return h + '<div class="meta" style="margin-top:14px"><span></span><span>Dicetak: ' + tgl() + '</span></div>';
  };

  APP.doc.profil = data => {
    const p = data.p, vm = APP.parseVisiMisi(p.visi_misi), jam = APP.parseJam(p.jam_layanan), kr = APP.koor(p.koordinat_peta);
    const rows = data.sasaran ? (data.sasaran.rows || data.sasaran.filter(r => Number(r.tahun_data) === Math.max.apply(null, data.sasaran.map(x => Number(x.tahun_data))))) : [];
    let h = KOP(p.nama_puskesmas, APP.safeUrl(p.url_logo)) + '<h2>PROFIL PUSKESMAS</h2><div class="sub2">Pelayanan Kesehatan Primer Terintegrasi (ILP) — Permenkes No. 19 Tahun 2024</div>';
    h += '<table><tbody>' + [
      ['Nama Puskesmas', p.nama_puskesmas], ['Kode Registrasi', p.kode_registrasi], ['Kategori', p.kategori], ['Distrik', p.alamat_distrik],
      ['Kontak WhatsApp', APP.waFmt(p.kontak_wa)], ['Koordinat', kr ? kr.lat + ', ' + kr.lng : ''], ['Status Data', p.status_verifikasi], ['Pemutakhiran', p.tahun_update]
    ].map(x => '<tr><td style="width:32%"><b>' + x[0] + '</b></td><td>' + esc(x[1] || '-') + '</td></tr>').join('') + '</tbody></table>';
    h += '<div class="sec">Visi</div><p>' + esc(vm.visi || '-') + '</p>';
    if (vm.misi.length) h += '<div class="sec">Misi</div><ul>' + vm.misi.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>';
    if (p.motto || p.tata_nilai) h += '<div class="sec">Motto &amp; Tata Nilai</div><p>' + esc(p.motto || '-') + ' — ' + esc(p.tata_nilai || '-') + '</p>';
    if (jam.length) h += '<div class="sec">Jam Layanan</div><table><thead>' + TH(['Layanan', 'Hari', 'Jam']) + '</thead><tbody>' + jam.map(j => '<tr><td>' + esc(j.label) + '</td><td>' + esc(j.hari) + '</td><td>' + esc(j.jam) + '</td></tr>').join('') + '</tbody></table>';
    h += '<div class="sec">Layanan 5 Klaster ILP</div><table><thead>' + TH(['Klaster', 'Layanan', 'Penanggung Jawab', 'Jadwal']) + '</thead><tbody>' + data.klaster.map(k => '<tr><td>' + esc(k.nama_klaster) + '</td><td>' + esc(k.deskripsi_layanan || '-') + '</td><td>' + esc(k.penanggung_jawab || '-') + '</td><td>' + esc(k.jadwal_layanan || '-') + '</td></tr>').join('') + '</tbody></table>';
    if (rows.length) { const t = APP.sumRows(rows); h += '<div class="sec">Sasaran Siklus Hidup per Kampung (Tahun ' + esc(rows[0].tahun_data) + ')</div><table><thead>' + TH(['Kampung', 'Klaster 2', 'Klaster 3', 'Total']) + '</thead><tbody>' + rows.map(r => { const s = APP.sum(r); return '<tr><td>' + esc(r.nama_kampung) + '</td><td class="n">' + nf(s.k2) + '</td><td class="n">' + nf(s.k3) + '</td><td class="n">' + nf(s.total) + '</td></tr>'; }).join('') + '</tbody><tfoot><tr><td>JUMLAH</td><td class="n">' + nf(t.k2) + '</td><td class="n">' + nf(t.k3) + '</td><td class="n">' + nf(t.total) + '</td></tr></tfoot></table>'; }
    if (data.sdm.length) h += '<div class="sec">Sumber Daya Manusia Kesehatan</div><table><thead>' + TH(['No', 'Nama', 'Jabatan / Profesi', 'Status']) + '</thead><tbody>' + data.sdm.map((s, i) => '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(s.nama_lengkap) + '</td><td>' + esc(s.profesi_jabatan) + '</td><td>' + esc(s.status_kepegawaian) + '</td></tr>').join('') + '</tbody></table>';
    if (data.jejaring.length) h += '<div class="sec">Jejaring Pustu &amp; Posyandu</div><table><thead>' + TH(['Nama Unit', 'Jenis', 'Kampung/Desa', 'Status']) + '</thead><tbody>' + data.jejaring.map(j => '<tr><td>' + esc(j.nama_unit) + '</td><td>' + esc(j.jenis) + '</td><td>' + esc(j.kampung_desa) + '</td><td>' + esc(j.status_operasional) + '</td></tr>').join('') + '</tbody></table>';
    return h + '<div class="meta" style="margin-top:14px"><span></span><span>Dicetak: ' + tgl() + '</span></div>';
  };

  APP.doc.rekapKab = res => {
    const by = {}; res.rows.forEach(r => { (by[r.id_puskesmas] = by[r.id_puskesmas] || { n: r.nama_puskesmas, d: r.distrik, rows: [] }).rows.push(r); });
    const ids = Object.keys(by).sort((a, b) => by[a].n.localeCompare(by[b].n)); const g = APP.sumRows(res.rows);
    return KOP('', '') + '<h2>REKAPITULASI SASARAN SIKLUS HIDUP KABUPATEN</h2><div class="sub2">Tahun Data ' + esc(res.tahun) + ' — ' + ids.length + ' Puskesmas</div><table><thead>' + TH(['No', 'Puskesmas', 'Distrik', 'Kampung', 'KK', 'Klaster 2', 'Klaster 3', 'Total Penduduk']) + '</thead><tbody>' +
      ids.map((id, i) => { const t = APP.sumRows(by[id].rows); return '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(by[id].n) + '</td><td>' + esc(by[id].d) + '</td><td class="n">' + t.kampung + '</td><td class="n">' + nf(t.total_kk) + '</td><td class="n">' + nf(t.k2) + '</td><td class="n">' + nf(t.k3) + '</td><td class="n">' + nf(t.total) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="3">JUMLAH KABUPATEN</td><td class="n">' + g.kampung + '</td><td class="n">' + nf(g.total_kk) + '</td><td class="n">' + nf(g.k2) + '</td><td class="n">' + nf(g.k3) + '</td><td class="n">' + nf(g.total) + '</td></tr></tfoot></table><div class="meta"><span></span><span>Dicetak: ' + tgl() + '</span></div>';
  };

  APP.doc.kelengkapan = kat => KOP('', '') + '<h2>REKAPITULASI KELENGKAPAN PROFIL PUSKESMAS</h2><div class="sub2">Status per ' + tgl() + '</div><table><thead>' + TH(['No', 'Puskesmas', 'Distrik', 'Kelengkapan', 'SDM', 'Pustu/Posyandu', 'Kampung', 'Status']) + '</thead><tbody>' + kat.map((k, i) => '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(k.nama) + '</td><td>' + esc(k.distrik) + '</td><td class="n">' + k.kel + '%</td><td class="n">' + k.sdm + '</td><td class="n">' + k.jejaring + '</td><td class="n">' + k.kampung + '</td><td>' + esc(k.status) + '</td></tr>').join('') + '</tbody></table>';

  APP.cetak = async (html, title) => {
    const r = document.getElementById('print-root');
    r.innerHTML = '<div class="doc">' + html + '<div class="foot">Benediktus Mite Wae, SKM</div></div>';
    const prev = document.title; document.title = (title || 'Dokumen').replace(/[^A-Za-z0-9 ._-]/g, '_');
    const imgs = Array.from(r.querySelectorAll('img'));
    await Promise.race([Promise.all(imgs.map(i => i.complete ? 1 : new Promise(res => { i.onload = i.onerror = res; }))), new Promise(res => setTimeout(res, 2500))]);
    const clear = () => { r.innerHTML = ''; document.title = prev; w.removeEventListener('afterprint', clear); };
    w.addEventListener('afterprint', clear);
    w.print();
  };
})(window);
