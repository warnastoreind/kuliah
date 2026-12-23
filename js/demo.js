/* demo.js — DIRAKIT OTOMATIS (alat/rakit.py): adaptor mode demo + logika backend yang sama persis. */
(function () {
var mem = null, KUNCI = 'tt_demo_v1', berkas = {}, props = {};
var DB = {
  all: function (t) { return mem[t] || (mem[t] = []); },
  get: function (t, id) { return this.all(t).filter(function (r) { return r.id === id; })[0] || null; },
  insert: function (t, rows) { var a = this.all(t); rows.forEach(function (r) { a.push(r); }); },
  update: function (t, id, patch) { Object.assign(this.get(t, id), patch); }
};
function jkt() { return new Date(Date.now() + 7 * 3600e3).toISOString(); }
function hash(s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { a = (a * 33) ^ s.charCodeAt(i); b = (b * 31) ^ s.charCodeAt(i); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
var ENV = {
  now: function () { return Date.now(); }, hari: function () { return jkt().slice(0, 10); }, waktu: function () { return jkt().slice(0, 16).replace('T', ' '); },
  uuid: function () { return Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2); },
  b64: function (s) { return btoa(unescape(encodeURIComponent(s))); }, unb64: function (s) { return decodeURIComponent(escape(atob(s))); },
  hmac: function (s) { return hash('demo|' + s) + hash(s + '|demo'); }, hashSandi: function (s, t) { return hash(s + t); },
  prop: function (k) { return props[k] || ''; }, setProp: function (k, v) { props[k] = v; },
  kunci: function (fn) { var salin = JSON.stringify(mem); try { var r = fn(); simpan(); return r; } catch (e) { mem = JSON.parse(salin); throw e; } },
  log: function (s) { console.error(s); }, adaAntrean: function () { }, verifikasiGoogle: function () { return null; },
  simpanBerkas: function (f, n, mime, b64) { var id = 'demo-' + ENV.uuid().slice(0, 12); berkas[id] = { mime: mime, url: 'data:' + mime + ';base64,' + b64 }; return id; },
  bacaBerkas: function (id) { if (!berkas[id]) throw galat('NOT_FOUND', 'Berkas contoh tidak tersedia di mode demo.'); return berkas[id]; },
  urlPratinjau: function (id) { return /^demo-/.test(id) ? '' : 'https://drive.google.com/file/d/' + id + '/preview'; },
  bagikan: function () { }, kirimEmail: function () { return { ok: true }; }, kirimWA: function () { return { ok: true }; }
};
/* L1_Inti.gs — inti logika murni: registry aksi, RBAC, token sesi, util, data dasar.
 * Berkas L*.gs dipakai APA ADANYA oleh server (GAS), mode demo (peramban), dan uji Node.
 * Akses layanan luar HANYA lewat objek ENV dan DB (adaptor ada di Kode.gs / demo.js). */
var TT = typeof TT !== 'undefined' ? TT : { A: {} };

var SKEMA = {
  Pengguna: 'id,nama,email,peran,status_aktif',
  Murid: 'id,nama,email,jenjang,target_ujian,guru_id,paket_ids,beasiswa_persen,status_aktif,tanggal_daftar',
  Guru: 'id,nama,email,status_aktif',
  Paket: 'id,nama_paket,jenjang,mapel,warna,jumlah_modul,harga_bulanan,kunci_urutan,status_aktif',
  Modul: 'id,paket_id,judul,urutan',
  Episode: 'id,modul_id,judul,durasi_menit,urutan,video_file_id,video_url,guru_id,rangkuman,status_publish',
  Dokumen: 'id,episode_id,judul,jenis,drive_file_id,versi,tanggal_upload',
  Soal: 'id,topic_tag,tipe,teks_soal,opsi_json,kunci_jawaban,pembahasan,bobot,guru_id,aktif',
  Tes: 'id,paket_id,judul,durasi_menit,daftar_soal_ids,status_publish,dibuat',
  Hasil_Tes: 'id,murid_id,tes_id,skor,tanggal,status,mulai,detail_jawaban_json',
  Progres_Video: 'id,murid_id,episode_id,detik_terakhir,selesai,diperbarui',
  Catatan_Video: 'id,murid_id,episode_id,detik,teks,aktif',
  Catatan_Sesi: 'id,murid_id,guru_id,tanggal,mapel,sikap,kecepatan,status_PR,catatan_guru',
  Jadwal: 'id,murid_id,guru_id,waktu,durasi_menit,topik,status',
  Ortu: 'id,nama,murid_id,email,status_aktif',
  Tagihan: 'id,murid_id,periode,jenis,nama,nominal,potongan,total,jatuh_tempo,status,tanggal_terbit,keterangan',
  Pembayaran: 'id,tagihan_id,murid_id,tanggal_bayar,nominal,metode,bukti_drive_file_id,status_verifikasi,diverifikasi_oleh,tanggal_verifikasi,grup_bayar,no_kwitansi,catatan',
  Kontak_Notifikasi: 'id,nama,peran,nomor_wa,email,setuju_wa,setuju_email',
  Antrian_Notif: 'id,kanal,tujuan,nama,subjek,pesan,jenis_pesan,kunci,status,percobaan,dibuat,dikirim',
  Log_Notifikasi: 'id,tujuan,kanal,jenis_pesan,status_kirim,tanggal_kirim',
  Log_Audit: 'id,waktu,pengguna,peran,aksi,rincian',
  Pengaturan: 'id,nilai'
};

var STAF = 'operator owner', AJAR = 'operator owner guru', SEMUA = 'operator owner guru murid ortu';

function A(nama, roles, tulis, fn) { TT.A[nama] = { roles: roles === 'publik' ? null : roles.split(' '), publik: roles === 'publik', tulis: !!tulis, fn: fn }; }
function galat(code, message) { var e = new Error(message); e.code = code; return e; }
function wajib(c, m) { if (!c) throw galat('VALIDATION', m); }
function boleh(c, m) { if (!c) throw galat('FORBIDDEN', m || 'Anda tidak punya akses ke data ini.'); }
function ada(row, apa) { if (!row) throw galat('NOT_FOUND', (apa || 'Data') + ' tidak ditemukan.'); return row; }
function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
function teks(v, maks) { return String(v === undefined || v === null ? '' : v).trim().slice(0, maks || 2000); }
function ya(v) { return v === true || v === 'Y'; }
function daftar(v) { return String(v || '').split(',').map(function (s) { return s.trim(); }).filter(String); }
function json(v, def) { try { return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function surel(v) { return String(v || '').trim().toLowerCase(); }
function urut(arr, f) { return arr.slice().sort(function (a, b) { var x = f(a), y = f(b); return x < y ? -1 : x > y ? 1 : 0; }); }
function peta(t) { var m = {}; DB.all(t).forEach(function (r) { m[r.id] = r; }); return m; }
function idBaru(p) { return p + '-' + ENV.uuid().replace(/-/g, '').slice(0, 10); }
function tambah(t, o) { if (!o.id) o.id = idBaru(t.slice(0, 3).toUpperCase()); DB.insert(t, [o]); return o; }
function simpanBaris(t, id, data) { if (id) { ada(DB.get(t, id)); DB.update(t, id, data); return DB.get(t, id); } return tambah(t, data); }
function hariPlus(tgl, n) { var d = new Date(tgl + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function rupiah(n) { return 'Rp ' + String(Math.round(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function audit(u, aksi, rincian) { tambah('Log_Audit', { waktu: ENV.waktu(), pengguna: u.nama, peran: u.peran, aksi: aksi, rincian: teks(rincian, 300) }); }

/* ---------- pengaturan (tab Pengaturan: id = kunci) */
var BAWAAN = {
  nama_bimbel: 'TutorTrack', rekening_bank: 'BCA', rekening_nomor: '0000000000', rekening_nama: 'Nama Pemilik Rekening',
  app_url: '', tagihan_otomatis: 'Y', tagihan_tanggal_terbit: '1', tagihan_jatuh_tempo: '10',
  notif_email: 'Y', notif_wa: 'T', pengingat_h3: 'Y', pengingat_h0: 'Y', laporan_mingguan: 'T',
  tpl_tagihan: 'Halo {nama}, tagihan {tagihan} sebesar {jumlah} sudah terbit. Jatuh tempo {jatuhTempo}. — {bimbel}',
  tpl_pengingat: 'Halo {nama}, pengingat: {tagihan} sebesar {jumlah} jatuh tempo {jatuhTempo}. Abaikan bila sudah membayar. — {bimbel}',
  tpl_lunas: 'Halo {nama}, pembayaran {tagihan} sebesar {jumlah} sudah kami terima. Kwitansi {kwitansi} tersedia di aplikasi. — {bimbel}',
  tpl_tolak: 'Halo {nama}, bukti bayar {tagihan} belum dapat diterima: {catatan}. Mohon unggah ulang. — {bimbel}'
};
function setelan(k) { var r = DB.get('Pengaturan', k); return r && r.nilai !== '' ? String(r.nilai) : (BAWAAN[k] || ''); }
function setSetelan(k, v) { if (DB.get('Pengaturan', k)) DB.update('Pengaturan', k, { nilai: v }); else DB.insert('Pengaturan', [{ id: k, nilai: v }]); }

/* ---------- akun & sesi */
function akunDariEmail(email) {
  email = surel(email); if (!email) return null;
  var cari = function (t) { return DB.all(t).filter(function (r) { return surel(r.email) === email && ya(r.status_aktif); }); };
  var p = cari('Pengguna')[0]; if (p) return { id: p.id, peran: p.peran, nama: p.nama, email: email };
  var g = cari('Guru')[0]; if (g) return { id: g.id, peran: 'guru', nama: g.nama, email: email };
  var m = cari('Murid')[0]; if (m) return { id: m.id, peran: 'murid', nama: m.nama, email: email };
  var o = cari('Ortu'); if (o.length) return { id: o[0].id, peran: 'ortu', nama: o[0].nama || 'Orang Tua', email: email };
  return null;
}
var SESI_MS = 12 * 3600 * 1000;
function buatToken(u) {
  var body = ENV.b64(JSON.stringify({ e: u.email, d: u.peran === 'operator' && u.id === 'darurat' ? 1 : 0, i: ENV.now(), x: ENV.now() + SESI_MS }));
  return body + '.' + ENV.hmac(body);
}
function samaAman(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
/* Peran dibaca ulang dari data setiap permintaan, sehingga akun yang dinonaktifkan langsung tertolak. */
TT.verifikasiToken = function (t, sesi) {
  try {
    var x = String(t || '').split('.'); if (x.length !== 2 || !samaAman(ENV.hmac(x[0]), x[1])) return null;
    var p = JSON.parse(ENV.unb64(x[0])); if (!p.x || p.x < ENV.now()) return null;
    var u = p.d ? { id: 'darurat', peran: 'operator', nama: 'Akses Darurat', email: p.e } : akunDariEmail(p.e);
    if (u && sesi && p.x - ENV.now() < SESI_MS / 2) sesi.tokenBaru = buatToken(u);
    return u;
  } catch (e) { return null; }
};

/* ---------- lingkup data per peran */
function muridTerlihat(u) {
  if (u.peran === 'operator' || u.peran === 'owner') return DB.all('Murid');
  if (u.peran === 'guru') return DB.all('Murid').filter(function (m) { return m.guru_id === u.id; });
  if (u.peran === 'murid') return [DB.get('Murid', u.id)].filter(Boolean);
  var ids = DB.all('Ortu').filter(function (o) { return surel(o.email) === u.email && ya(o.status_aktif); }).map(function (o) { return o.murid_id; });
  return ids.map(function (i) { return DB.get('Murid', i); }).filter(Boolean);
}
function idTerlihat(u) { var s = {}; muridTerlihat(u).forEach(function (m) { s[m.id] = 1; }); return s; }
/* Murid yang sedang dibuka (ortu dengan >1 anak / staf memilih) */
function muridPilihan(u, id) {
  var l = muridTerlihat(u);
  if (id) { var m = l.filter(function (x) { return x.id === id; })[0]; boleh(m); return m; }
  return l[0] || null;
}

/* ---------- eksekusi aksi */
TT.handle = function (req) {
  try {
    var a = TT.A[req.action]; if (!a) throw galat('NOT_FOUND', 'Aksi tidak dikenal.');
    var u = null, sesi = {};
    if (!a.publik) {
      u = TT.verifikasiToken(req.token, sesi);
      if (!u) throw galat('AUTH_REQUIRED', 'Sesi berakhir. Silakan masuk lagi.');
      boleh(a.roles.indexOf(u.peran) > -1, 'Peran Anda tidak diizinkan untuk fitur ini.');
    }
    var p = req.payload || {};
    var jalan = function () { return a.fn(u, p); };
    var data = a.tulis ? ENV.kunci(jalan) : jalan();
    var res = { ok: true, data: data === undefined ? null : data };
    if (sesi.tokenBaru) res.tokenBaru = sesi.tokenBaru;
    return res;
  } catch (e) {
    if (!e.code) ENV.log('ERROR ' + req.action + ': ' + e.message + (e.stack ? '\n' + e.stack : ''));
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan di server.' } };
  }
};

/* ---------- autentikasi */
function menuPeran(peran) {
  var m = { operator: 'dasbor paket tes catatan tagihan dokumen bantuan pengaturan', owner: 'dasbor paket tes catatan tagihan dokumen bantuan pengaturan',
    guru: 'dasbor paket tes catatan dokumen bantuan pengaturan', murid: 'dasbor paket tes tagihan dokumen bantuan pengaturan',
    ortu: 'dasbor hasil catatan tagihan bantuan pengaturan' };
  return m[peran].split(' ');
}
function profil(u) { return { id: u.id, nama: u.nama, email: u.email, peran: u.peran, username: '@' + String(u.email).split('@')[0] }; }
function masuk(u) { audit(u, 'masuk', 'Masuk ke aplikasi'); return { token: buatToken(u), me: profil(u) }; }

A('auth.config', 'publik', false, function () { return { googleClientId: ENV.prop('GOOGLE_CLIENT_ID'), bimbel: setelan('nama_bimbel') }; });
A('auth.google', 'publik', true, function (u, p) {
  var g = ENV.verifikasiGoogle(p.idToken); wajib(g, 'Token Google tidak valid.');
  var a = akunDariEmail(g.email); boleh(a, 'Email ' + g.email + ' belum terdaftar. Hubungi admin bimbel.');
  return masuk(a);
});
A('auth.darurat', 'publik', true, function (u, p) {
  var sampai = num(ENV.prop('DARURAT_KUNCI_SAMPAI'));
  boleh(sampai < ENV.now(), 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.');
  var cocok = teks(p.user, 60) === ENV.prop('EMERGENCY_USER') && ENV.prop('EMERGENCY_PASS_HASH') !== '' &&
    samaAman(ENV.hashSandi(String(p.sandi || ''), ENV.prop('EMERGENCY_SALT')), ENV.prop('EMERGENCY_PASS_HASH'));
  if (!cocok) {
    var n = num(ENV.prop('DARURAT_GAGAL')) + 1;
    ENV.setProp('DARURAT_GAGAL', n >= 5 ? '0' : String(n));
    if (n >= 5) ENV.setProp('DARURAT_KUNCI_SAMPAI', String(ENV.now() + 900000));
    return { gagal: true };
  }
  ENV.setProp('DARURAT_GAGAL', '0');
  return masuk({ id: 'darurat', peran: 'operator', nama: 'Akses Darurat', email: 'darurat@local' });
});

A('auth.boot', SEMUA, false, function (u) {
  var lihat = idTerlihat(u), notif = [], hari = ENV.hari();
  if (u.peran === 'operator' || u.peran === 'owner') {
    var antre = bayarAntre().length;
    if (antre) notif.push({ teks: antre + ' bukti bayar menunggu verifikasi', ke: '#/tagihan?tab=verifikasi' });
  }
  if (u.peran === 'murid' || u.peran === 'ortu') {
    DB.all('Tagihan').forEach(function (t) {
      if (lihat[t.murid_id] && t.status === 'belum bayar' && t.jatuh_tempo <= hariPlus(hari, 7))
        notif.push({ teks: t.nama + ' · ' + rupiah(t.total) + (t.jatuh_tempo < hari ? ' (terlambat)' : ' jatuh tempo ' + t.jatuh_tempo), ke: '#/tagihan' });
    });
  }
  if (u.peran === 'guru') {
    var esai = DB.all('Hasil_Tes').filter(function (h) { return h.status === 'menunggu nilai' && lihat[h.murid_id]; }).length;
    if (esai) notif.push({ teks: esai + ' jawaban esai menunggu dinilai', ke: '#/tes' });
  }
  return { me: profil(u), menu: menuPeran(u.peran), bimbel: setelan('nama_bimbel'), notif: notif,
    anak: u.peran === 'ortu' ? muridTerlihat(u).map(function (m) { return { id: m.id, nama: m.nama }; }) : [] };
});

/* L2_Akademik.gs — dasbor, paket/episode, dokumen, tes, analitik, catatan sesi. */

/* Indeks materi: paket → modul → episode terbit, plus progres satu murid */
function pohon(muridId, termasukDraf) {
  var modul = urut(DB.all('Modul'), function (m) { return num(m.urutan); });
  var eps = urut(DB.all('Episode'), function (e) { return num(e.urutan); });
  var prog = {};
  if (muridId) DB.all('Progres_Video').forEach(function (p) { if (p.murid_id === muridId) prog[p.episode_id] = p; });
  var perModul = {};
  eps.forEach(function (e) { if (termasukDraf || ya(e.status_publish)) (perModul[e.modul_id] = perModul[e.modul_id] || []).push(e); });
  var perPaket = {};
  modul.forEach(function (m) { (perPaket[m.paket_id] = perPaket[m.paket_id] || []).push({ m: m, eps: perModul[m.id] || [] }); });
  return { perPaket: perPaket, prog: prog };
}
function ratakan(t, paketId) { var out = []; (t.perPaket[paketId] || []).forEach(function (x) { x.eps.forEach(function (e) { out.push(e); }); }); return out; }
function inisial(n) { var k = String(n || '?').trim().split(/\s+/); return (k[0][0] + (k.length > 1 ? k[k.length - 1][0] : '')).toUpperCase(); }
function paketMurid(m) { var ids = daftar(m && m.paket_ids); return DB.all('Paket').filter(function (p) { return ids.indexOf(p.id) > -1; }); }
function paketTerlihat(u, murid) {
  if (u.peran === 'murid') return paketMurid(murid);
  return DB.all('Paket').filter(function (p) { return ya(p.status_aktif); });
}
function episodeKePaket(e) { var m = DB.get('Modul', e.modul_id); return m ? DB.get('Paket', m.paket_id) : null; }
/* Hak akses episode: staf/guru bebas, murid hanya paketnya dan yang terbit */
function cekEpisode(u, e) {
  ada(e, 'Episode'); boleh(u.peran !== 'ortu', 'Orang tua tidak memiliki akses ke materi.');
  var pk = episodeKePaket(e); ada(pk, 'Paket');
  if (u.peran === 'murid') boleh(ya(e.status_publish) && daftar(DB.get('Murid', u.id).paket_ids).indexOf(pk.id) > -1, 'Episode ini tidak termasuk paket Anda.');
  return pk;
}
function kartuPaket(pk, t) {
  var eps = ratakan(t, pk.id), selesai = eps.filter(function (e) { return t.prog[e.id] && ya(t.prog[e.id].selesai); }).length;
  var lanjut = null, terakhir = '';
  eps.forEach(function (e) { var p = t.prog[e.id]; if (p && !ya(p.selesai) && p.diperbarui > terakhir) { terakhir = p.diperbarui; lanjut = e; } });
  if (!lanjut) lanjut = eps.filter(function (e) { return !(t.prog[e.id] && ya(t.prog[e.id].selesai)); })[0] || eps[0];
  var peserta = DB.all('Murid').filter(function (m) { return ya(m.status_aktif) && daftar(m.paket_ids).indexOf(pk.id) > -1; });
  return { id: pk.id, nama: pk.nama_paket, mapel: pk.mapel, warna: pk.warna, jenjang: pk.jenjang, total: eps.length, selesai: selesai,
    lanjut: lanjut ? lanjut.id : '', peserta: peserta.slice(0, 3).map(function (m) { return inisial(m.nama); }), lebih: Math.max(0, peserta.length - 3) };
}

A('dash.data', SEMUA, false, function (u, p) {
  var murid = muridPilihan(u, u.peran === 'murid' || u.peran === 'ortu' ? p.muridId : null);
  var mode = u.peran === 'murid' || u.peran === 'ortu' ? 'belajar' : 'kelola';
  var t = pohon(mode === 'belajar' && murid ? murid.id : null);
  var paket = u.peran === 'ortu' ? paketMurid(murid) : paketTerlihat(u, murid);
  var guru = peta('Guru'), lihat = idTerlihat(u), hari = ENV.hari(), mu = peta('Murid');
  var pelajaran = [];
  paket.forEach(function (pk) {
    var n = 0;
    ratakan(t, pk.id).forEach(function (e, i) {
      if (n >= 2 || (t.prog[e.id] && ya(t.prog[e.id].selesai))) return; n++;
      pelajaran.push({ id: e.id, no: i + 1, judul: e.judul, sub: pk.nama_paket, guru: (guru[e.guru_id] || {}).nama || '-', durasi: num(e.durasi_menit) });
    });
  });
  var sesi = urut(DB.all('Jadwal').filter(function (j) { return j.status !== 'batal' && (u.peran === 'guru' ? j.guru_id === u.id : lihat[j.murid_id]) && j.waktu.slice(0, 10) >= hari; }), function (j) { return j.waktu; })
    .slice(0, 5).map(function (j) { return { id: j.id, waktu: j.waktu, topik: j.topik, durasi: num(j.durasi_menit), guru: (guru[j.guru_id] || {}).nama || '-', murid: (mu[j.murid_id] || {}).nama || '-' }; });
  var out = { mode: mode, paket: paket.map(function (pk) { return kartuPaket(pk, t); }), pelajaran: pelajaran.slice(0, 5), sesi: sesi, murid: murid ? { id: murid.id, nama: murid.nama } : null };
  if (mode === 'belajar' && murid) {
    var dikerjakan = {}; DB.all('Hasil_Tes').forEach(function (h) { if (h.murid_id === murid.id && h.status !== 'berjalan') dikerjakan[h.tes_id] = 1; });
    var promo = urut(DB.all('Tes').filter(function (x) { return ya(x.status_publish) && !dikerjakan[x.id] && daftar(murid.paket_ids).indexOf(x.paket_id) > -1; }), function (x) { return x.dibuat; }).pop();
    if (promo) { var pk2 = DB.get('Paket', promo.paket_id) || {}; var ik = DB.all('Murid').filter(function (m) { return daftar(m.paket_ids).indexOf(promo.paket_id) > -1; });
      out.promo = { id: promo.id, judul: promo.judul, label: pk2.mapel || 'Tes', peserta: ik.slice(0, 3).map(function (m) { return inisial(m.nama); }), lebih: Math.max(0, ik.length - 3) }; }
    out.pr = DB.all('Catatan_Sesi').filter(function (c) { return c.murid_id === murid.id && c.status_PR === 'Belum'; }).map(function (c) { return { tanggal: c.tanggal, mapel: c.mapel }; });
    out.tagihan = urut(DB.all('Tagihan').filter(function (x) { return x.murid_id === murid.id && x.status === 'belum bayar'; }), function (x) { return x.jatuh_tempo; })
      .slice(0, 2).map(function (x) { return { nama: x.nama, total: num(x.total), tempo: x.jatuh_tempo }; });
  } else {
    out.ringkas = { murid: muridTerlihat(u).filter(function (m) { return ya(m.status_aktif); }).length,
      esai: DB.all('Hasil_Tes').filter(function (h) { return h.status === 'menunggu nilai' && lihat[h.murid_id]; }).length };
    if (u.peran !== 'guru') {
      out.ringkas.verifikasi = bayarAntre().length;
      out.ringkas.terlambat = DB.all('Tagihan').filter(function (x) { return x.status === 'belum bayar' && x.jatuh_tempo < hari; }).length;
      out.ringkas.masuk = DB.all('Pembayaran').filter(function (x) { return x.status_verifikasi === 'diterima' && String(x.tanggal_verifikasi).slice(0, 7) === hari.slice(0, 7); }).reduce(function (s, x) { return s + num(x.nominal); }, 0);
    }
  }
  return out;
});

A('paket.list', SEMUA, false, function (u, p) {
  boleh(u.peran !== 'ortu');
  var murid = u.peran === 'murid' ? DB.get('Murid', u.id) : null, t = pohon(murid ? murid.id : null);
  return paketTerlihat(u, murid).map(function (pk) { return kartuPaket(pk, t); });
});

/* Data pemutar: episode terpilih + daftar modul + dokumen + catatan pribadi */
A('episode.get', AJAR + ' murid', false, function (u, p) {
  var e = DB.get('Episode', p.id), muridId = u.peran === 'murid' ? u.id : null;
  if (!e && p.paketId) { var t0 = pohon(muridId, u.peran !== 'murid'); var l = ratakan(t0, p.paketId); e = l.filter(function (x) { return !(t0.prog[x.id] && ya(t0.prog[x.id].selesai)); })[0] || l[0]; }
  var pk = cekEpisode(u, e), t = pohon(muridId, u.peran !== 'murid'), semua = ratakan(t, pk.id);
  var terkunci = {}, boleh_ = true;
  semua.forEach(function (x) { if (u.peran === 'murid' && ya(pk.kunci_urutan) && !boleh_) terkunci[x.id] = true; if (!(t.prog[x.id] && ya(t.prog[x.id].selesai))) boleh_ = false; });
  if (terkunci[e.id]) throw galat('FORBIDDEN', 'Selesaikan episode sebelumnya terlebih dahulu.');
  var grup = (t.perPaket[pk.id] || []).filter(function (x) { return x.m.id === e.modul_id; })[0];
  var pr = t.prog[e.id] || {};
  return {
    paket: { id: pk.id, nama: pk.nama_paket, jenjang: pk.jenjang, mapel: pk.mapel },
    modul: { judul: grup.m.judul, selesai: grup.eps.filter(function (x) { return t.prog[x.id] && ya(t.prog[x.id].selesai); }).length, total: grup.eps.length },
    modulLain: (t.perPaket[pk.id] || []).map(function (x) { return { judul: x.m.judul, pertama: x.eps[0] ? x.eps[0].id : '', aktif: x.m.id === e.modul_id }; }),
    daftar: grup.eps.map(function (x) { return { id: x.id, judul: x.judul, durasi: num(x.durasi_menit), selesai: !!(t.prog[x.id] && ya(t.prog[x.id].selesai)), terkunci: !!terkunci[x.id] }; }),
    ep: { id: e.id, no: semua.indexOf(e) + 1, judul: e.judul, durasi: num(e.durasi_menit), rangkuman: e.rangkuman,
      embed: e.video_file_id ? ENV.urlPratinjau(e.video_file_id) : '', video: e.video_url || '', detik: num(pr.detik_terakhir), selesai: ya(pr.selesai) },
    dokumen: dokumenTerbaru().filter(function (d) { return d.episode_id === e.id; }).map(ringkasDok),
    catatan: urut(DB.all('Catatan_Video').filter(function (c) { return c.murid_id === u.id && c.episode_id === e.id && ya(c.aktif); }), function (c) { return num(c.detik); })
      .map(function (c) { return { id: c.id, detik: num(c.detik), teks: c.teks }; })
  };
});
function tulisProgres(muridId, epId, patch) {
  var id = muridId + '|' + epId; patch.diperbarui = ENV.waktu();
  if (DB.get('Progres_Video', id)) DB.update('Progres_Video', id, patch);
  else DB.insert('Progres_Video', [Object.assign({ id: id, murid_id: muridId, episode_id: epId, detik_terakhir: 0, selesai: 'T' }, patch)]);
}
A('video.posisi', 'murid', true, function (u, p) { cekEpisode(u, DB.get('Episode', p.id)); tulisProgres(u.id, p.id, { detik_terakhir: Math.max(0, Math.round(num(p.detik))) }); return true; });
A('video.selesai', 'murid', true, function (u, p) { cekEpisode(u, DB.get('Episode', p.id)); tulisProgres(u.id, p.id, { selesai: p.selesai ? 'Y' : 'T' }); return true; });
A('catatanVideo.tambah', AJAR + ' murid', true, function (u, p) {
  cekEpisode(u, DB.get('Episode', p.id)); wajib(teks(p.teks), 'Catatan masih kosong.');
  return tambah('Catatan_Video', { murid_id: u.id, episode_id: p.id, detik: Math.max(0, Math.round(num(p.detik))), teks: teks(p.teks, 500), aktif: 'Y' }).id;
});
A('catatanVideo.hapus', AJAR + ' murid', true, function (u, p) { var c = ada(DB.get('Catatan_Video', p.id)); boleh(c.murid_id === u.id); DB.update('Catatan_Video', c.id, { aktif: 'T' }); return true; });

/* ---------- dokumen: hanya versi terbaru per (episode, judul) */
function dokumenTerbaru() {
  var m = {}; DB.all('Dokumen').forEach(function (d) { var k = d.episode_id + '|' + d.judul; if (!m[k] || num(d.versi) > num(m[k].versi)) m[k] = d; });
  return Object.keys(m).map(function (k) { return m[k]; });
}
function ringkasDok(d) { return { id: d.id, judul: d.judul, jenis: d.jenis || 'PDF', versi: num(d.versi), tanggal: d.tanggal_upload, url: d.drive_file_id ? ENV.urlPratinjau(d.drive_file_id) : '' }; }
A('dokumen.list', AJAR + ' murid', false, function (u) {
  var eps = peta('Episode'), mo = peta('Modul'), pk = peta('Paket');
  var milik = u.peran === 'murid' ? daftar(DB.get('Murid', u.id).paket_ids) : null;
  return urut(dokumenTerbaru(), function (d) { return d.judul; }).reduce(function (out, d) {
    var e = eps[d.episode_id]; if (!e) return out; var p = pk[(mo[e.modul_id] || {}).paket_id];
    if (!p || (milik && (milik.indexOf(p.id) < 0 || !ya(e.status_publish)))) return out;
    var r = ringkasDok(d); r.episode = e.judul; r.paket = p.nama_paket; r.mapel = p.mapel; r.rangkuman = e.rangkuman; out.push(r); return out;
  }, []);
});

/* ---------- tes */
function soalTes(tes) { return daftar(tes.daftar_soal_ids).map(function (i) { return DB.get('Soal', i); }).filter(Boolean); }
function cekTes(u, id) {
  var tes = ada(DB.get('Tes', id), 'Tes');
  if (u.peran === 'murid') boleh(ya(tes.status_publish) && daftar(DB.get('Murid', u.id).paket_ids).indexOf(tes.paket_id) > -1, 'Tes ini tidak termasuk paket Anda.');
  return tes;
}
A('tes.list', SEMUA, false, function (u) {
  var pk = peta('Paket'), mu = peta('Murid'), lihat = idTerlihat(u);
  var hasil = DB.all('Hasil_Tes').filter(function (h) { return lihat[h.murid_id] && h.status !== 'berjalan'; });
  var tes = DB.all('Tes').filter(function (t) {
    if (u.peran === 'murid') return ya(t.status_publish) && daftar(mu[u.id].paket_ids).indexOf(t.paket_id) > -1;
    return u.peran !== 'ortu';
  });
  return {
    tes: tes.map(function (t) { var h = hasil.filter(function (x) { return x.tes_id === t.id; });
      return { id: t.id, judul: t.judul, paket: (pk[t.paket_id] || {}).nama_paket || '-', paketId: t.paket_id, durasi: num(t.durasi_menit), jumlah: daftar(t.daftar_soal_ids).length, terbit: ya(t.status_publish),
        soalIds: u.peran === 'murid' ? undefined : daftar(t.daftar_soal_ids), dikerjakan: h.length }; }),
    hasil: urut(hasil, function (h) { return h.tanggal; }).reverse().map(function (h) {
      return { id: h.id, tes: (DB.get('Tes', h.tes_id) || {}).judul || '-', murid: (mu[h.murid_id] || {}).nama || '-', skor: num(h.skor), tanggal: h.tanggal, status: h.status }; })
  };
});
/* Mulai (atau lanjutkan) tes. Kunci jawaban tidak pernah dikirim di sini. */
A('tes.mulai', 'murid', true, function (u, p) {
  var tes = cekTes(u, p.id), dur = num(tes.durasi_menit);
  var h = DB.all('Hasil_Tes').filter(function (x) { return x.murid_id === u.id && x.tes_id === tes.id && x.status === 'berjalan'; })[0];
  if (h && dur && ENV.now() > num(h.mulai) + (dur * 60 + 30) * 1000) { DB.update('Hasil_Tes', h.id, { status: 'kedaluwarsa', skor: 0, tanggal: ENV.waktu() }); h = null; }
  if (!h) h = tambah('Hasil_Tes', { murid_id: u.id, tes_id: tes.id, skor: 0, tanggal: ENV.waktu(), status: 'berjalan', mulai: ENV.now(), detail_jawaban_json: '' });
  return { hasilId: h.id, judul: tes.judul, sisaDetik: dur ? Math.max(0, Math.round((num(h.mulai) + dur * 60000 - ENV.now()) / 1000)) : 0,
    soal: soalTes(tes).map(function (s) { return { id: s.id, tag: s.topic_tag, tipe: s.tipe, teks: s.teks_soal, opsi: json(s.opsi_json, []), bobot: num(s.bobot) }; }) };
});
function normal(v) { return String(v || '').toLowerCase().replace(/\s+/g, '').replace(/,/g, '.'); }
/* Skor = poin diperoleh / total bobot × 100 */
function hitungSkor(detail) {
  var total = 0, dapat = 0; detail.forEach(function (d) { total += d.bobot; dapat += d.poin || 0; });
  return total ? Math.round(dapat / total * 1000) / 10 : 0;
}
A('tes.kirim', 'murid', true, function (u, p) {
  var h = ada(DB.get('Hasil_Tes', p.hasilId), 'Sesi tes'); boleh(h.murid_id === u.id);
  wajib(h.status === 'berjalan', 'Tes ini sudah dikumpulkan.');
  var tes = cekTes(u, h.tes_id), dur = num(tes.durasi_menit), telat = dur && ENV.now() > num(h.mulai) + (dur * 60 + 90) * 1000;
  var jw = telat ? {} : (p.jawaban || {}), foto = telat ? {} : (p.foto || {}), esai = false;
  var detail = soalTes(tes).map(function (s) {
    var d = { soalId: s.id, tag: s.topic_tag, tipe: s.tipe, bobot: num(s.bobot), jawaban: teks(jw[s.id], 4000), poin: 0 };
    if (s.tipe === 'esai') { d.poin = null; esai = true; if (foto[s.id]) d.foto = simpanBerkas('bukti', 'esai-' + h.id + '-' + s.id, foto[s.id], u.email); }
    else { var kunci = String(s.kunci_jawaban).split('|').map(normal); d.benar = d.jawaban !== '' && kunci.indexOf(normal(d.jawaban)) > -1; d.poin = d.benar ? d.bobot : 0; }
    return d;
  });
  DB.update('Hasil_Tes', h.id, { detail_jawaban_json: JSON.stringify(detail), skor: hitungSkor(detail), status: esai ? 'menunggu nilai' : 'selesai', tanggal: ENV.waktu() });
  return { hasilId: h.id, telat: !!telat };
});
A('tes.hasil', SEMUA, false, function (u, p) {
  var h = ada(DB.get('Hasil_Tes', p.id), 'Hasil'); boleh(idTerlihat(u)[h.murid_id]); wajib(h.status !== 'berjalan', 'Tes belum dikumpulkan.');
  var tes = DB.get('Tes', h.tes_id) || {};
  return { id: h.id, judul: tes.judul, murid: (DB.get('Murid', h.murid_id) || {}).nama, skor: num(h.skor), status: h.status, tanggal: h.tanggal,
    detail: json(h.detail_jawaban_json, []).map(function (d) { var s = DB.get('Soal', d.soalId) || {};
      d.teks = s.teks_soal; d.opsi = json(s.opsi_json, []); d.kunci = s.kunci_jawaban; d.pembahasan = s.pembahasan; d.adaFoto = !!d.foto; delete d.foto; return d; }) };
});
A('tes.foto', SEMUA, false, function (u, p) {
  var h = ada(DB.get('Hasil_Tes', p.id)); boleh(idTerlihat(u)[h.murid_id]);
  var d = json(h.detail_jawaban_json, []).filter(function (x) { return x.soalId === p.soalId; })[0]; ada(d && d.foto, 'Foto');
  return ENV.bacaBerkas(d.foto);
});
A('tes.nilai', AJAR, true, function (u, p) {
  var h = ada(DB.get('Hasil_Tes', p.id)); boleh(idTerlihat(u)[h.murid_id]);
  var detail = json(h.detail_jawaban_json, []);
  detail.forEach(function (d) { if (d.tipe === 'esai' && p.nilai && p.nilai[d.soalId] !== undefined) d.poin = Math.min(d.bobot, Math.max(0, num(p.nilai[d.soalId]))); });
  var sisa = detail.some(function (d) { return d.poin === null; });
  DB.update('Hasil_Tes', h.id, { detail_jawaban_json: JSON.stringify(detail), skor: hitungSkor(detail), status: sisa ? 'menunggu nilai' : 'selesai' });
  return true;
});

/* ---------- analitik */
A('analitik.get', SEMUA, false, function (u, p) {
  var murid = muridPilihan(u, p.muridId);
  var pilihan = muridTerlihat(u).map(function (m) { return { id: m.id, nama: m.nama }; });
  if (!murid) return { pilihan: pilihan, kosong: true };
  var hasil = urut(DB.all('Hasil_Tes').filter(function (h) { return h.murid_id === murid.id && h.status === 'selesai'; }), function (h) { return h.tanggal; });
  var topik = {};
  hasil.forEach(function (h) { json(h.detail_jawaban_json, []).forEach(function (d) { var x = topik[d.tag] = topik[d.tag] || { tag: d.tag, dapat: 0, total: 0, n: 0 }; x.dapat += d.poin || 0; x.total += d.bobot; x.n++; }); });
  var lemah = urut(Object.keys(topik).map(function (k) { var x = topik[k]; return { tag: x.tag, akurasi: x.total ? Math.round(x.dapat / x.total * 100) : 0, soal: x.n }; }), function (x) { return x.akurasi; }).slice(0, 4);
  var t = pohon(murid.id), total = 0, selesai = 0, semuaEps = [];
  paketMurid(murid).forEach(function (pk) { ratakan(t, pk.id).forEach(function (e) { total++; semuaEps.push(e); if (t.prog[e.id] && ya(t.prog[e.id].selesai)) selesai++; }); });
  /* saran: episode yang judulnya memuat kata topik lemah, atau tes yang memuat topik itu */
  var tesAda = DB.all('Tes').filter(function (x) { return ya(x.status_publish) && daftar(murid.paket_ids).indexOf(x.paket_id) > -1; });
  lemah.forEach(function (l) {
    var kata = l.tag.split(/\s*-\s*/).pop().toLowerCase();
    var e = semuaEps.filter(function (e) { return (e.judul + ' ' + e.rangkuman).toLowerCase().indexOf(kata) > -1; })[0];
    if (e) l.episode = { id: e.id, judul: e.judul };
    var ts = tesAda.filter(function (x) { return soalTes(x).some(function (s) { return s.topic_tag === l.tag; }); })[0];
    if (ts) l.tes = { id: ts.id, judul: ts.judul, jumlah: daftar(ts.daftar_soal_ids).length, durasi: num(ts.durasi_menit) };
  });
  var skor = hasil.map(function (h) { return num(h.skor); });
  var rata = skor.length ? Math.round(skor.reduce(function (a, b) { return a + b; }, 0) / skor.length * 10) / 10 : null;
  var tren = skor.length > 1 ? Math.round((skor[skor.length - 1] - skor[skor.length - 2]) * 10) / 10 : null;
  return { pilihan: pilihan, murid: { id: murid.id, nama: murid.nama }, rata: rata, jumlahTes: skor.length, tren: tren,
    selesai: selesai, total: total, seri: hasil.slice(-8).map(function (h) { return { skor: num(h.skor), tanggal: String(h.tanggal).slice(0, 10), tes: (DB.get('Tes', h.tes_id) || {}).judul }; }), lemah: lemah };
});

/* ---------- catatan sesi & jadwal */
A('catatan.list', AJAR + ' ortu', false, function (u) {
  var lihat = idTerlihat(u), mu = peta('Murid'), gu = peta('Guru');
  return { catatan: urut(DB.all('Catatan_Sesi').filter(function (c) { return lihat[c.murid_id]; }), function (c) { return c.tanggal; }).reverse().slice(0, 100).map(function (c) {
      return { id: c.id, muridId: c.murid_id, murid: (mu[c.murid_id] || {}).nama, guru: (gu[c.guru_id] || {}).nama || '-', tanggal: c.tanggal, mapel: c.mapel, sikap: c.sikap, kecepatan: c.kecepatan, pr: c.status_PR, catatan: c.catatan_guru }; }),
    murid: muridTerlihat(u).map(function (m) { return { id: m.id, nama: m.nama }; }) };
});
A('catatan.simpan', AJAR, true, function (u, p) {
  boleh(idTerlihat(u)[p.muridId]); wajib(teks(p.catatan), 'Isi catatan guru.');
  var lama = p.id ? ada(DB.get('Catatan_Sesi', p.id)) : null; if (lama) boleh(idTerlihat(u)[lama.murid_id]);
  return simpanBaris('Catatan_Sesi', p.id, { murid_id: p.muridId, guru_id: u.peran === 'guru' ? u.id : DB.get('Murid', p.muridId).guru_id, tanggal: teks(p.tanggal, 16) || ENV.hari(),
    mapel: teks(p.mapel, 40), sikap: teks(p.sikap, 30), kecepatan: teks(p.kecepatan, 30), status_PR: teks(p.pr, 20), catatan_guru: teks(p.catatan) }).id;
});
A('jadwal.simpan', AJAR, true, function (u, p) {
  boleh(idTerlihat(u)[p.muridId]); wajib(/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(teks(p.waktu)), 'Isi tanggal dan jam sesi.');
  return tambah('Jadwal', { murid_id: p.muridId, guru_id: u.peran === 'guru' ? u.id : DB.get('Murid', p.muridId).guru_id, waktu: p.waktu, durasi_menit: num(p.durasi) || 90, topik: teks(p.topik, 120), status: 'terjadwal' }).id;
});

/* L3_Tagihan.gs — tagihan bulanan & sekali bayar, 1 bukti banyak tagihan, verifikasi, kwitansi. */

function hitungTotal(nominal, potongan) { nominal = Math.max(0, Math.round(num(nominal))); potongan = Math.min(nominal, Math.max(0, Math.round(num(potongan)))); return { nominal: nominal, potongan: potongan, total: nominal - potongan }; }
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function namaPeriode(p) { var x = p.split('-'); return BULAN[num(x[1]) - 1] + ' ' + x[0]; }

/* Terbit idempoten: 1 murid × 1 periode (bulanan) atau × 1 kode (sekali bayar) tidak pernah dobel. */
function terbitkan(murid, opsi) {
  var paket = peta('Paket'), ada_ = {}, baru = [];
  DB.all('Tagihan').forEach(function (t) { if (t.status !== 'batal') ada_[t.murid_id + '|' + t.periode] = 1; });
  murid.forEach(function (m) {
    opsi.periode.forEach(function (per) {
      if (ada_[m.id + '|' + per]) return;
      var nominal = num(opsi.nominal);
      if (opsi.jenis === 'bulanan' && !nominal) daftar(m.paket_ids).forEach(function (i) { nominal += num((paket[i] || {}).harga_bulanan); });
      if (nominal <= 0) return;
      var pot = num(opsi.potongan) || Math.round(nominal * num(m.beasiswa_persen) / 100);
      var h = hitungTotal(nominal, pot);
      var tempo = opsi.jenis === 'bulanan' ? per + '-' + ('0' + Math.min(28, Math.max(1, num(opsi.hariTempo) || num(setelan('tagihan_jatuh_tempo'))))).slice(-2) : opsi.jatuhTempo;
      baru.push({ id: idBaru('TGH'), murid_id: m.id, periode: per, jenis: opsi.jenis, nama: opsi.jenis === 'bulanan' ? 'Biaya les ' + namaPeriode(per) : opsi.nama,
        nominal: h.nominal, potongan: h.potongan, total: h.total, jatuh_tempo: tempo, status: h.total === 0 ? 'lunas' : 'belum bayar', tanggal_terbit: ENV.hari(), keterangan: teks(opsi.keterangan, 200) });
      ada_[m.id + '|' + per] = 1;
    });
  });
  if (baru.length) DB.insert('Tagihan', baru);
  return baru;
}
function notifTagihan(baris, event, extra) {
  var perMurid = {};
  baris.forEach(function (t) { (perMurid[t.murid_id] = perMurid[t.murid_id] || []).push(t); });
  Object.keys(perMurid).forEach(function (mid) {
    var l = perMurid[mid], total = l.reduce(function (s, t) { return s + num(t.total); }, 0);
    kirimKeKeluarga(mid, event, Object.assign({ tagihan: l.length > 1 ? l.length + ' tagihan' : l[0].nama, jumlah: rupiah(total), jatuhTempo: l[0].jatuh_tempo }, extra || {}));
  });
}

A('tagihan.list', 'operator owner murid ortu', false, function (u) {
  var lihat = idTerlihat(u), mu = peta('Murid'), hari = ENV.hari(), bayar = {};
  DB.all('Pembayaran').forEach(function (p) { if (p.status_verifikasi !== 'ditolak') bayar[p.tagihan_id] = p; });
  var l = urut(DB.all('Tagihan').filter(function (t) { return lihat[t.murid_id]; }), function (t) { return t.jatuh_tempo + t.id; }).reverse().map(function (t) {
    var b = bayar[t.id] || {};
    return { id: t.id, muridId: t.murid_id, murid: (mu[t.murid_id] || {}).nama, periode: t.periode, jenis: t.jenis, nama: t.nama, nominal: num(t.nominal), potongan: num(t.potongan), total: num(t.total),
      tempo: t.jatuh_tempo, status: t.status, terlambat: t.status === 'belum bayar' && t.jatuh_tempo < hari, pembayaranId: t.status === 'lunas' && b.no_kwitansi ? b.id : '', kwitansi: b.no_kwitansi || '' };
  });
  return { tagihan: l, rekening: { bank: setelan('rekening_bank'), nomor: setelan('rekening_nomor'), nama: setelan('rekening_nama') },
    murid: u.peran === 'operator' || u.peran === 'owner' ? DB.all('Murid').filter(function (m) { return ya(m.status_aktif); }).map(function (m) { return { id: m.id, nama: m.nama }; }) : [] };
});
A('tagihan.terbit', STAF, true, function (u, p) {
  var jenis = p.jenis === 'sekali' ? 'sekali' : 'bulanan';
  var ids = p.muridIds && p.muridIds.length ? p.muridIds : null;
  var murid = DB.all('Murid').filter(function (m) { return ya(m.status_aktif) && (!ids || ids.indexOf(m.id) > -1); });
  wajib(murid.length, 'Tidak ada murid aktif yang dipilih.');
  var opsi = { jenis: jenis, nominal: p.nominal, potongan: p.potongan, keterangan: p.keterangan, hariTempo: p.hariTempo };
  if (jenis === 'bulanan') {
    opsi.periode = (p.periode || []).filter(function (x) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(x); }).slice(0, 24);
    wajib(opsi.periode.length, 'Pilih minimal satu bulan.');
  } else {
    wajib(teks(p.nama) && num(p.nominal) > 0 && /^\d{4}-\d\d-\d\d$/.test(p.jatuhTempo), 'Isi nama, nominal, dan jatuh tempo.');
    opsi.nama = teks(p.nama, 80); opsi.jatuhTempo = p.jatuhTempo; opsi.periode = [teks(p.nama, 40).toUpperCase().replace(/[^A-Z0-9]+/g, '-')];
  }
  var baru = terbitkan(murid, opsi);
  notifTagihan(baru.filter(function (t) { return t.status !== 'lunas'; }), 'tagihan');
  audit(u, 'terbit tagihan', baru.length + ' tagihan ' + jenis);
  return { jumlah: baru.length };
});
A('tagihan.ubah', STAF, true, function (u, p) {
  var t = ada(DB.get('Tagihan', p.id), 'Tagihan'); wajib(t.status === 'belum bayar', 'Hanya tagihan yang belum dibayar yang bisa diubah.');
  var h = hitungTotal(p.nominal, p.potongan);
  DB.update('Tagihan', t.id, { nominal: h.nominal, potongan: h.potongan, total: h.total, status: h.total === 0 ? 'lunas' : 'belum bayar' });
  audit(u, 'ubah tagihan', t.id + ' → ' + rupiah(h.total)); return true;
});
A('tagihan.batal', STAF, true, function (u, p) {
  var t = ada(DB.get('Tagihan', p.id), 'Tagihan'); wajib(t.status === 'belum bayar', 'Tagihan yang sudah ada pembayaran tidak bisa dibatalkan.');
  DB.update('Tagihan', t.id, { status: 'batal', keterangan: 'Dibatalkan: ' + teks(p.alasan, 150) });
  audit(u, 'batal tagihan', t.id + ' ' + teks(p.alasan, 100)); return true;
});

/* Satu bukti transfer untuk satu atau banyak tagihan (grup_bayar) */
A('bayar.kirim', 'murid ortu', true, function (u, p) {
  var lihat = idTerlihat(u), ids = (p.tagihanIds || []).slice(0, 24);
  wajib(ids.length, 'Pilih tagihan yang dibayar.'); wajib(p.bukti && p.bukti.b64, 'Unggah bukti transfer.');
  var tg = ids.map(function (i) { var t = ada(DB.get('Tagihan', i), 'Tagihan'); boleh(lihat[t.murid_id]); wajib(t.status === 'belum bayar', t.nama + ' tidak dalam status belum bayar.'); return t; });
  var total = tg.reduce(function (s, t) { return s + num(t.total); }, 0), jml = num(p.nominal) || total;
  wajib(jml >= total, 'Nominal transfer kurang dari total tagihan (' + rupiah(total) + ').');
  var file = simpanBerkas('bukti', 'bukti-' + tg[0].id, p.bukti, u.email), grup = idBaru('GRP');
  tg = urut(tg, function (t) { return t.jatuh_tempo; });
  DB.insert('Pembayaran', tg.map(function (t, i) {
    return { id: idBaru('PBY'), tagihan_id: t.id, murid_id: t.murid_id, tanggal_bayar: ENV.waktu(), nominal: num(t.total) + (i === tg.length - 1 ? jml - total : 0), metode: 'Transfer',
      bukti_drive_file_id: file, status_verifikasi: 'menunggu', diverifikasi_oleh: '', tanggal_verifikasi: '', grup_bayar: grup, no_kwitansi: '', catatan: teks(p.catatan, 200) };
  }));
  tg.forEach(function (t) { DB.update('Tagihan', t.id, { status: 'menunggu verifikasi' }); });
  kirimKeOwner('bukti', 'Bukti bayar baru dari ' + u.nama + ' sebesar ' + rupiah(jml) + '. Mohon diverifikasi di aplikasi.');
  return true;
});
function bayarAntre() {
  var g = {}; DB.all('Pembayaran').forEach(function (p) { if (p.status_verifikasi === 'menunggu') (g[p.grup_bayar] = g[p.grup_bayar] || []).push(p); });
  return Object.keys(g).map(function (k) { return g[k]; });
}
A('bayar.antrean', STAF, false, function () {
  var mu = peta('Murid'), tg = peta('Tagihan');
  return urut(bayarAntre(), function (g) { return g[0].tanggal_bayar; }).map(function (g) {
    return { grup: g[0].grup_bayar, murid: (mu[g[0].murid_id] || {}).nama, tanggal: g[0].tanggal_bayar, nominal: g.reduce(function (s, x) { return s + num(x.nominal); }, 0),
      catatan: g[0].catatan, tagihan: g.map(function (x) { var t = tg[x.tagihan_id] || {}; return { id: x.tagihan_id, nama: t.nama, total: num(t.total) }; }) };
  });
});
/* Bukti hanya bisa dibuka Owner/Operator atau keluarga pemiliknya */
A('bayar.bukti', 'operator owner murid ortu', false, function (u, p) {
  var b = DB.all('Pembayaran').filter(function (x) { return x.grup_bayar === p.grup; })[0]; ada(b, 'Bukti');
  boleh(idTerlihat(u)[b.murid_id]); return ENV.bacaBerkas(b.bukti_drive_file_id);
});
function nomorKwitansi() {
  var th = ENV.hari().slice(0, 4), maks = 0;
  DB.all('Pembayaran').forEach(function (p) { var m = String(p.no_kwitansi).match(/^KW-(\d{4})-(\d+)$/); if (m && m[1] === th) maks = Math.max(maks, num(m[2])); });
  return 'KW-' + th + '-' + ('00000' + (maks + 1)).slice(-6);
}
/* Semua tagihan dalam grup diproses bersama (semua-atau-tidak) */
A('bayar.verifikasi', STAF, true, function (u, p) {
  var g = DB.all('Pembayaran').filter(function (x) { return x.grup_bayar === p.grup && x.status_verifikasi === 'menunggu'; });
  wajib(g.length, 'Bukti ini sudah diproses.'); if (!p.setuju) wajib(teks(p.catatan), 'Tulis alasan penolakan.');
  var no = p.setuju ? nomorKwitansi() : '', tg = [];
  g.forEach(function (x) {
    DB.update('Pembayaran', x.id, { status_verifikasi: p.setuju ? 'diterima' : 'ditolak', diverifikasi_oleh: u.nama, tanggal_verifikasi: ENV.waktu(), no_kwitansi: no, catatan: p.setuju ? x.catatan : teks(p.catatan, 200) });
    var t = ada(DB.get('Tagihan', x.tagihan_id)); DB.update('Tagihan', t.id, { status: p.setuju ? 'lunas' : 'belum bayar' }); tg.push(t);
  });
  notifTagihan(tg, p.setuju ? 'lunas' : 'tolak', { kwitansi: no, catatan: teks(p.catatan, 200) });
  audit(u, p.setuju ? 'setujui bayar' : 'tolak bayar', p.grup + ' ' + no);
  return { no: no };
});
function tandaKwitansi(no) { return ENV.hmac('kw|' + no).slice(0, 16); }
function dataKwitansi(no) {
  var g = DB.all('Pembayaran').filter(function (x) { return x.no_kwitansi === no && x.status_verifikasi === 'diterima'; });
  if (!g.length) return null; var tg = peta('Tagihan'), m = DB.get('Murid', g[0].murid_id) || {};
  return { no: no, murid: m.nama, tanggal: g[0].tanggal_verifikasi, oleh: g[0].diverifikasi_oleh, total: g.reduce(function (s, x) { return s + num(x.nominal); }, 0),
    rincian: g.map(function (x) { var t = tg[x.tagihan_id] || {}; return { nama: t.nama, total: num(x.nominal), potongan: num(t.potongan) }; }) };
}
A('kwitansi.get', 'operator owner murid ortu', false, function (u, p) {
  var b = ada(DB.get('Pembayaran', p.id), 'Pembayaran'); boleh(idTerlihat(u)[b.murid_id]);
  var k = ada(dataKwitansi(b.no_kwitansi), 'Kwitansi'); k.kode = k.no + '.' + tandaKwitansi(k.no); k.bimbel = setelan('nama_bimbel'); return k;
});
/* Publik: pindai QR. Nama disamarkan. */
A('kwitansi.verify', 'publik', false, function (u, p) {
  var x = String(p.kode || '').split('.'); if (x.length !== 2 || !samaAman(tandaKwitansi(x[0]), x[1])) return { sah: false };
  var k = dataKwitansi(x[0]); if (!k) return { sah: false };
  return { sah: true, no: k.no, tanggal: k.tanggal, total: k.total, bimbel: setelan('nama_bimbel'), murid: String(k.murid).split(' ').map(function (s) { return s[0] + '***'; }).join(' ') };
});

/* ---------- otomatis (dipanggil pemicu harian) */
function jalankanHarian() {
  var hari = ENV.hari();
  if (ya(setelan('tagihan_otomatis')) && num(hari.slice(8)) >= num(setelan('tagihan_tanggal_terbit'))) {
    var baru = terbitkan(DB.all('Murid').filter(function (m) { return ya(m.status_aktif); }), { jenis: 'bulanan', periode: [hari.slice(0, 7)] });
    notifTagihan(baru.filter(function (t) { return t.status !== 'lunas'; }), 'tagihan');
  }
  pengingat();
  if (ya(setelan('laporan_mingguan')) && new Date(hari + 'T00:00:00Z').getUTCDay() === 0) laporanMingguan();
}
/* H-3 dan H-0; kolom kunci mencegah pengiriman ganda */
function pengingat() {
  var hari = ENV.hari(), h3 = hariPlus(hari, 3), n = 0;
  DB.all('Tagihan').forEach(function (t) {
    if (t.status !== 'belum bayar') return;
    var k = ya(setelan('pengingat_h3')) && t.jatuh_tempo === h3 ? 'H3' : ya(setelan('pengingat_h0')) && t.jatuh_tempo === hari ? 'H0' : '';
    if (k) n += kirimKeKeluarga(t.murid_id, 'pengingat', { tagihan: t.nama, jumlah: rupiah(t.total), jatuhTempo: t.jatuh_tempo }, k + '|' + t.id);
  });
  return n;
}
A('reminder.jalankan', STAF, true, function (u) { var n = pengingat(); audit(u, 'kirim pengingat', n + ' pesan'); return { jumlah: n }; });

/* L4_Notifikasi.gs — antrean WA/email non-blocking, kontak (CRM), opt-out, broadcast. */

var SUBJEK = { tagihan: 'Tagihan baru', pengingat: 'Pengingat tagihan', lunas: 'Pembayaran diterima', tolak: 'Bukti bayar perlu diunggah ulang', bukti: 'Bukti bayar baru', laporan: 'Laporan belajar mingguan', siaran: 'Pengumuman', uji: 'Uji notifikasi' };
/* WA hanya untuk pesan penting (hemat biaya Fonnte), sisanya email */
var WA_PENTING = { tagihan: 1, pengingat: 1, lunas: 1, tolak: 1, siaran: 1, uji: 1 };
function hp62(v) { var d = String(v || '').replace(/\D/g, ''); if (d.indexOf('0') === 0) d = '62' + d.slice(1); else if (d.indexOf('8') === 0) d = '62' + d; return /^62\d{8,13}$/.test(d) ? d : ''; }
function isiTpl(tpl, v) { return String(tpl).replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined ? v[k] : m; }); }
function kontak(id) { return DB.get('Kontak_Notifikasi', id); }

/* Kontak = murid & orang tua. Orang yang belum pernah diatur: email disetujui, WA belum (wajib setuju dulu). */
function daftarKeluarga(muridId) {
  var m = DB.get('Murid', muridId); if (!m) return [];
  var l = [{ id: m.id, nama: m.nama, email: m.email }];
  DB.all('Ortu').forEach(function (o) { if (o.murid_id === muridId && ya(o.status_aktif)) l.push({ id: o.id, nama: o.nama || 'Bapak/Ibu', email: o.email }); });
  return l.map(function (x) { var k = kontak(x.id) || {}; return { id: x.id, nama: x.nama, email: k.email || x.email, wa: k.nomor_wa || '', setujuWa: ya(k.setuju_wa), setujuEmail: k.setuju_email !== 'T' }; });
}
function antrekan(kanal, tujuan, nama, event, pesan, kunci) {
  tambah('Antrian_Notif', { kanal: kanal, tujuan: tujuan, nama: nama, subjek: SUBJEK[event] + ' — ' + setelan('nama_bimbel'), pesan: pesan, jenis_pesan: event, kunci: kunci || '', status: 'antri', percobaan: 0, dibuat: ENV.waktu(), dikirim: '' });
  ENV.adaAntrean();
}
function kirimKe(orang, event, pesan, kunci) {
  var n = 0, sudah = {};
  if (kunci) DB.all('Antrian_Notif').forEach(function (a) { if (a.kunci === kunci) sudah[a.kanal + a.tujuan] = 1; });
  if (ya(setelan('notif_email')) && orang.email && orang.setujuEmail && !sudah['EMAIL' + orang.email]) { antrekan('EMAIL', orang.email, orang.nama, event, pesan, kunci); n++; }
  var hp = hp62(orang.wa);
  if (ya(setelan('notif_wa')) && WA_PENTING[event] && hp && orang.setujuWa && !sudah['WA' + hp]) { antrekan('WA', hp, orang.nama, event, pesan, kunci); n++; }
  return n;
}
function kirimKeKeluarga(muridId, event, vars, kunci) {
  var n = 0;
  daftarKeluarga(muridId).forEach(function (o) { n += kirimKe(o, event, isiTpl(setelan('tpl_' + event), Object.assign({ nama: o.nama, bimbel: setelan('nama_bimbel') }, vars)), kunci); });
  return n;
}
function kirimKeOwner(event, pesan) {
  DB.all('Pengguna').forEach(function (p) { if (p.peran === 'owner' && ya(p.status_aktif)) kirimKe({ email: p.email, nama: p.nama, setujuEmail: true }, event, pesan); });
}
function laporanMingguan() {
  var sejak = hariPlus(ENV.hari(), -7);
  DB.all('Murid').filter(function (m) { return ya(m.status_aktif); }).forEach(function (m) {
    var h = DB.all('Hasil_Tes').filter(function (x) { return x.murid_id === m.id && x.status === 'selesai' && x.tanggal.slice(0, 10) >= sejak; });
    var c = DB.all('Catatan_Sesi').filter(function (x) { return x.murid_id === m.id && x.tanggal.slice(0, 10) >= sejak; });
    if (!h.length && !c.length) return;
    var pesan = 'Ringkasan belajar ' + m.nama + ' minggu ini:\n- Sesi: ' + c.length + '\n- Tes: ' + h.map(function (x) { return (DB.get('Tes', x.tes_id) || {}).judul + ' (' + x.skor + ')'; }).join(', ') +
      (c.length ? '\n- Catatan guru: ' + c[c.length - 1].catatan_guru : '');
    daftarKeluarga(m.id).slice(1).forEach(function (o) { kirimKe(o, 'laporan', pesan, 'LM|' + m.id + '|' + ENV.hari()); });
  });
}
/* Dipanggil pemicu 1 menit. Maks. 3 percobaan. */
function prosesAntrean(maks) {
  var antri = DB.all('Antrian_Notif').filter(function (a) { return a.status === 'antri'; }).slice(0, maks || 20), log = [];
  antri.forEach(function (a) {
    var r = a.kanal === 'WA' ? ENV.kirimWA(a.tujuan, a.pesan) : ENV.kirimEmail(a.tujuan, a.subjek, a.pesan);
    var n = num(a.percobaan) + 1, st = r.ok ? 'terkirim' : n >= 3 ? 'gagal' : 'antri';
    DB.update('Antrian_Notif', a.id, { status: st, percobaan: n, dikirim: ENV.waktu() });
    if (st !== 'antri') log.push({ id: idBaru('LOG'), tujuan: samarTujuan(a.tujuan), kanal: a.kanal, jenis_pesan: a.jenis_pesan, status_kirim: st, tanggal_kirim: ENV.waktu() });
  });
  if (log.length) DB.insert('Log_Notifikasi', log);
  return antri.length;
}
function samarTujuan(t) { t = String(t); return t.indexOf('@') > -1 ? t.slice(0, 2) + '***' + t.slice(t.indexOf('@')) : t.slice(0, 4) + '****' + t.slice(-3); }

A('kontak.list', STAF, false, function () {
  var mu = peta('Murid');
  var orang = DB.all('Murid').map(function (m) { return { id: m.id, nama: m.nama, peran: 'Murid', email: m.email, anak: '' }; })
    .concat(DB.all('Ortu').map(function (o) { return { id: o.id, nama: o.nama, peran: 'Orang Tua', email: o.email, anak: (mu[o.murid_id] || {}).nama }; }));
  return { kontak: orang.map(function (o) { var k = kontak(o.id) || {}; o.wa = k.nomor_wa || ''; o.setujuWa = ya(k.setuju_wa); o.setujuEmail = k.setuju_email !== 'T'; return o; }),
    log: DB.all('Log_Notifikasi').slice(-50).reverse(), antri: DB.all('Antrian_Notif').filter(function (a) { return a.status === 'antri'; }).length };
});
function simpanKontak(id, peran, nama, p) {
  wajib(!p.wa || hp62(p.wa), 'Nomor WhatsApp tidak valid.');
  var d = { nama: nama, peran: peran, nomor_wa: p.wa ? '0' + hp62(p.wa).slice(2) : '', email: surel(p.email), setuju_wa: p.setujuWa ? 'Y' : 'T', setuju_email: p.setujuEmail ? 'Y' : 'T' };
  if (kontak(id)) DB.update('Kontak_Notifikasi', id, d); else DB.insert('Kontak_Notifikasi', [Object.assign({ id: id }, d)]);
}
A('kontak.simpan', STAF, true, function (u, p) { var o = ada(DB.get('Murid', p.id) || DB.get('Ortu', p.id), 'Kontak'); simpanKontak(p.id, o.murid_id ? 'Orang Tua' : 'Murid', o.nama, p); return true; });
/* Setiap penerima mengatur sendiri (opt-out) */
A('prefs.get', SEMUA, false, function (u) { var k = kontak(u.id) || {}; return { wa: k.nomor_wa || '', email: k.email || u.email, setujuWa: ya(k.setuju_wa), setujuEmail: k.setuju_email !== 'T' }; });
A('prefs.simpan', SEMUA, true, function (u, p) { simpanKontak(u.id, u.peran, u.nama, p); return true; });
A('siaran.kirim', STAF, true, function (u, p) {
  var pesan = teks(p.pesan, 900); wajib(pesan, 'Tulis pesan.');
  var n = 0;
  DB.all('Murid').filter(function (m) { return ya(m.status_aktif); }).forEach(function (m) {
    daftarKeluarga(m.id).forEach(function (o, i) { if (p.sasaran === 'ortu' && i === 0) return; if (p.sasaran === 'murid' && i > 0) return; n += kirimKe(o, 'siaran', isiTpl(pesan, { nama: o.nama, bimbel: setelan('nama_bimbel') })); });
  });
  audit(u, 'siaran', n + ' pesan diantrekan'); return { jumlah: n };
});
A('notif.uji', STAF, true, function (u, p) {
  var n = 0; if (p.email) { antrekan('EMAIL', surel(p.email), u.nama, 'uji', 'Uji notifikasi email berhasil.'); n++; }
  if (hp62(p.wa)) { antrekan('WA', hp62(p.wa), u.nama, 'uji', 'Uji notifikasi WhatsApp berhasil.'); n++; }
  wajib(n, 'Isi email atau nomor WA uji.'); return { jumlah: n };
});
A('notif.kuras', SEMUA, true, function () { return { diproses: prosesAntrean(10) }; });

/* L5_Kelola.gs — kelola murid, guru, paket, materi, bank soal, tes, akun, pengaturan. */

function simpanBerkas(folder, nama, f, pemilik) {
  wajib(f && f.b64 && /^(image\/(png|jpe?g|webp)|application\/pdf|application\/vnd\.(ms-powerpoint|openxmlformats-officedocument\.presentationml\.presentation))$/.test(f.mime), 'Format berkas tidak didukung (JPG, PNG, PDF, PPT).');
  wajib(f.b64.length <= (folder === 'dokumen' ? 14e6 : 7e6), 'Ukuran berkas terlalu besar (maks. ' + (folder === 'dokumen' ? '10' : '5') + ' MB).');
  return ENV.simpanBerkas(folder, nama, f.mime, f.b64, pemilik);
}
function idDrive(v) { var m = String(v || '').match(/(?:\/d\/|[?&]id=)([\w-]{15,})/); return m ? m[1] : teks(v, 200); }
/* Bagikan video & dokumen paket hanya ke akun Google murid yang berhak (bukan tautan publik) */
function bagikanPaket(paketId, emails) {
  var mod = {}; DB.all('Modul').forEach(function (m) { if (m.paket_id === paketId) mod[m.id] = 1; });
  var eps = {}; DB.all('Episode').forEach(function (e) { if (mod[e.modul_id] && ya(e.status_publish)) { eps[e.id] = 1; if (e.video_file_id) ENV.bagikan(e.video_file_id, emails); } });
  DB.all('Dokumen').forEach(function (d) { if (eps[d.episode_id] && d.drive_file_id) ENV.bagikan(d.drive_file_id, emails); });
}
function muridPaket(paketId) { return DB.all('Murid').filter(function (m) { return ya(m.status_aktif) && daftar(m.paket_ids).indexOf(paketId) > -1; }).map(function (m) { return m.email; }); }
function emailUnik(t, email, kecuali) {
  wajib(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), 'Email tidak valid.');
  var dipakai = ['Pengguna', 'Guru', 'Murid'].some(function (tb) { return DB.all(tb).some(function (r) { return surel(r.email) === email && !(tb === t && r.id === kecuali); }); });
  wajib(!dipakai, 'Email ini sudah dipakai akun lain.');
}

A('murid.data', AJAR, false, function (u) {
  var mu = muridTerlihat(u), or = u.peran === 'guru' ? [] : DB.all('Ortu');
  var t = pohon(null, true);
  return {
    murid: mu.map(function (m) { var o = or.filter(function (x) { return x.murid_id === m.id && ya(x.status_aktif); })[0] || {};
      return { id: m.id, nama: m.nama, email: m.email, jenjang: m.jenjang, target: m.target_ujian, guruId: m.guru_id, paketIds: daftar(m.paket_ids), beasiswa: num(m.beasiswa_persen), aktif: ya(m.status_aktif), ortuNama: o.nama || '', ortuEmail: o.email || '' }; }),
    guru: DB.all('Guru').filter(function (g) { return u.peran !== 'guru' || g.id === u.id; }).map(function (g) { return { id: g.id, nama: g.nama, email: g.email, aktif: ya(g.status_aktif), murid: mu.filter(function (m) { return m.guru_id === g.id && ya(m.status_aktif); }).length }; }),
    paket: DB.all('Paket').map(function (p) { return { id: p.id, nama: p.nama_paket, jenjang: p.jenjang, mapel: p.mapel, warna: p.warna, harga: num(p.harga_bulanan), kunci: ya(p.kunci_urutan), aktif: ya(p.status_aktif),
      modul: (t.perPaket[p.id] || []).map(function (x) { return { id: x.m.id, judul: x.m.judul, urutan: num(x.m.urutan), episode: x.eps.map(function (e) {
        return { id: e.id, judul: e.judul, durasi: num(e.durasi_menit), urutan: num(e.urutan), video: e.video_url || e.video_file_id, guruId: e.guru_id, rangkuman: e.rangkuman, terbit: ya(e.status_publish) }; }) }; }) }; })
  };
});
A('murid.simpan', STAF, true, function (u, p) {
  var email = surel(p.email); wajib(teks(p.nama), 'Isi nama murid.'); emailUnik('Murid', email, p.id);
  var d = { nama: teks(p.nama, 80), email: email, jenjang: teks(p.jenjang, 30), target_ujian: teks(p.target, 60), guru_id: teks(p.guruId), paket_ids: (p.paketIds || []).join(','),
    beasiswa_persen: Math.min(100, Math.max(0, num(p.beasiswa))), status_aktif: p.aktif === false ? 'T' : 'Y' };
  if (!p.id) d.tanggal_daftar = ENV.hari();
  var m = simpanBaris('Murid', p.id, d), oe = surel(p.ortuEmail);
  var lama = DB.all('Ortu').filter(function (o) { return o.murid_id === m.id && ya(o.status_aktif); })[0];
  if (oe) { wajib(oe !== email, 'Email orang tua harus berbeda dari email murid.'); var od = { nama: teks(p.ortuNama, 80), murid_id: m.id, email: oe, status_aktif: 'Y' }; simpanBaris('Ortu', lama && lama.id, od); }
  else if (lama) DB.update('Ortu', lama.id, { status_aktif: 'T' });
  if (m.status_aktif === 'Y') daftar(m.paket_ids).forEach(function (i) { bagikanPaket(i, [email]); });
  audit(u, p.id ? 'ubah murid' : 'tambah murid', m.nama); return m.id;
});
A('guru.simpan', STAF, true, function (u, p) {
  var email = surel(p.email); wajib(teks(p.nama), 'Isi nama guru.'); emailUnik('Guru', email, p.id);
  var g = simpanBaris('Guru', p.id, { nama: teks(p.nama, 80), email: email, status_aktif: p.aktif === false ? 'T' : 'Y' });
  audit(u, p.id ? 'ubah guru' : 'tambah guru', g.nama); return g.id;
});
A('paket.simpan', STAF, true, function (u, p) {
  wajib(teks(p.nama) && teks(p.mapel), 'Isi nama paket dan mata pelajaran.');
  var d = { nama_paket: teks(p.nama, 100), jenjang: teks(p.jenjang, 30), mapel: teks(p.mapel, 40), warna: ['kuning', 'ungu', 'biru'].indexOf(p.warna) > -1 ? p.warna : 'kuning', harga_bulanan: num(p.harga), kunci_urutan: p.kunci ? 'Y' : 'T', status_aktif: p.aktif === false ? 'T' : 'Y' };
  var r = simpanBaris('Paket', p.id, d); audit(u, 'simpan paket', r.nama_paket); return r.id;
});
/* Materi: guru hanya boleh mengubah episode miliknya */
function cekMilik(u, e) { if (u.peran === 'guru') boleh(e.guru_id === u.id, 'Anda hanya bisa mengubah materi milik sendiri.'); }
A('modul.simpan', AJAR, true, function (u, p) {
  ada(DB.get('Paket', p.paketId), 'Paket'); wajib(teks(p.judul), 'Isi judul modul.');
  if (p.id) boleh(u.peran !== 'guru', 'Judul modul diubah oleh Owner.');
  var n = DB.all('Modul').filter(function (m) { return m.paket_id === p.paketId; }).length;
  var r = simpanBaris('Modul', p.id, { paket_id: p.paketId, judul: teks(p.judul, 100), urutan: num(p.urutan) || n + 1 });
  if (!p.id) DB.update('Paket', p.paketId, { jumlah_modul: n + 1 });
  return r.id;
});
A('episode.simpan', AJAR, true, function (u, p) {
  ada(DB.get('Modul', p.modulId), 'Modul'); wajib(teks(p.judul), 'Isi judul episode.');
  if (p.id) cekMilik(u, ada(DB.get('Episode', p.id)));
  var v = teks(p.video, 500), langsung = /^https:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(v);
  var n = DB.all('Episode').filter(function (e) { return e.modul_id === p.modulId; }).length;
  var d = { modul_id: p.modulId, judul: teks(p.judul, 120), durasi_menit: num(p.durasi), urutan: num(p.urutan) || n + 1, video_file_id: langsung ? '' : idDrive(v), video_url: langsung ? v : '',
    rangkuman: teks(p.rangkuman, 3000), status_publish: p.terbit ? 'Y' : 'T' };
  if (u.peran === 'guru') d.guru_id = u.id; else if (p.guruId !== undefined) d.guru_id = teks(p.guruId);
  var r = simpanBaris('Episode', p.id, d);
  if (p.terbit && d.video_file_id) ENV.bagikan(d.video_file_id, muridPaket(DB.get('Modul', p.modulId).paket_id));
  return r.id;
});
/* Unggah dokumen; judul yang sama pada episode yang sama = versi baru */
A('dokumen.unggah', AJAR, true, function (u, p) {
  var e = ada(DB.get('Episode', p.episodeId), 'Episode'); cekMilik(u, e); wajib(teks(p.judul), 'Isi judul dokumen.'); wajib(p.file || p.tautan, 'Pilih berkas atau tempel tautan Drive.');
  var judul = teks(p.judul, 120), v = 0;
  DB.all('Dokumen').forEach(function (d) { if (d.episode_id === e.id && d.judul === judul) v = Math.max(v, num(d.versi)); });
  var fid = p.file ? simpanBerkas('dokumen', judul + ' v' + (v + 1), p.file) : idDrive(p.tautan);
  tambah('Dokumen', { episode_id: e.id, judul: judul, jenis: p.jenis === 'Slide' ? 'Slide' : 'PDF', drive_file_id: fid, versi: v + 1, tanggal_upload: ENV.hari() });
  ENV.bagikan(fid, muridPaket(episodeKePaket(e).id));
  return v + 1;
});

A('soal.list', AJAR, false, function () {
  var g = peta('Guru');
  return DB.all('Soal').filter(function (s) { return ya(s.aktif); }).map(function (s) {
    return { id: s.id, tag: s.topic_tag, tipe: s.tipe, teks: s.teks_soal, opsi: json(s.opsi_json, []), kunci: String(s.kunci_jawaban), pembahasan: s.pembahasan, bobot: num(s.bobot), guru: (g[s.guru_id] || {}).nama || 'Admin' }; });
});
A('soal.simpan', AJAR, true, function (u, p) {
  var tipe = ['PG', 'isian', 'esai'].indexOf(p.tipe) > -1 ? p.tipe : 'PG';
  wajib(teks(p.tag), 'Topic tag wajib diisi (contoh: Aljabar - SPLDV).'); wajib(teks(p.teks), 'Isi teks soal.');
  var opsi = (p.opsi || []).map(function (o) { return teks(o, 300); }).filter(String);
  if (tipe === 'PG') wajib(opsi.length > 1 && /^[A-E]$/.test(p.kunci) && 'ABCDE'.indexOf(p.kunci) < opsi.length, 'Pilihan ganda butuh minimal 2 opsi dan kunci A–E yang sesuai.');
  if (tipe === 'isian') wajib(teks(p.kunci), 'Isi kunci jawaban.');
  if (p.id && u.peran === 'guru') boleh(ada(DB.get('Soal', p.id)).guru_id === u.id, 'Anda hanya bisa mengubah soal buatan sendiri.');
  var d = { topic_tag: teks(p.tag, 80), tipe: tipe, teks_soal: teks(p.teks, 3000), opsi_json: tipe === 'PG' ? JSON.stringify(opsi) : '', kunci_jawaban: tipe === 'esai' ? '' : teks(p.kunci, 300), pembahasan: teks(p.pembahasan, 3000), bobot: num(p.bobot) || 10, aktif: 'Y' };
  if (!p.id) d.guru_id = u.peran === 'guru' ? u.id : '';
  return simpanBaris('Soal', p.id, d).id;
});
A('soal.hapus', AJAR, true, function (u, p) { var s = ada(DB.get('Soal', p.id)); if (u.peran === 'guru') boleh(s.guru_id === u.id); DB.update('Soal', s.id, { aktif: 'T' }); return true; });
A('tes.simpan', AJAR, true, function (u, p) {
  ada(DB.get('Paket', p.paketId), 'Paket'); wajib(teks(p.judul) && p.soalIds && p.soalIds.length, 'Isi judul dan pilih soal.');
  var d = { paket_id: p.paketId, judul: teks(p.judul, 120), durasi_menit: num(p.durasi), daftar_soal_ids: p.soalIds.join(','), status_publish: p.terbit ? 'Y' : 'T' };
  if (!p.id) d.dibuat = ENV.waktu();
  return simpanBaris('Tes', p.id, d).id;
});

/* ---------- akun owner/operator & audit (khusus Operator) */
A('user.list', 'operator', false, function () { return DB.all('Pengguna').map(function (p) { return { id: p.id, nama: p.nama, email: p.email, peran: p.peran, aktif: ya(p.status_aktif) }; }); });
A('user.simpan', 'operator', true, function (u, p) {
  var email = surel(p.email); wajib(teks(p.nama), 'Isi nama.'); emailUnik('Pengguna', email, p.id);
  var peran = p.peran === 'operator' ? 'operator' : 'owner', aktif = p.aktif === false ? 'T' : 'Y';
  wajib(!(p.id === u.id && (peran !== 'operator' || aktif === 'T')), 'Anda tidak bisa menurunkan atau menonaktifkan akun sendiri.');
  var r = simpanBaris('Pengguna', p.id, { nama: teks(p.nama, 80), email: email, peran: peran, status_aktif: aktif });
  audit(u, p.id ? 'ubah akun' : 'tambah akun', r.nama + ' → ' + peran + (aktif === 'Y' ? '' : ' (nonaktif)')); return r.id;
});
A('audit.list', 'operator', false, function () { return DB.all('Log_Audit').slice(-100).reverse(); });

/* ---------- pengaturan */
var KUNCI_RAHASIA = ['FONNTE_TOKEN', 'GOOGLE_CLIENT_ID'];
function samar(v) { return !v ? '' : v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3); }
A('setting.get', STAF, false, function () {
  var s = {}; Object.keys(BAWAAN).forEach(function (k) { s[k] = setelan(k); });
  return { setelan: s, rahasia: { FONNTE_TOKEN: samar(ENV.prop('FONNTE_TOKEN')), GOOGLE_CLIENT_ID: ENV.prop('GOOGLE_CLIENT_ID') } };
});
A('setting.simpan', STAF, true, function (u, p) {
  Object.keys(p.setelan || {}).forEach(function (k) { if (BAWAAN[k] !== undefined) setSetelan(k, teks(p.setelan[k], 1000)); });
  Object.keys(p.rahasia || {}).forEach(function (k) { var v = teks(p.rahasia[k], 300); if (KUNCI_RAHASIA.indexOf(k) > -1 && v && v.indexOf('•') < 0) ENV.setProp(k, v === '__HAPUS__' ? '' : v); });
  audit(u, 'ubah pengaturan', Object.keys(p.setelan || {}).join(', ')); return true;
});

/* L6_Contoh.gs — data contoh. Dipakai mode demo; di server hanya bila Anda menjalankan isiDataContoh(). */
function dataContoh() {
  var hari = ENV.hari(), bln = hari.slice(0, 7);
  var isi = function (t, rows) { var k = SKEMA[t].split(','); DB.insert(t, rows.map(function (r) { var o = {}; k.forEach(function (n, i) { o[n] = r[i] === undefined ? '' : r[i]; }); return o; })); };
  isi('Pengguna', [['OP1', 'Raka Wijaya', 'operator@contoh.id', 'operator', 'Y'], ['OW1', 'Kacie Velasquez', 'owner@contoh.id', 'owner', 'Y']]);
  isi('Guru', [['G1', 'Conner Garcia', 'guru@contoh.id', 'Y'], ['G2', 'Saira Goodman', 'saira@contoh.id', 'Y'], ['G3', 'Tony Ware', 'tony@contoh.id', 'Y']]);
  isi('Paket', [['P1', 'Aljabar & Persamaan Linear', '8 SMP', 'Matematika', 'kuning', 2, 600000, 'T', 'Y'], ['P2', 'Mekanika & Hukum Newton', '10 SMA', 'Fisika', 'ungu', 1, 650000, 'T', 'Y'], ['P3', 'Membaca Akademik & Tata Bahasa', '10 SMA', 'Bahasa Inggris', 'biru', 1, 500000, 'T', 'Y']]);
  var nama = ['Alya Rahma', 'Bima Pratama', 'Citra Nabila', 'Dimas Kusuma', 'Fajar Akbar', 'Rani Natalia'];
  isi('Murid', nama.map(function (n, i) { return ['M' + (i + 1), n, i ? 'murid' + (i + 1) + '@contoh.id' : 'murid@contoh.id', i % 2 ? '10 SMA' : '8 SMP', i % 2 ? 'UTBK Saintek' : 'Ujian Sekolah', 'G' + (i % 3 + 1), i === 0 ? 'P1,P2,P3' : i % 2 ? 'P2,P3' : 'P1', 0, 'Y', '2026-07-01']; }));
  isi('Ortu', [['O1', 'Ibu Rahma', 'M1', 'ortu@contoh.id', 'Y']]);
  isi('Modul', [['MD1', 'P1', 'Dasar SPLDV', 1], ['MD2', 'P1', 'Grafik Fungsi', 2], ['MD3', 'P2', 'Hukum Newton', 1], ['MD4', 'P3', 'Membaca Kritis', 1]]);
  var ep = [['MD1', 'Pengenalan Persamaan Linear', 15, 'G1'], ['MD1', 'Metode Grafik Sederhana', 18, 'G1'], ['MD1', 'Metode Substitusi (SPLDV)', 22, 'G1'], ['MD1', 'Metode Eliminasi (SPLDV)', 25, 'G1'], ['MD1', 'Latihan Soal Cerita SPLDV', 30, 'G1'], ['MD2', 'Menggambar Grafik Fungsi Kuadrat', 23, 'G1'],
    ['MD3', 'Hukum Pertama Newton', 20, 'G3'], ['MD3', 'Mengenal Hukum Kedua Newton', 68, 'G3'], ['MD3', 'Gaya Gesek', 26, 'G3'], ['MD4', 'Dasar-Dasar Membaca Akademik', 40, 'G2'], ['MD4', 'Memahami Kalimat Kompleks (Grammar)', 26, 'G2']];
  isi('Episode', ep.map(function (e, i) { return ['E' + (i + 1), e[0], e[1], e[2], i + 1, '', '', e[3], 'Ringkasan: ' + e[1] + '.\n• Pahami konsep inti.\n• Kerjakan contoh soal secara bertahap.\n• Periksa kembali tanda dan satuan.', 'Y']; }));
  isi('Progres_Video', [['M1|E1', 'M1', 'E1', 900, 'Y', hari + ' 08:00'], ['M1|E2', 'M1', 'E2', 1080, 'Y', hari + ' 08:20'], ['M1|E3', 'M1', 'E3', 492, 'T', hari + ' 09:00'], ['M1|E7', 'M1', 'E7', 1200, 'Y', hari + ' 07:00'], ['M1|E10', 'M1', 'E10', 2400, 'Y', hari + ' 06:00']]);
  isi('Catatan_Video', [['CV1', 'M1', 'E3', 225, 'Substitusikan persamaan pertama ke persamaan kedua.', 'Y'], ['CV2', 'M1', 'E3', 430, 'Cek tanda negatif saat memindahkan ruas.', 'Y']]);
  isi('Dokumen', [['D1', 'E3', 'Konsep Inti SPLDV', 'PDF', '', 2, hari], ['D2', 'E4', 'Kumpulan Soal Latihan', 'PDF', '', 1, hari], ['D3', 'E2', 'Slide Metode Grafik', 'Slide', '', 1, hari]]);
  var pg = function (id, tag, q, opsi, kunci, bahas) { return [id, tag, 'PG', q, JSON.stringify(opsi), kunci, bahas, 10, 'G1', 'Y']; };
  isi('Soal', [pg('S1', 'Aljabar - SPLDV', 'Penyelesaian dari 2x + y = 8 dan x − y = 1 adalah …', ['(2, 4)', '(3, 2)', '(4, 0)', '(1, 6)'], 'B', 'Jumlahkan kedua persamaan: 3x = 9, x = 3, lalu y = 2.'),
    pg('S2', 'Aljabar - Persamaan Linear', 'Nilai x dari 3x − 7 = 11 adalah …', ['4', '5', '6', '7'], 'C', '3x = 18 sehingga x = 6.'),
    ['S3', 'Aljabar - SPLDV', 'isian', 'Jika x + y = 10 dan x − y = 4, berapakah x?', '', '7', '2x = 14.', 10, 'G1', 'Y'],
    pg('S4', 'Aljabar - Grafik', 'Gradien garis y = 4x − 3 adalah …', ['−3', '3', '4', '−4'], 'C', 'Gradien adalah koefisien x.'),
    ['S5', 'Aljabar - Soal Cerita', 'esai', 'Harga 2 buku dan 3 pensil Rp 19.000, harga 1 buku dan 1 pensil Rp 8.000. Tentukan harga masing-masing beserta langkahnya.', '', '', 'Buku Rp 5.000, pensil Rp 3.000.', 20, 'G1', 'Y'],
    pg('S6', 'Fisika - Newton', 'Balok 4 kg didorong gaya 20 N pada lantai licin. Percepatannya …', ['4 m/s²', '5 m/s²', '16 m/s²', '80 m/s²'], 'B', 'a = F/m = 5 m/s².')]);
  isi('Tes', [['T1', 'P1', 'Latihan Soal: SPLDV & Pertidaksamaan', 25, 'S1,S2,S3,S4,S5', 'Y', hari + ' 07:00'], ['T2', 'P2', 'Kuis Hukum Newton', 10, 'S6', 'Y', '2026-12-01 07:00'], ['T3', 'P1', 'Pemanasan Aljabar', 0, 'S1,S2,S4', 'Y', '2026-11-01 07:00']]);
  var d = function (a) { return JSON.stringify(a.map(function (x) { return { soalId: x[0], tag: x[1], tipe: 'PG', bobot: 10, jawaban: x[2] ? 'benar' : 'salah', benar: !!x[2], poin: x[2] ? 10 : 0 }; })); };
  var sk = [[0, 0, 1], [1, 0, 1], [1, 1, 0], [1, 1, 1]];
  isi('Hasil_Tes', sk.map(function (s, i) { var det = d([['S1', 'Aljabar - SPLDV', s[0]], ['S2', 'Aljabar - Persamaan Linear', s[1]], ['S4', 'Aljabar - Grafik', s[2]]]); return ['H' + (i + 1), 'M1', 'T3', Math.round((s[0] + s[1] + s[2]) / 3 * 1000) / 10, hariPlus(hari, -28 + i * 7) + ' 10:00', 'selesai', 0, det]; }));
  isi('Catatan_Sesi', [['C1', 'M1', 'G1', hariPlus(hari, -2) + ' 16:00', 'Matematika', 'Sangat Baik', 'Cepat', 'Selesai', 'Sudah memahami konsep eliminasi dan substitusi. Perlu latihan tambahan untuk soal cerita.'], ['C2', 'M1', 'G2', hariPlus(hari, -5) + ' 14:30', 'Bahasa Inggris', 'Baik', 'Stabil', 'Belum', 'Kosakata berkembang baik. Latihan menentukan gagasan utama paragraf.']]);
  isi('Jadwal', [['J1', 'M1', 'G1', hariPlus(hari, 1) + ' 16:00', 90, 'Soal cerita SPLDV', 'terjadwal'], ['J2', 'M1', 'G3', hariPlus(hari, 3) + ' 15:00', 60, 'Hukum Newton', 'terjadwal']]);
  var tg = function (id, m, off, status) { var d0 = new Date(hari + 'T00:00:00Z'); d0.setUTCDate(1); d0.setUTCMonth(d0.getUTCMonth() + off); var per = d0.toISOString().slice(0, 7);
    return [id, m, per, 'bulanan', 'Biaya les ' + namaPeriode(per), 1750000, 0, 1750000, per + '-' + (off === 1 ? '10' : '10'), status, per + '-01', '']; };
  isi('Tagihan', [tg('TG1', 'M1', -2, 'lunas'), tg('TG2', 'M1', -1, 'lunas'), tg('TG3', 'M1', 1, 'belum bayar'), tg('TG4', 'M2', 0, 'menunggu verifikasi'), tg('TG5', 'M3', -1, 'belum bayar')]);
  isi('Pembayaran', [['B1', 'TG1', 'M1', bln + '-01 09:00', 1750000, 'Transfer', '', 'diterima', 'Kacie Velasquez', hariPlus(hari, -40) + ' 10:00', 'GR1', 'KW-' + hari.slice(0, 4) + '-000001', ''], ['B2', 'TG2', 'M1', bln + '-02 09:00', 1750000, 'Transfer', '', 'diterima', 'Kacie Velasquez', hariPlus(hari, -10) + ' 10:00', 'GR2', 'KW-' + hari.slice(0, 4) + '-000002', ''], ['B3', 'TG4', 'M2', hari + ' 08:00', 1750000, 'Transfer', '', 'menunggu', '', '', 'GR3', '', 'Transfer dari rekening ayah']]);
}
/** Opsional di server: isi contoh bila database masih kosong. */
function isiDataContoh() {
  kunci_(function () { if (DB.all('Murid').length) throw new Error('Database sudah berisi data. Dibatalkan.'); var op = DB.all('Pengguna').length; dataContoh(); });
}

function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(mem)); } catch (e) { } }
try { mem = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { }
if (!mem || mem._hari !== ENV.hari()) { mem = { _hari: ENV.hari() }; dataContoh(); simpan(); }
A('auth.demo', 'publik', true, function (u, p) { var a = akunDariEmail(p.email); wajib(a, 'Akun demo tidak ada.'); return masuk(a); });
function salin(x) { return JSON.parse(JSON.stringify(x)); }
window.DEMO_SERVER = function (req) {
  req = salin(req);
  if (req.action === 'batch') return { ok: true, data: req.payload.calls.map(function (c) { return salin(TT.handle({ action: c.action, token: req.token, payload: c.payload })); }) };
  var s = req.payload._sesudah; delete req.payload._sesudah;
  var res = TT.handle(req);
  if (res.ok && s) { var tok = (res.data && res.data.token) || req.token; res.sesudah = s.map(function (c) { return TT.handle({ action: c[0], token: tok, payload: c[1] }); }); }
  return salin(res);
};
})();
