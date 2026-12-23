/* belajar.js — dasbor, pemutar episode, dokumen, tes, progres, catatan. */
'use strict';
var St = { filter: '', anak: '', tab: {} };
function pAnak() { return St.anak ? { muridId: St.anak } : {}; }
function pilihAnak() {
  var a = Sesi.boot.anak || []; if (a.length < 2) return '';
  return '<div class="pil">' + a.map(function (x) { return '<button class="chip ' + ((St.anak || a[0].id) === x.id ? 'on' : '') + '" data-aksi="anak" data-id="' + h(x.id) + '">' + h(x.nama) + '</button>'; }).join('') + '</div>';
}
Aksi.anak = function (t) { St.anak = t.dataset.id; Router.tampil(); };
function judul(t, kanan, remah) { return '<div class="judul"><div>' + (remah ? '<div class="remah">' + remah + '</div>' : '') + '<h1>' + h(t) + '</h1></div>' + (kanan || '') + '</div>'; }
function chips(daftar, aktif, aksi) { return '<div class="pil gulir">' + daftar.map(function (x) { return '<button type="button" class="chip ' + (x[0] === aktif ? 'on' : '') + '" data-aksi="' + aksi + '" data-v="' + h(x[0]) + '">' + h(x[1]) + '</button>'; }).join('') + '</div>'; }
function disimpan() { try { return JSON.parse(localStorage.getItem('tt_simpan') || '{}'); } catch (e) { return {}; } }

function kartu(p, kelola) {
  var pct = p.total ? Math.round(p.selesai / p.total * 100) : 0, s = disimpan()[p.id];
  return '<article class="paket ' + h(p.warna) + '" data-mapel="' + h(p.mapel) + '"><div class="atas"><span class="tag">' + h(p.mapel) + '</span><button class="simpan ' + (s ? 'on' : '') + '" data-aksi="simpan" data-id="' + h(p.id) + '" aria-label="Simpan paket">' + ik('simpan') + '</button></div>' +
    '<h2>' + h(p.nama) + '</h2><div><div class="prog"><span>' + (kelola ? 'Materi' : 'Progres') + '</span><span>' + (kelola ? p.total + ' episode' : p.selesai + '/' + p.total + ' episode') + '</span></div><div class="bar"><i style="width:' + (kelola ? (p.total ? 100 : 0) : pct) + '%"></i></div></div>' +
    '<div class="kaki">' + tumpuk(p.peserta, p.lebih, p.warna === 'kuning' ? 'g' : 'k') + (peran() === 'ortu' ? '<a class="tbl-btn utm" href="#/hasil">Lihat progres</a>' : '<a class="tbl-btn utm" href="#/episode?' + (p.lanjut ? 'id=' + p.lanjut : 'paket=' + p.id) + '">' + (kelola ? 'Buka materi' : 'Lanjutkan') + '</a>') + '</div></article>';
}
Aksi.simpan = function (t) { var s = disimpan(), id = t.dataset.id; if (s[id]) delete s[id]; else s[id] = 1; localStorage.setItem('tt_simpan', JSON.stringify(s)); t.classList.toggle('on'); };
function filterPaket(paket) {
  var m = []; paket.forEach(function (p) { if (m.indexOf(p.mapel) < 0) m.push(p.mapel); });
  if (m.indexOf(St.filter) < 0) St.filter = '';
  return chips([['', 'Semua paket']].concat(m.map(function (x) { return [x, x]; })), St.filter, 'filter');
}
/* filter tanpa memuat ulang */
Aksi.filter = function (t) { St.filter = t.dataset.v; $$('[data-aksi=filter]').forEach(function (b) { b.classList.toggle('on', b === t); }); $$('.paket').forEach(function (k) { k.hidden = !!St.filter && k.dataset.mapel !== St.filter; }); };
function terapFilter() { var b = $('[data-aksi=filter].on'); if (b && St.filter) Aksi.filter(b); }

function tabelPelajaran(d) {
  var belajar = d.pelajaran.length && peran() !== 'ortu';
  var sesi = d.sesi.map(function (s) { return '<tr><td><b>Sesi privat: ' + h(s.topik) + '</b><small>' + tgl(s.waktu) + (d.mode === 'kelola' ? ' · ' + h(s.murid) : '') + '</small></td><td><span class="orang">' + av(s.guru) + h(s.guru) + '</span></td><td class="kanan">' + mnt(s.durasi) + '</td></tr>'; });
  var ep = (d.mode === 'belajar' ? d.pelajaran : []).map(function (p) {
    var j = ('0' + p.no).slice(-2) + '. ' + h(p.judul);
    return '<tr><td><b>' + (belajar ? '<a href="#/episode?id=' + h(p.id) + '">' + j + '</a>' : j) + '</b><small>' + h(p.sub) + '</small></td><td><span class="orang">' + av(p.guru) + h(p.guru) + '</span></td><td class="kanan">' + mnt(p.durasi) + '</td></tr>';
  });
  var baris = sesi.slice(0, ep.length ? 2 : 5).concat(ep).slice(0, 5);
  return '<section class="panel"><div class="ph"><h2>' + (d.mode === 'kelola' ? 'Sesi Berikutnya' : 'Pelajaran Berikutnya') + '</h2><a class="taut" href="#/' + (d.mode === 'kelola' ? 'catatan' : peran() === 'ortu' ? 'hasil' : 'paket') + '">Lihat semua</a></div>' +
    (baris.length ? '<table><thead><tr><th>Pelajaran</th><th>Guru</th><th class="kanan">Durasi</th></tr></thead><tbody>' + baris.join('') + '</tbody></table>' : '<p class="kosong">Belum ada jadwal atau episode berikutnya.</p>') + '</section>';
}
function kartuGelap(d) {
  if (d.mode === 'kelola') {
    var r = d.ringkas;
    if (peran() === 'guru') return '<aside class="panel gelap"><span class="mut kecil">Ringkasan mengajar</span><div><span class="tag k">' + r.murid + ' murid diampu</span></div><div class="besar">' + (r.esai ? r.esai + ' jawaban esai menunggu dinilai' : 'Semua jawaban sudah dinilai') + '</div><a class="tbl-btn utm lebar" href="#/tes' + (r.esai ? '?tab=nilai' : '') + '">Lihat detail</a></aside>';
    return '<aside class="panel gelap"><span class="mut kecil">Pemasukan bulan ini</span><div><span class="tag k">' + r.murid + ' murid aktif</span></div><div class="besar">' + rp(r.masuk) + '</div><p class="mut kecil">' + r.verifikasi + ' bukti menunggu verifikasi · ' + r.terlambat + ' tagihan terlambat</p><a class="tbl-btn utm lebar" href="#/tagihan' + (r.verifikasi ? '?tab=verifikasi' : '') + '">Lihat detail</a></aside>';
  }
  if (d.promo && peran() === 'murid') return '<aside class="panel gelap"><span class="mut kecil">Tes baru sesuai targetmu</span><div><span class="tag k">' + h(d.promo.label) + '</span></div><div class="besar">' + h(d.promo.judul) + '</div><span class="mut kecil">Mereka sudah belajar</span>' + tumpuk(d.promo.peserta, d.promo.lebih, 'k') + '<a class="tbl-btn utm lebar" href="#/tes">Lihat detail</a></aside>';
  var t = (d.tagihan || [])[0];
  return '<aside class="panel gelap"><span class="mut kecil">' + (t ? 'Tagihan akan jatuh tempo' : 'Kabar terbaru') + '</span><div><span class="tag k">' + (t ? tgl(t.tempo) : 'Aman') + '</span></div><div class="besar">' + (t ? h(t.nama) + '<br>' + rp(t.total) : 'Tidak ada tagihan yang tertunda') + '</div><a class="tbl-btn utm lebar" href="#/' + (t ? 'tagihan' : 'hasil') + '">Lihat detail</a></aside>';
}
Halaman.dasbor = {
  muat: function () { return [['dash.data', pAnak()]]; },
  gambar: function (d) {
    d = d[0];
    var t = { belajar: peran() === 'ortu' ? 'Belajar ' + (d.murid ? d.murid.nama.split(' ')[0] : 'Anak') : 'Paket Belajar Saya', kelola: peran() === 'guru' ? 'Materi Ajar Saya' : 'Paket Bimbel' }[d.mode];
    var ingat = '';
    if (peran() === 'murid' && ((d.pr || []).length || (d.tagihan || []).length && d.promo))
      ingat = '<div class="pil" style="margin-bottom:14px">' + (d.pr || []).map(function (p) { return '<span class="tag m">PR belum dikumpulkan · ' + h(p.mapel) + '</span>'; }).join('') + (d.promo ? (d.tagihan || []).map(function (x) { return '<a class="tag k" href="#/tagihan">' + h(x.nama) + ' · ' + rp(x.total) + ' · ' + tgl(x.tempo) + '</a>'; }).join('') : '') + '</div>';
    return judul(t, pilihAnak() + filterPaket(d.paket)) + ingat +
      (d.paket.length ? '<div class="kisi k3 geser">' + d.paket.map(function (p) { return kartu(p, d.mode === 'kelola'); }).join('') + '</div>' : '<div class="panel kosong">Belum ada paket.</div><br>') +
      '<div class="kisi k8-4">' + tabelPelajaran(d) + kartuGelap(d) + '</div>';
  },
  pasang: terapFilter
};

/* ---------- pemutar episode */
var Putar = { t: null, detik: 0, id: '', video: null };
function berhenti(simpan) {
  if (Putar.t) { clearInterval(Putar.t); Putar.t = null; }
  if (simpan && Putar.id && peran() === 'murid') API.panggil('video.posisi', { id: Putar.id, detik: Putar.detik }, { diam: true }).catch(function () { });
}
window.addEventListener('hashchange', function () { if (Putar.id) { berhenti(true); Putar.id = ''; } });
Halaman.episode = {
  menu: 'paket', tetap: true,
  muat: function (q) { return [['episode.get', q.id ? { id: q.id } : { paketId: q.paket }]]; },
  gambar: function (d, q) {
    d = d[0]; var e = d.ep, tab = St.tab.ep || 'catatan';
    var layar = e.video ? '<video src="' + h(e.video) + '" controls playsinline preload="metadata" controlslist="nodownload"></video>'
      : e.embed ? '<iframe src="' + h(e.embed) + '" allow="autoplay; fullscreen" allowfullscreen title="Video"></iframe>'
        : '<div style="text-align:center;padding:16px"><p class="kecil" style="opacity:.7">Video belum ditautkan</p></div><span class="label tag k">Episode ' + e.no + ' · ' + mnt(e.durasi) + '</span>';
    return judul(d.paket.nama, '', h(d.paket.mapel) + ' › ' + h(d.paket.jenjang) + ' › ' + h(d.modul.judul)) +
      '<div class="kisi k8-4"><div><div class="layar">' + layar + '</div>' +
      '<div class="kendali"><b style="flex:1;min-width:180px">' + ('0' + e.no).slice(-2) + '. ' + h(e.judul) + '</b>' +
      (peran() === 'murid' ? (e.video ? '' : '<button class="tbl-btn" data-aksi="timer">▶ Lanjutkan dari <span id="posisi">' + jam(e.detik) + '</span></button>') +
        '<button class="tbl-btn ' + (e.selesai ? 'ok' : '') + '" data-aksi="selesai" data-id="' + h(e.id) + '" data-on="' + (e.selesai ? 1 : '') + '">' + ik('cek') + '<span>' + (e.selesai ? 'Selesai' : 'Tandai selesai') + '</span></button>' : '') + '</div>' +
      (!e.video && peran() === 'murid' ? '<p class="mut kecil" style="margin:-4px 0 10px">Pemutar Drive tidak melaporkan posisi video. Tekan tombol di atas saat mulai menonton, lalu geser video ke menit tersebut.</p>' : '') +
      chips([['catatan', 'Catatan'], ['dokumen', 'Dokumen'], ['rangkuman', 'Ringkasan']], tab, 'tabEp') +
      '<div class="panel" style="margin-top:10px"><div data-tab="catatan" ' + (tab === 'catatan' ? '' : 'hidden') + '><div style="display:flex;gap:8px"><input class="in" id="teksCatat" maxlength="500" placeholder="Tulis catatan pada menit ini…"><button class="tbl-btn utm" data-aksi="catatVideo" data-id="' + h(e.id) + '">Tambah</button></div>' +
      '<table><tbody id="catatanList">' + d.catatan.map(barisCatat).join('') + '</tbody></table></div>' +
      '<div data-tab="dokumen" ' + (tab === 'dokumen' ? '' : 'hidden') + '>' + (d.dokumen.length ? d.dokumen.map(function (x) { return '<p style="padding:6px 0"><a class="taut" href="#/dokumen?id=' + h(x.id) + '">' + h(x.judul) + ' · v' + x.versi + '</a></p>'; }).join('') : '<p class="mut">Belum ada dokumen.</p>') + '</div>' +
      '<div data-tab="rangkuman" ' + (tab === 'rangkuman' ? '' : 'hidden') + ' style="white-space:pre-line">' + h(e.rangkuman || 'Belum ada ringkasan.') + '</div></div></div>' +
      '<aside class="panel" style="align-self:start"><div class="ph"><h3>' + h(d.modul.judul) + '</h3><span class="tag" id="nSelesai">' + d.modul.selesai + '/' + d.modul.total + ' selesai</span></div><div class="daftar-ep">' +
      d.daftar.map(function (x, i) { return '<a ' + (x.terkunci ? 'class="kunci" data-aksi="terkunci"' : 'href="#/episode?id=' + h(x.id) + '"' + (x.id === e.id ? ' class="aktif"' : '')) + '><span>' + ('0' + (i + 1)).slice(-2) + '</span><span>' + h(x.judul) + '<small>' + mnt(x.durasi) + (x.terkunci ? ' · terkunci' : '') + '</small></span>' + ik(x.selesai ? 'cek' : x.id === e.id ? 'putar' : 'lingkar') + '</a>'; }).join('') +
      '</div>' + (d.modulLain.length > 1 ? '<div class="pil" style="margin-top:12px">' + d.modulLain.map(function (m) { return m.pertama ? '<a class="chip ' + (m.aktif ? 'on' : '') + '" href="#/episode?id=' + h(m.pertama) + '">' + h(m.judul) + '</a>' : ''; }).join('') + '</div>' : '') + '</aside></div>';
  },
  pasang: function (el, d) {
    var e = d[0].ep; berhenti(false); Putar.id = e.id; Putar.detik = e.detik; Putar.video = $('video', el);
    var v = Putar.video;
    if (v) {
      v.onloadedmetadata = function () { if (e.detik < v.duration - 5) v.currentTime = e.detik; };
      var terakhir = 0;
      v.ontimeupdate = function () { Putar.detik = v.currentTime; if (Math.abs(v.currentTime - terakhir) > 15) { terakhir = v.currentTime; berhenti(true); } };
      v.onpause = function () { berhenti(true); };
    }
  }
};
function barisCatat(c) { return '<tr><td style="width:60px"><button class="waktu" data-aksi="lompat" data-d="' + c.detik + '">' + jam(c.detik) + '</button></td><td>' + h(c.teks) + '</td><td class="kanan">' + (c.id ? '<button class="taut" data-aksi="hapusCatat" data-id="' + h(c.id) + '">Hapus</button>' : '') + '</td></tr>'; }
Aksi.tabEp = function (t) { St.tab.ep = t.dataset.v; $$('[data-aksi=tabEp]').forEach(function (b) { b.classList.toggle('on', b === t); }); $$('[data-tab]').forEach(function (x) { x.hidden = x.dataset.tab !== t.dataset.v; }); };
Aksi.terkunci = function () { roti('Selesaikan episode sebelumnya terlebih dahulu.'); };
Aksi.timer = function (t) {
  if (Putar.t) { berhenti(true); t.innerHTML = '▶ Lanjutkan dari <span id="posisi">' + jam(Putar.detik) + '</span>'; return; }
  t.innerHTML = '❚❚ Berjalan <span id="posisi">' + jam(Putar.detik) + '</span>';
  var n = 0; Putar.t = setInterval(function () { if (document.hidden) return; Putar.detik++; var p = $('#posisi'); if (p) p.textContent = jam(Putar.detik); if (++n % 30 === 0) API.panggil('video.posisi', { id: Putar.id, detik: Putar.detik }, { diam: true }).catch(function () { }); }, 1000);
};
Aksi.lompat = function (t) { var d = +t.dataset.d; Putar.detik = d; if (Putar.video) Putar.video.currentTime = d; else { var p = $('#posisi'); if (p) p.textContent = jam(d); roti('Geser video ke ' + jam(d)); } };
/* optimistik: tampilan berubah dulu, server menyusul */
Aksi.selesai = function (t) {
  var on = !t.dataset.on; t.dataset.on = on ? 1 : ''; t.classList.toggle('ok', on); $('span', t).textContent = on ? 'Selesai' : 'Tandai selesai';
  var a = $('.daftar-ep a.aktif'); if (a) a.lastElementChild.outerHTML = ik(on ? 'cek' : 'putar');
  var n = $('#nSelesai'), m = n.textContent.match(/(\d+)\/(\d+)/); n.textContent = (+m[1] + (on ? 1 : -1)) + '/' + m[2] + ' selesai';
  API.panggil('video.selesai', { id: t.dataset.id, selesai: on }, { diam: true }).catch(function (er) { roti(er.message); Router.tampil(); });
};
Aksi.catatVideo = function (t) {
  var i = $('#teksCatat'), teks = i.value.trim(); if (!teks) return; i.value = '';
  var tb = $('#catatanList'); tb.insertAdjacentHTML('beforeend', barisCatat({ detik: Putar.detik, teks: teks }));
  var baris = tb.lastElementChild;
  API.panggil('catatanVideo.tambah', { id: t.dataset.id, detik: Putar.detik, teks: teks }, { diam: true }).then(function (id) { baris.outerHTML = barisCatat({ id: id, detik: Putar.detik, teks: teks }); }, function (er) { baris.remove(); i.value = teks; roti(er.message); });
};
Aksi.hapusCatat = function (t) { var tr = t.closest('tr'); tr.hidden = true; API.panggil('catatanVideo.hapus', { id: t.dataset.id }, { diam: true }).catch(function (er) { tr.hidden = false; roti(er.message); }); };

/* ---------- dokumen */
Halaman.dokumen = {
  muat: function () { return [['dokumen.list', {}]]; },
  gambar: function (d, q) {
    d = d[0]; var f = St.tab.dok || '';
    var l = d.filter(function (x) { return !f || x.jenis === f; });
    var x = d.filter(function (a) { return a.id === q.id; })[0] || l[0];
    return judul('Dokumen & Ringkasan', chips([['', 'Semua'], ['PDF', 'PDF'], ['Slide', 'Slide']], f, 'tabDok')) + (!x ? '<div class="panel kosong">Belum ada dokumen.</div>' :
      '<div class="kisi k8-4"><section class="panel"><div class="ph"><h3>' + h(x.judul) + ' · v' + x.versi + '</h3><span class="tag k">' + h(x.jenis) + '</span></div>' +
      (x.url ? '<iframe class="dokfr" src="' + h(x.url) + '" title="' + h(x.judul) + '" allowfullscreen></iframe>' : '<div class="panel kosong">Berkas belum ditautkan (data contoh).</div>') + '</section>' +
      '<div style="display:grid;gap:16px;align-content:start"><section class="panel"><div class="ph"><h3>Dokumen</h3><span class="tag">' + l.length + ' berkas</span></div><div class="daftar-ep">' +
      l.map(function (a) { return '<a href="#/dokumen?id=' + h(a.id) + '" class="' + (a.id === x.id ? 'aktif' : '') + '"><span>' + ik('dokumen') + '</span><span>' + h(a.judul) + '<small>' + h(a.paket) + ' · ' + h(a.episode) + '</small></span><span class="tag">v' + a.versi + '</span></a>'; }).join('') +
      '</div></section><section class="panel ungu"><span class="tag h">Ringkasan Cepat</span><h3 style="margin:10px 0">' + h(x.episode) + '</h3><p class="kecil" style="white-space:pre-line">' + h(x.rangkuman || 'Belum ada ringkasan.') + '</p></section></div></div>');
  }
};
Aksi.tabDok = function (t) { St.tab.dok = t.dataset.v; if (location.hash.indexOf('?') > -1) location.hash = '#/dokumen'; else Router.tampil(); };

/* ---------- paket (murid): daftar kartu */
Halaman.paket = {
  muat: function () { return staf() || peran() === 'guru' ? [['murid.data', {}]] : [['paket.list', {}]]; },
  gambar: function (d, q) {
    if (staf() || peran() === 'guru') return window.gambarKelolaPaket(d[0], q);
    return judul('Paket Belajar', filterPaket(d[0])) + (d[0].length ? '<div class="kisi k3">' + d[0].map(function (p) { return kartu(p); }).join('') + '</div>' : '<div class="panel kosong">Belum ada paket. Hubungi admin bimbel.</div>');
  },
  pasang: terapFilter
};

/* ---------- catatan sesi */
Halaman.catatan = {
  muat: function () { return [['catatan.list', {}]]; },
  gambar: function (d) {
    d = d[0]; St.catatan = d; var f = St.tab.cat || '', ubah = peran() !== 'ortu', m = [];
    d.catatan.forEach(function (c) { if (c.mapel && m.indexOf(c.mapel) < 0) m.push(c.mapel); });
    var l = d.catatan.filter(function (c) { return !f || c.mapel === f; });
    return judul('Catatan Sesi', '<div class="pil">' + chips([['', 'Semua sesi']].concat(m.map(function (x) { return [x, x]; })), f, 'tabCat') +
      (ubah ? '<button class="tbl-btn" data-aksi="jadwalBaru">+ Jadwal</button><button class="tbl-btn utm" data-aksi="catatanEdit">+ Catatan sesi</button>' : '<button class="tbl-btn" data-aksi="cetak">' + ik('unduh') + 'Unduh PDF</button>') + '</div>') +
      (l.length ? l.map(function (c) {
        return '<article class="panel" style="margin-bottom:12px"><div class="ph"><span class="orang"><span class="mut kecil">' + tgl(c.tanggal) + '</span>' + av(c.guru) + '<b>' + h(c.guru) + '</b>' + (d.murid.length > 1 ? '<span class="mut">→ ' + h(c.murid) + '</span>' : '') + '</span><span class="tag k">' + h(c.mapel) + '</span></div>' +
          '<div class="pil" style="margin-bottom:10px"><span class="tag">Sikap: ' + h(c.sikap) + '</span><span class="tag k">Kecepatan: ' + h(c.kecepatan) + '</span><span class="tag u">PR: ' + h(c.pr) + '</span></div><p>' + h(c.catatan) + '</p>' +
          (ubah ? '<button class="taut" data-aksi="catatanEdit" data-id="' + h(c.id) + '">Ubah</button>' : '') + '</article>';
      }).join('') : '<div class="panel kosong">Belum ada catatan sesi.</div>');
  }
};
Aksi.tabCat = function (t) { St.tab.cat = t.dataset.v; Router.tampil(); };
Aksi.cetak = function () { window.print(); };
function opsiMurid(l) { return l.map(function (x) { return [x.id, x.nama]; }); }
Aksi.catatanEdit = function (t) {
  var d = St.catatan, c = d.catatan.filter(function (x) { return x.id === t.dataset.id; })[0] || {};
  if (!d.murid.length) return roti('Belum ada murid yang diampu.');
  modal(c.id ? 'Ubah catatan sesi' : 'Catatan sesi baru', '<div class="form dua">' + isian('Murid', 'muridId', c.muridId, { opsi: opsiMurid(d.murid) }) + isian('Tanggal & jam', 'tanggal', c.tanggal || '', { ph: '2026-12-22 16:00' }) +
    isian('Mata pelajaran', 'mapel', c.mapel || '', { wajib: 1 }) + isian('Sikap', 'sikap', c.sikap, { opsi: ['Sangat Baik', 'Baik', 'Cukup', 'Perlu perhatian'] }) + isian('Kecepatan kerja', 'kecepatan', c.kecepatan, { opsi: ['Cepat', 'Stabil', 'Perlu waktu'] }) +
    isian('Status PR', 'pr', c.pr, { opsi: ['Selesai', 'Sebagian', 'Belum', 'Tidak ada'] }) + isian('Catatan guru', 'catatan', c.catatan || '', { area: 1, penuh: 1, wajib: 1 }) + '</div>',
    function (v) { v.id = c.id; return T('catatan.simpan', v, 'Catatan tersimpan'); });
};
Aksi.jadwalBaru = function () {
  var d = St.catatan; if (!d.murid.length) return roti('Belum ada murid yang diampu.');
  modal('Jadwalkan sesi privat', '<div class="form dua">' + isian('Murid', 'muridId', '', { opsi: opsiMurid(d.murid) }) + isian('Waktu', 'waktu', '', { tipe: 'datetime-local', wajib: 1 }) + isian('Durasi (menit)', 'durasi', 90, { tipe: 'number' }) + isian('Topik', 'topik', '', { wajib: 1 }) + '</div>',
    function (v) { v.waktu = v.waktu.replace('T', ' '); return T('jadwal.simpan', v, 'Sesi dijadwalkan'); });
};

/* ---------- progres & analitik */
function grafik(seri) {
  if (!seri.length) return '<p class="kosong">Belum ada tes yang dinilai.</p>';
  var W = 560, H = 190, x = function (i) { return 34 + (seri.length === 1 ? (W - 50) / 2 : i * (W - 50) / (seri.length - 1)); }, y = function (v) { return 12 + (100 - v) * 1.45; };
  return '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Tren skor">' + [0, 25, 50, 75, 100].map(function (v) { return '<line x1="30" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--hair)"/><text x="0" y="' + (y(v) + 4) + '" font-size="10" fill="var(--mut)">' + v + '</text>'; }).join('') +
    '<polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="' + seri.map(function (s, i) { return x(i) + ',' + y(s.skor); }).join(' ') + '"/>' +
    seri.map(function (s, i) { return '<circle cx="' + x(i) + '" cy="' + y(s.skor) + '" r="4.5" fill="var(--ink)"><title>' + h(s.tes) + ' · ' + s.skor + ' · ' + tgl(s.tanggal) + '</title></circle><text x="' + x(i) + '" y="' + (H - 2) + '" font-size="10" text-anchor="middle" fill="var(--mut)">T' + (i + 1) + '</text>'; }).join('') + '</svg>';
}
Halaman.hasil = {
  menu: 'hasil',
  muat: function (q) { return [['analitik.get', q.m ? { muridId: q.m } : pAnak()]]; },
  gambar: function (d) {
    d = d[0];
    var pilih = d.pilihan.length > 1 ? '<select class="in" style="width:auto" data-ubah="muridHasil">' + d.pilihan.map(function (x) { return '<option value="' + h(x.id) + '"' + (d.murid && x.id === d.murid.id ? ' selected' : '') + '>' + h(x.nama) + '</option>'; }).join('') + '</select>' : '';
    if (d.kosong) return judul('Hasil & Progres') + '<div class="panel kosong">Belum ada murid.</div>';
    var pct = d.total ? Math.round(d.selesai / d.total * 100) : 0, rek = d.lemah.filter(function (l) { return l.tes; }).slice(0, 2);
    return judul('Hasil & Progres', '<div class="pil">' + pilih + '<button class="tbl-btn" data-aksi="cetak">' + ik('unduh') + 'Unduh laporan (PDF)</button></div>', h(d.murid.nama)) +
      '<div class="kisi k3"><div class="stat"><span>Rata-rata skor</span><b>' + (d.rata === null ? '—' : d.rata) + '</b><small>Dari ' + d.jumlahTes + ' tes</small></div>' +
      '<div class="stat ungu"><span>Tren skor</span><b>' + (d.tren === null ? '—' : (d.tren > 0 ? '+' : '') + d.tren) + '</b><small>poin dibanding tes sebelumnya</small></div>' +
      '<div class="stat merah"><span>Tingkat penyelesaian</span><b>' + pct + '%</b><small>' + d.selesai + '/' + d.total + ' episode</small></div></div>' +
      '<div class="kisi k8-4"><div style="display:grid;gap:16px;min-width:0"><section class="panel"><div class="ph"><h2>Tren skor per tes</h2></div>' + grafik(d.seri) + '</section>' +
      '<section class="panel"><div class="ph"><h2>Topik terlemah</h2><span class="mut kecil">Diurutkan berdasarkan akurasi</span></div>' + (d.lemah.length ? d.lemah.map(function (l) {
        return '<div style="margin-bottom:14px"><div class="ph" style="margin-bottom:6px"><span><span class="tag k">' + h(l.tag) + '</span> <span class="mut kecil">' + l.akurasi + '% akurasi</span></span>' + (l.episode && peran() !== 'ortu' ? '<a class="taut" href="#/episode?id=' + h(l.episode.id) + '">Ulangi: ' + h(l.episode.judul) + '</a>' : '') + '</div><div class="bar"><i class="' + (l.akurasi < 75 ? 'acc' : '') + '" style="width:' + l.akurasi + '%"></i></div></div>';
      }).join('') : '<p class="mut">Data muncul setelah ada tes yang dinilai.</p>') + '</section></div>' +
      '<aside class="panel gelap" style="align-self:start"><h2>Rekomendasi berikutnya</h2><p class="mut kecil">Latihan dari topik dengan akurasi terendah.</p>' + (rek.length ? rek.map(function (l) { return '<div style="border:1px solid #555;border-radius:12px;padding:12px"><span class="tag k">' + h(l.tag) + '</span><p style="margin-top:8px;font-weight:700">' + h(l.tes.judul) + '</p><p class="mut kecil">' + l.tes.jumlah + ' soal' + (l.tes.durasi ? ' · ' + l.tes.durasi + ' mnt' : '') + '</p></div>'; }).join('') : '<p class="mut kecil">Belum ada rekomendasi.</p>') + (peran() === 'murid' ? '<a class="tbl-btn utm lebar" href="#/tes">Mulai latihan</a>' : '') + '</aside></div>';
  }
};
document.addEventListener('change', function (e) { if (e.target.dataset.ubah === 'muridHasil') location.hash = '#/hasil?m=' + e.target.value; });

/* ---------- tes */
Halaman.tes = {
  muat: function () { return peran() === 'guru' || staf() ? [['tes.list', {}], ['soal.list', {}]] : [['tes.list', {}]]; },
  gambar: function (d, q) {
    if (peran() === 'guru' || staf()) return window.gambarKelolaTes(d[0], d[1], q);
    d = d[0];
    return judul('Tes & Latihan', '<a class="tbl-btn" href="#/hasil">' + ik('hasil') + 'Progres saya</a>') +
      (peran() === 'murid' ? '<div class="kisi k3">' + (d.tes.map(function (t, i) { return '<article class="paket ' + ['kuning', 'ungu', 'biru'][i % 3] + '"><div class="atas"><span class="tag">' + h(t.paket) + '</span></div><h2>' + h(t.judul) + '</h2><p class="kecil">' + t.jumlah + ' soal · ' + (t.durasi ? t.durasi + ' menit' : 'tanpa batas waktu') + (t.dikerjakan ? ' · sudah ' + t.dikerjakan + '×' : '') + '</p><div class="kaki"><span></span><a class="tbl-btn utm" href="#/kerjakan?id=' + h(t.id) + '">' + (t.dikerjakan ? 'Ulangi' : 'Mulai') + '</a></div></article>'; }).join('') || '<div class="panel kosong">Belum ada tes.</div>') + '</div>' : '') +
      '<section class="panel"><div class="ph"><h2>Riwayat hasil</h2></div>' + tabelHasil(d.hasil) + '</section>';
  }
};
function tabelHasil(l) {
  return l.length ? '<table class="tumpuk-hp"><thead><tr><th>Tes</th><th>Tanggal</th><th>Status</th><th class="kanan">Skor</th></tr></thead><tbody>' + l.map(function (x) {
    return '<tr><td><b><a href="#/pembahasan?id=' + h(x.id) + '">' + h(x.tes) + '</a></b><small>' + h(x.murid) + '</small></td><td>' + tgl(x.tanggal) + '</td><td><span class="tag ' + (x.status === 'selesai' ? '' : 'k') + '">' + h(x.status) + '</span></td><td class="kanan"><b>' + x.skor + '</b></td></tr>';
  }).join('') + '</tbody></table>' : '<p class="kosong">Belum ada hasil tes.</p>';
}
var Uji = null;
Halaman.kerjakan = {
  menu: 'tes', tetap: true,
  muat: function () { return []; },
  gambar: function () { return '<div class="kerangka"><i></i><i></i></div>'; },
  pasang: function (el, d, q) {
    API.panggil('tes.mulai', { id: q.id }).then(function (s) {
      if (Router.kini !== 'kerjakan') return;
      var simpan = {}; try { simpan = JSON.parse(sessionStorage.getItem('tt_uji_' + s.hasilId) || '{}'); } catch (e) { }
      Uji = { s: s, i: 0, jw: simpan, foto: {}, akhir: s.sisaDetik ? Date.now() + s.sisaDetik * 1000 : 0 };
      gambarUji();
      clearInterval(Putar.uji); Putar.uji = setInterval(function () {
        if (Router.kini !== 'kerjakan' || !Uji) return clearInterval(Putar.uji);
        if (!Uji.akhir) return; var sisa = Math.max(0, Math.round((Uji.akhir - Date.now()) / 1000)), e = $('#sisa'); if (e) e.textContent = jam(sisa) + ' tersisa';
        if (!sisa) { clearInterval(Putar.uji); kumpulkan(); }
      }, 500);
    }).catch(function (er) { el.innerHTML = '<div class="panel kosong">' + h(er.message) + '</div>'; });
  }
};
function gambarUji() {
  var s = Uji.s, i = Uji.i, x = s.soal[i], jw = Uji.jw[x.id] || '';
  var isi = x.tipe === 'PG' ? x.opsi.map(function (o, n) { var k = 'ABCDE'[n]; return '<button class="opsi ' + (jw === k ? 'on' : '') + '" data-aksi="jawab" data-v="' + k + '"><i>' + k + '</i>' + h(o) + '</button>'; }).join('')
    : x.tipe === 'isian' ? '<input class="in" style="margin-top:12px" data-jawab="1" value="' + h(jw) + '" placeholder="Jawaban singkat">'
      : '<textarea class="in" style="margin-top:12px;min-height:110px" data-jawab="1" placeholder="Tulis langkah pengerjaan">' + h(jw) + '</textarea><label class="jatuh" style="margin-top:10px"><input type="file" accept="image/*,application/pdf" data-foto="' + h(x.id) + '"><b>' + (Uji.foto[x.id] ? 'Foto jawaban siap diunggah ✓' : 'Unggah foto jawabanmu') + '</b><p class="mut kecil">JPG, PNG, atau PDF hingga 5 MB</p></label>';
  $('#isi').innerHTML = judul(s.judul, s.sisaDetik ? '<span class="tag m" id="sisa">' + jam(Math.max(0, (Uji.akhir - Date.now()) / 1000)) + ' tersisa</span>' : '') +
    '<section class="panel" style="margin-bottom:14px"><div class="ph"><h3>Navigasi soal (1–' + s.soal.length + ')</h3><span class="mut kecil">● terjawab · ● saat ini</span></div><div class="nomor">' + s.soal.map(function (y, n) { return '<button data-aksi="keSoal" data-n="' + n + '" class="' + (n === i ? 'kini' : Uji.jw[y.id] || Uji.foto[y.id] ? 'isi' : '') + '">' + (n + 1) + '</button>'; }).join('') + '</div></section>' +
    '<section class="panel"><div class="ph"><span class="tag k">' + h(x.tag) + '</span><span class="mut kecil">Soal ' + (i + 1) + ' dari ' + s.soal.length + ' · ' + x.bobot + ' poin</span></div><h3 style="font-size:16px;white-space:pre-line">' + h(x.teks) + '</h3>' + isi + '</section>' +
    '<div class="ph" style="margin-top:14px"><div class="pil"><button class="tbl-btn" data-aksi="keSoal" data-n="' + (i - 1) + '" ' + (i ? '' : 'disabled') + '>Sebelumnya</button><button class="tbl-btn utm" data-aksi="keSoal" data-n="' + (i + 1) + '" ' + (i < s.soal.length - 1 ? '' : 'disabled') + '>Berikutnya</button></div><button class="tbl-btn gelap" data-aksi="kumpul">Kumpulkan tes</button></div>';
}
function catatJawab(v) { Uji.jw[Uji.s.soal[Uji.i].id] = v; try { sessionStorage.setItem('tt_uji_' + Uji.s.hasilId, JSON.stringify(Uji.jw)); } catch (e) { } }
Aksi.jawab = function (t) { catatJawab(t.dataset.v); gambarUji(); };
Aksi.keSoal = function (t) { var n = +t.dataset.n; if (n >= 0 && n < Uji.s.soal.length) { Uji.i = n; gambarUji(); } };
document.addEventListener('input', function (e) { if (e.target.dataset.jawab && Uji) catatJawab(e.target.value); });
document.addEventListener('change', function (e) { var id = e.target.dataset.foto; if (id && Uji) bacaBerkas(e.target.files[0]).then(function (f) { if (f && f.b64.length > 7e6) return roti('Berkas maksimal 5 MB.'); Uji.foto[id] = f; gambarUji(); }, function (er) { roti(er.message); }); });
function kumpulkan() {
  if (!Uji || Uji.kirim) return; Uji.kirim = true; tutupModal(); roti('Mengumpulkan jawaban…');
  API.panggil('tes.kirim', { hasilId: Uji.s.hasilId, jawaban: Uji.jw, foto: Uji.foto }).then(function (r) { sessionStorage.removeItem('tt_uji_' + Uji.s.hasilId); Uji = null; location.hash = '#/pembahasan?id=' + r.hasilId; if (r.telat) roti('Waktu habis. Jawaban setelah batas waktu tidak dihitung.'); }, function (er) { Uji.kirim = false; roti(er.message); });
}
Aksi.kumpul = function () {
  var kosong = Uji.s.soal.filter(function (x) { return !Uji.jw[x.id] && !Uji.foto[x.id]; }).length;
  modal('Kumpulkan tes?', '<p>' + (kosong ? kosong + ' soal belum dijawab.' : 'Semua soal sudah dijawab.') + ' Jawaban tidak bisa diubah setelah dikumpulkan.</p>', function () { kumpulkan(); }, 'Ya, kumpulkan');
};
Halaman.pembahasan = {
  menu: 'tes',
  muat: function (q) { return [['tes.hasil', { id: q.id }]]; },
  gambar: function (d) {
    d = d[0]; St.hasil = d; var bisaNilai = (staf() || peran() === 'guru') && d.detail.some(function (x) { return x.tipe === 'esai'; });
    return judul(d.judul, '<div class="pil"><span class="tag k">Skor ' + d.skor + '</span><span class="tag">' + h(d.status) + '</span>' + (bisaNilai ? '<button class="tbl-btn utm" data-aksi="nilaiEsai">Nilai esai</button>' : '') + '</div>', h(d.murid) + ' · ' + tgl(d.tanggal)) +
      d.detail.map(function (x, i) {
        return '<section class="panel" style="margin-bottom:12px"><div class="ph"><span class="tag k">' + h(x.tag) + '</span><span class="tag ' + (x.poin === null ? 'u' : x.poin === x.bobot ? 'b' : 'm') + '">' + (x.poin === null ? 'Menunggu dinilai' : x.poin + '/' + x.bobot + ' poin') + '</span></div><h3>' + (i + 1) + '. ' + h(x.teks) + '</h3>' +
          (x.opsi.length ? '<p class="mut kecil">' + x.opsi.map(function (o, n) { return 'ABCDE'[n] + '. ' + h(o); }).join(' &nbsp; ') + '</p>' : '') + '<p style="margin-top:8px"><b>Jawaban:</b> ' + h(x.jawaban || '—') + (x.tipe !== 'esai' ? ' · <b>Kunci:</b> ' + h(x.kunci) : '') + '</p>' +
          (x.adaFoto ? '<button class="taut" data-aksi="lihatFoto" data-s="' + h(x.soalId) + '">Lihat foto jawaban</button>' : '') + '<p style="margin-top:6px"><b>Pembahasan:</b> ' + h(x.pembahasan || '—') + '</p></section>';
      }).join('') + '<a class="tbl-btn" href="#/tes">← Kembali</a>';
  }
};
Aksi.lihatFoto = function (t) { API.panggil('tes.foto', { id: St.hasil.id, soalId: t.dataset.s }).then(function (f) { modal('Foto jawaban', /^image/.test(f.mime) ? '<img src="' + h(f.url) + '" alt="Foto jawaban" style="width:100%">' : '<a class="tbl-btn" download="jawaban.pdf" href="' + h(f.url) + '">Unduh PDF</a>'); }, function (er) { roti(er.message); }); };
Aksi.nilaiEsai = function () {
  var l = St.hasil.detail.filter(function (x) { return x.tipe === 'esai'; });
  modal('Nilai jawaban esai', '<div class="form">' + l.map(function (x, i) { return isian('Esai ' + (i + 1) + ' (maks ' + x.bobot + ' poin)', x.soalId, x.poin === null ? '' : x.poin, { tipe: 'number', wajib: 1 }); }).join('') + '</div>',
    function (v) { return T('tes.nilai', { id: St.hasil.id, nilai: v }, 'Nilai tersimpan'); });
};
