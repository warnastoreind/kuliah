/* inti.js — klien API, lapisan data (SWR + batch), router, rangka tampilan, komponen kecil. */
'use strict';
var CFG = window.CONFIG || {}, DEMO = !CFG.GAS_URL;
var Halaman = {}, Aksi = {};

/* ---------- util */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function h(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function rp(n) { return 'Rp ' + String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tgl(s) { var m = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)(?: (\d\d:\d\d))?/); return m ? +m[3] + ' ' + BLN[+m[2] - 1] + ' ' + m[1] + (m[4] ? ' · ' + m[4] : '') : h(s); }
function mnt(n) { return n >= 60 ? Math.floor(n / 60) + 'j ' + ('0' + n % 60).slice(-2) + ' mnt' : n + ' mnt'; }
function jam(d) { return ('0' + Math.floor(d / 60)).slice(-2) + ':' + ('0' + Math.floor(d % 60)).slice(-2); }
function inis(n) { var k = String(n || '?').trim().split(/\s+/); return (k[0][0] + (k.length > 1 ? k[k.length - 1][0] : '')).toUpperCase(); }
var WRN = ['b', 'k', '', 'p'];
function av(n, besar) { var s = 0; String(n).split('').forEach(function (c) { s += c.charCodeAt(0); }); return '<span class="av ' + WRN[s % 3] + (besar ? ' besar' : '') + '">' + h(inis(n)) + '</span>'; }
function tumpuk(arr, lebih, akhir) { return '<span class="tumpuk">' + arr.map(function (x, i) { return '<span class="av ' + ['b', '', 'p'][i % 3] + '">' + h(x) + '</span>'; }).join('') + (lebih ? '<span class="av ' + (akhir || 'g') + '">+' + lebih + '</span>' : '') + '</span>'; }

var IK = {
  dasbor: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  paket: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>', tes: '<path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5"/><path d="M17.5 3.5a2.1 2.1 0 013 3L12 15H9v-3z"/>',
  catatan: '<path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h6l6 6v10a2 2 0 01-2 2z"/>', tagihan: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
  dokumen: '<path d="M12 6.3v13m0-13C10.8 5.5 9.2 5 7.5 5S4.2 5.5 3 6.3v13c1.200-.8 2.8-1.3 4.5-1.300s3.300.500 4.500 1.3c1.200-.8 2.8-1.300 4.500-1.300s3.300.5 4.500 1.300v-13C19.8 5.500 18.2 5 16.5 5s-3.300.5-4.500 1.300"/>',
  bantuan: '<circle cx="12" cy="12" r="9"/><path d="M9.200 9a3 3 0 015.800 1c0 2-3 2.500-3 3.500m0 3.500h.01"/>', pengaturan: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.700 1.700 0 00.3 1.800l.1.100a2 2 0 11-2.8 2.800l-.1-.1a1.700 1.700 0 00-2.900 1.200V21a2 2 0 11-4 0v-.1a1.700 1.700 0 00-2.900-1.200l-.1.100a2 2 0 11-2.800-2.800l.1-.1a1.700 1.700 0 00-1.200-2.900H3a2 2 0 110-4h.1a1.700 1.700 0 001.200-2.900l-.1-.1a2 2 0 112.800-2.800l.1.100a1.700 1.700 0 002.900-1.200V3a2 2 0 114 0v.1a1.700 1.700 0 002.900 1.200l.1-.1a2 2 0 112.800 2.800l-.1.100a1.700 1.700 0 001.200 2.900h.1a2 2 0 110 4h-.1a1.700 1.700 0 00-1.500 1z"/>',
  keluar: '<path d="M17 16l4-4-4-4m4 4H9M13 16v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>', hasil: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H3"/>', kiri: '<path d="M15 19l-7-7 7-7"/>', cari: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  lonceng: '<path d="M15 17H9m10 0H5l1.400-1.4a2 2 0 00.6-1.400V11a5 5 0 0110 0v3.200a2 2 0 00.6 1.400zM10 20a2 2 0 004 0"/>', simpan: '<path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.500L5 21z"/>', cek: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  putar: '<circle cx="12" cy="12" r="9"/><path d="M10 8.500l6 3.500-6 3.500z"/>', lingkar: '<circle cx="12" cy="12" r="9"/>', unduh: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>'
};
function ik(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + IK[n] + '</svg>'; }
var MENU = { dasbor: 'Dasbor', paket: 'Paket Belajar', tes: 'Tes', hasil: 'Progres', catatan: 'Catatan', tagihan: 'Tagihan', dokumen: 'Dokumen', bantuan: 'Bantuan', pengaturan: 'Pengaturan' };

/* ---------- roti & modal */
var _rt;
function roti(m) { var t = $('.roti'); if (!t) { t = document.createElement('div'); t.className = 'roti'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; t.hidden = false; clearTimeout(_rt); _rt = setTimeout(function () { t.hidden = true; }, 3200); }
function tutupModal() { $$('.tirai').forEach(function (x) { x.remove(); }); document.body.classList.remove('cetak-kotak'); }
function modal(judul, isi, kirim, labelKirim) {
  tutupModal();
  var d = document.createElement('div'); d.className = 'tirai';
  d.innerHTML = '<form class="kotak" role="dialog" aria-modal="true"><div class="ph"><h2>' + h(judul) + '</h2><button type="button" class="chip" data-aksi="tutup">Tutup</button></div>' + isi +
    (kirim ? '<div style="margin-top:16px"><button class="tbl-btn utm lebar" type="submit">' + h(labelKirim || 'Simpan') + '</button></div>' : '') + '</form>';
  document.body.appendChild(d);
  $('form', d).onsubmit = function (e) {
    e.preventDefault(); if (!kirim) return;
    var b = $('button[type=submit]', d); b.disabled = true;
    Promise.resolve().then(function () { return kirim(nilaiForm(e.target), e.target); }).then(function () { tutupModal(); }, function (er) { b.disabled = false; roti(er.message); });
  };
  return d;
}
function nilaiForm(f) {
  var o = {};
  $$('[name]', f).forEach(function (el) {
    if (el.type === 'file') return;
    if (el.dataset.banyak !== undefined) { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); }
    else o[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  });
  return o;
}
function isian(label, nama, nilai, o) {
  o = o || {};
  var a = ' name="' + nama + '"' + (o.wajib ? ' required' : '') + (o.ph ? ' placeholder="' + h(o.ph) + '"' : '');
  var f;
  if (o.opsi) f = '<select' + a + '>' + o.opsi.map(function (x) { var v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x; return '<option value="' + h(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + h(t) + '</option>'; }).join('') + '</select>';
  else if (o.area) f = '<textarea' + a + '>' + h(nilai) + '</textarea>';
  else f = '<input type="' + (o.tipe || 'text') + '"' + a + ' value="' + h(nilai) + '">';
  return '<label class="isian' + (o.penuh ? ' penuh' : '') + '">' + h(label) + f + '</label>';
}
function cek(label, nama, on) { return '<label class="cek"><input type="checkbox" name="' + nama + '"' + (on ? ' checked' : '') + '> ' + h(label) + '</label>'; }
function banyak(nama, daftar, terpilih) { return '<div class="pilihan">' + daftar.map(function (x) { return '<label class="cek"><input type="checkbox" data-banyak name="' + nama + '" value="' + h(x[0]) + '"' + (terpilih.indexOf(x[0]) > -1 ? ' checked' : '') + '> ' + h(x[1]) + '</label>'; }).join('') + '</div>'; }
/* Gambar dikecilkan di peramban sebelum diunggah */
function bacaBerkas(file) {
  return new Promise(function (ok, gagal) {
    if (!file) return ok(null);
    var r = new FileReader();
    r.onerror = function () { gagal(new Error('Berkas tidak bisa dibaca.')); };
    r.onload = function () {
      var url = r.result;
      if (!/^image\//.test(file.type)) return ok({ mime: file.type, b64: url.split(',')[1] });
      var im = new Image();
      im.onerror = function () { gagal(new Error('Gambar rusak.')); };
      im.onload = function () {
        var s = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = im.width * s; c.height = im.height * s; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        ok({ mime: 'image/jpeg', b64: c.toDataURL('image/jpeg', .8).split(',')[1] });
      };
      im.src = url;
    };
    r.readAsDataURL(file);
  });
}

/* ---------- klien API */
var BACA = {}; 'auth.boot auth.config dash.data paket.list episode.get dokumen.list tes.list tes.hasil tes.foto analitik.get catatan.list tagihan.list bayar.antrean bayar.bukti kwitansi.get kwitansi.verify murid.data soal.list kontak.list prefs.get user.list audit.list setting.get'.split(' ').forEach(function (a) { BACA[a] = 1; });
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
var _muat = 0;
function bilah(d) { _muat = Math.max(0, _muat + d); var b = $('.progres'); if (!b) { b = document.createElement('div'); b.className = 'progres'; document.body.appendChild(b); } b.style.width = _muat ? '70%' : '100%'; b.style.opacity = _muat ? 1 : 0; if (!_muat) setTimeout(function () { if (!_muat) b.style.width = 0; }, 300); }
var API = {
  token: sessionStorage.getItem('tt_token') || localStorage.getItem('tt_token') || '',
  simpanToken: function (t) { this.token = t; sessionStorage.setItem('tt_token', t); if (localStorage.getItem('tt_ingat')) localStorage.setItem('tt_token', t); },
  kirim: function (req, coba) {
    var self = this; coba = coba || 0;
    if (DEMO) return jeda(40).then(function () { return window.DEMO_SERVER(req); });
    var c = new AbortController(), batas = setTimeout(function () { c.abort(); }, 60000);
    var ulang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), signal: c.signal })
      .then(function (r) { return r.text(); }).then(function (t) { clearTimeout(batas); try { return JSON.parse(t); } catch (e) { throw new Error('Respons server tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) { if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(800 * (coba + 1)).then(function () { return self.kirim(req, coba + 1); }); return res; },
        function (er) { clearTimeout(batas); if (ulang && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self.kirim(req, coba + 1); }); throw new Error(er.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : (er.message === 'Failed to fetch' ? 'Tidak dapat terhubung ke server.' : er.message)); });
  },
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, p = Object.assign({}, payload);
    if (o.sesudah) p._sesudah = o.sesudah;
    if (!o.diam) bilah(1);
    return this.kirim({ action: action, token: this.token, payload: p }).then(function (res) {
      if (!o.diam) bilah(-1);
      if (res.tokenBaru) self.simpanToken(res.tokenBaru);
      if (res.nq) kurasNotif();
      if (!res.ok) {
        var er = new Error((res.error || {}).message || 'Terjadi kesalahan.'); er.code = (res.error || {}).code;
        if (er.code === 'AUTH_REQUIRED') Sesi.akhiri(er.message);
        throw er;
      }
      if (!BACA[action] && action !== 'batch' && action !== 'notif.kuras') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (er) { if (!o.diam) bilah(-1); throw er; });
  }
};
var _kuras;
function kurasNotif() { clearTimeout(_kuras); _kuras = setTimeout(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 800); }

/* ---------- data: tampil dari cache, segarkan di latar, baca setik digabung jadi batch */
var Data = {
  c: {}, jalan: {}, epoch: 0, antre: null,
  k: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p) {
    var k = this.k(a, p), e = this.c[k];
    if (e && !e.tulis) { if (e.basi || Date.now() - e.t > 30000) this.jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this.jaringan(a, p, k, false);
  },
  jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.jalan[k]) return this.jalan[k];
    var pr = this.antrekan(a, p, latar).then(function (d) {
      delete self.jalan[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], s = JSON.stringify(d);
      self.c[k] = { d: d, s: s, t: Date.now() }; self.simpanSesi();
      if (latar && lama && lama.s !== s && Router.dipakai[k]) Router.segarkan();
      return d;
    }, function (er) { delete self.jalan[k]; if (latar) return null; throw er; });
    this.jalan[k] = pr; return pr;
  },
  antrekan: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self.kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q.length) (function (pk) {
      if (pk.length === 1) return API.panggil(pk[0].a, pk[0].p, { diam: pk[0].diam }).then(pk[0].ok, pk[0].gagal);
      API.panggil('batch', { calls: pk.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: pk.every(function (j) { return j.diam; }) }).then(function (hs) {
        pk.forEach(function (j, i) { var r = hs[i]; if (r.tokenBaru) API.simpanToken(r.tokenBaru); if (r.ok) j.ok(r.data); else { if (r.error.code === 'AUTH_REQUIRED') Sesi.akhiri(r.error.message); j.gagal(new Error(r.error.message)); } });
      }, function (er) { pk.forEach(function (j) { j.gagal(er); }); });
    })(q.splice(0, 10));
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var self = this; this.jalan = {};
    Object.keys(this.c).forEach(function (k) { self.c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { if (r.ok) self.c[self.k(minta[i][0], minta[i][1])] = { d: r.data, s: JSON.stringify(r.data), t: Date.now() }; });
  },
  hapus: function () { this.c = {}; this.jalan = {}; this.epoch++; sessionStorage.removeItem('tt_swr'); },
  siapkan: function (daftar) { var self = this; daftar.forEach(function (x) { var k = self.k(x[0], x[1]); if (!self.c[k] && !self.jalan[k]) self.jaringan(x[0], x[1] || {}, k, true); }); },
  simpanSesi: function () { clearTimeout(this._ss); var self = this; this._ss = setTimeout(function () { try { sessionStorage.setItem('tt_swr', JSON.stringify(self.c)); } catch (e) { } }, 800); },
  pulihkan: function () { try { var o = JSON.parse(sessionStorage.getItem('tt_swr') || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
/* TULIS lalu segarkan halaman */
function T(a, p, pesan) { return API.panggil(a, p).then(function (d) { if (pesan) roti(pesan); Router.segarkan(); return d; }); }

/* ---------- sesi & rangka */
var Sesi = {
  boot: null,
  terapkan: function (b) { this.boot = b; try { sessionStorage.setItem('tt_boot', JSON.stringify(b)); } catch (e) { } },
  akhiri: function (pesan) {
    API.token = ''; this.boot = null; ['tt_token', 'tt_boot', 'tt_swr'].forEach(function (k) { sessionStorage.removeItem(k); }); localStorage.removeItem('tt_token'); Data.hapus(); tutupModal();
    location.hash = ''; window.tampilMasuk(); if (pesan) roti(pesan);
  }
};
function peran() { return Sesi.boot.me.peran; }
function staf() { return peran() === 'owner' || peran() === 'operator'; }
var Shell = {
  pasang: function () {
    var b = Sesi.boot, me = b.me;
    var link = function (id) { return '<a href="#/' + id + '" data-menu="' + id + '" title="' + MENU[id] + '">' + ik(id) + '<span>' + MENU[id] + '</span></a>'; };
    var utama = b.menu.filter(function (m) { return m !== 'pengaturan'; });
    $('#akar').innerHTML = '<div class="bingkai' + (localStorage.getItem('tt_ciut') ? ' ciutkan' : '') + '"><nav class="sisi" aria-label="Menu utama"><button class="ciut" data-aksi="ciut" aria-label="Ciutkan menu">' + ik('kiri') + '</button>' +
      utama.map(link).join('') + '<span class="dorong"></span>' + link('pengaturan') + '<button class="keluar" data-aksi="keluar">' + ik('keluar') + '<span>Keluar</span></button></nav>' +
      '<main class="utama"><header class="kepala"><div class="merek"><small>Selamat datang di</small><b>' + h(b.bimbel) + '</b></div><div class="alat">' +
      '<div class="cari"><input id="qcari" type="search" placeholder="Cari" aria-label="Cari" autocomplete="off"><button type="button" aria-label="Cari">' + ik('cari') + '</button><div class="hasilcari" hidden></div></div>' +
      '<button class="bulat" data-aksi="notif" aria-label="Notifikasi">' + ik('lonceng') + (b.notif.length ? '<i class="titik"></i>' : '') + '</button>' +
      '<a class="siapa" href="#/pengaturan"><span class="av besar">' + h(inis(me.nama)) + '</span><div><b>' + h(me.nama) + '</b><small>' + h(me.username) + '</small></div></a></div></header><div id="isi"></div></main></div>' +
      '<nav class="bawah" aria-label="Menu bawah">' + utama.slice(0, 4).map(function (id) { return '<a href="#/' + id + '" data-menu="' + id + '">' + ik(id) + MENU[id].split(' ')[0] + '</a>'; }).join('') + '<button data-aksi="lainnya">' + ik('dasbor') + 'Lainnya</button></nav>';
    Aksi.lainnya = function () {
      modal('Menu lainnya', '<div class="form">' + utama.slice(4).concat('pengaturan').map(function (id) { return '<a class="tbl-btn" href="#/' + id + '">' + ik(id) + MENU[id] + '</a>'; }).join('') + '<button class="tbl-btn" data-aksi="keluar">' + ik('keluar') + 'Keluar</button></div>');
    };
  }
};

/* ---------- router: skeleton hanya bila > 90 ms; respons halaman lama diabaikan */
var Router = {
  seq: 0, dipakai: {}, kini: null, q: {},
  urai: function () { var m = location.hash.slice(2).split('?'), q = {}; (m[1] || '').split('&').forEach(function (x) { if (x) { var y = x.split('='); q[y[0]] = decodeURIComponent(y[1] || ''); } }); return { id: m[0] || 'dasbor', q: q }; },
  tampil: function (diam) {
    if (!Sesi.boot) return;
    var r = this.urai(), hal = Halaman[r.id] || Halaman.dasbor, el = $('#isi'), seq = ++this.seq, self = this;
    if (!el) return;
    if (this.kini !== r.id && !diam) { this.ganti = true; }
    this.kini = r.id; this.q = r.q; this.dipakai = {};
    $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === (hal.menu || r.id)); });
    var minta = hal.muat ? hal.muat(r.q) : [];
    var tunda = setTimeout(function () { if (seq === self.seq && !diam) el.innerHTML = '<div class="kerangka"><i></i><i></i><i></i></div>'; }, 90);
    Promise.all(minta.map(function (x) { self.dipakai[Data.k(x[0], x[1])] = 1; return Data.ambil(x[0], x[1]); })).then(function (d) {
      clearTimeout(tunda); if (seq !== self.seq) return;
      var gulir = $('.utama').scrollTop;
      el.innerHTML = hal.gambar(d, r.q);
      $('.utama').scrollTop = diam ? gulir : 0; if (!diam) window.scrollTo(0, 0);
      if (hal.pasang) hal.pasang(el, d, r.q);
    }).catch(function (er) { clearTimeout(tunda); if (seq === self.seq) el.innerHTML = '<div class="panel kosong">' + h(er.message) + '<br><br><button class="tbl-btn" data-aksi="ulang">Coba lagi</button></div>'; });
  },
  segarkan: function () { clearTimeout(this._s); var self = this; this._s = setTimeout(function () { if ($('.tirai') || (Halaman[self.kini] || {}).tetap) return; self.tampil(true); }, 60); }
};
window.addEventListener('hashchange', function () { tutupModal(); if (Sesi.boot) Router.tampil(); });
/* prefetch saat kursor/jari mendekati menu */
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
    var x = a.getAttribute('href').slice(2).split('?'), hal = Halaman[x[0]];
    if (hal && hal.muat && !x[1]) Data.siapkan(hal.muat({}));
  }, { passive: true });
});

/* ---------- aksi klik terdelegasi: data-aksi="nama" */
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-aksi]');
  if (!e.target.closest('.cari')) { var hc = $('.hasilcari'); if (hc) hc.hidden = true; }
  if (!t) return;
  var f = Aksi[t.dataset.aksi]; if (f) { if (t.tagName === 'BUTTON' && t.type !== 'submit') e.preventDefault(); f(t, e); }
});
Aksi.tutup = tutupModal;
Aksi.ulang = function () { Router.tampil(); };
Aksi.ciut = function () { var b = $('.bingkai'); b.classList.toggle('ciutkan'); if (b.classList.contains('ciutkan')) localStorage.setItem('tt_ciut', '1'); else localStorage.removeItem('tt_ciut'); };
Aksi.keluar = function () { Sesi.akhiri('Anda sudah keluar.'); };
Aksi.notif = function () { var n = Sesi.boot.notif; modal('Notifikasi', n.length ? '<div class="daftar-ep">' + n.map(function (x) { return '<a href="' + h(x.ke) + '"><span></span><span>' + h(x.teks) + '</span></a>'; }).join('') + '</div>' : '<p class="kosong">Belum ada notifikasi.</p>'); };
/* pencarian dari data yang sudah dimuat */
document.addEventListener('input', function (e) {
  if (e.target.id !== 'qcari') return;
  var q = e.target.value.trim().toLowerCase(), box = $('.hasilcari'), hasil = [], sudah = {};
  if (q.length < 2) { box.hidden = true; return; }
  var tambah = function (judul, sub, ke) { if (!sudah[ke + judul] && String(judul).toLowerCase().indexOf(q) > -1) { sudah[ke + judul] = 1; hasil.push('<a href="' + h(ke) + '">' + h(judul) + '<small>' + h(sub) + '</small></a>'); } };
  Object.keys(Data.c).forEach(function (k) {
    var a = k.split('|')[0], d = Data.c[k].d; if (!d) return;
    if (a === 'dash.data') { d.paket.forEach(function (p) { tambah(p.nama, 'Paket', '#/episode?paket=' + p.id); }); d.pelajaran.forEach(function (p) { tambah(p.judul, 'Episode · ' + p.sub, '#/episode?id=' + p.id); }); }
    if (a === 'dokumen.list') d.forEach(function (x) { tambah(x.judul, 'Dokumen · ' + x.paket, '#/dokumen?id=' + x.id); });
    if (a === 'tes.list') d.tes.forEach(function (x) { tambah(x.judul, 'Tes · ' + x.paket, '#/tes'); });
    if (a === 'murid.data') d.murid.forEach(function (x) { tambah(x.nama, 'Murid', '#/paket?tab=murid'); });
    if (a === 'tagihan.list') d.tagihan.forEach(function (x) { tambah(x.nama + (x.murid ? ' — ' + x.murid : ''), 'Tagihan', '#/tagihan'); });
  });
  box.innerHTML = hasil.slice(0, 8).join('') || '<a>Tidak ditemukan<small>Buka menu terkait untuk memuat datanya.</small></a>'; box.hidden = false;
});
