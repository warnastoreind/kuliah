/* kelola.js — tagihan, murid/paket/guru, bank soal, pengaturan, operator, bantuan. */
'use strict';
function sTag(x) { if (x.terlambat) return '<span class="tag m">Terlambat</span>'; return '<span class="tag ' + ({ lunas: '', 'menunggu verifikasi': 'k', batal: 'u', 'belum bayar': 'u' }[x.status]) + '">' + h(x.status) + '</span>'; }

/* ---------- tagihan */
var Tg = { pilih: {}, bukti: null };
Halaman.tagihan = {
  muat: function (q) { return staf() ? [['tagihan.list', {}]].concat(q.tab === 'verifikasi' ? [['bayar.antrean', {}]] : q.tab === 'notifikasi' ? [['kontak.list', {}]] : []) : [['tagihan.list', {}]]; },
  gambar: function (d, q) { St.tg = d[0]; return staf() ? tagihanStaf(d, q) : tagihanKeluarga(d[0]); },
  pasang: function () { Tg.pilih = {}; Tg.bukti = null; hitungPilih(); }
};
function tagihanKeluarga(d) {
  var l = d.tagihan.filter(function (x) { return x.status !== 'batal'; }), f = St.tab.tg || '';
  var jml = function (fn) { var a = l.filter(fn); return { n: a.length, t: a.reduce(function (s, x) { return s + x.total; }, 0) }; };
  var belum = jml(function (x) { return x.status === 'belum bayar' && !x.terlambat; }), lunas = jml(function (x) { return x.status === 'lunas'; }), telat = jml(function (x) { return x.terlambat; });
  var tampil = l.filter(function (x) { return !f || (f === 'lunas' ? x.status === 'lunas' : x.status !== 'lunas'); });
  var bayar = l.filter(function (x) { return x.status === 'belum bayar'; });
  return judul('Tagihan & Pembayaran', '', 'Kelola tagihan, bukti bayar, dan kwitansi') +
    '<div class="kisi k3"><div class="stat"><span>Belum dibayar</span><b>' + rp(belum.t) + '</b><small>' + belum.n + ' tagihan</small></div><div class="stat putih"><span>Lunas</span><b>' + rp(lunas.t) + '</b><small>' + lunas.n + ' tagihan</small></div><div class="stat ungu"><span>Terlambat</span><b>' + rp(telat.t) + '</b><small>' + telat.n + ' tagihan</small></div></div>' +
    '<div class="kisi k8-4"><section class="panel"><div class="ph"><h2>Daftar Tagihan</h2>' + chips([['', 'Semua'], ['belum', 'Belum lunas'], ['lunas', 'Lunas']], f, 'tabTg') + '</div>' +
    (tampil.length ? '<table class="tumpuk-hp"><thead><tr><th>Tagihan</th><th>Nominal</th><th>Potongan</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>' + tampil.map(function (x) {
      return '<tr><td><b>' + h(x.nama) + '</b><small>' + h(x.murid) + ' · jatuh tempo ' + tgl(x.tempo) + '</small></td><td>' + rp(x.nominal) + '</td><td>' + (x.potongan ? '−' + rp(x.potongan) : '—') + '</td><td><b>' + rp(x.total) + '</b></td><td>' + sTag(x) + '</td><td class="kanan">' + (x.pembayaranId ? '<button class="chip" data-aksi="kwitansi" data-id="' + h(x.pembayaranId) + '">Kwitansi</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table>' : '<p class="kosong">Tidak ada tagihan.</p>') + '</section>' +
    '<aside class="panel" style="align-self:start"><h2>Alur Pembayaran</h2><p class="mut kecil" style="margin:6px 0 12px">Transfer ke rekening bimbel, lalu unggah bukti. Satu bukti boleh untuk beberapa tagihan.</p>' +
    '<div class="panel" style="padding:12px;margin-bottom:12px"><b>' + h(d.rekening.bank) + '</b><div class="kecil mut">a.n. ' + h(d.rekening.nama) + '</div><div class="ph" style="margin:4px 0 0"><b style="font-size:18px">' + h(d.rekening.nomor) + '</b><button class="chip" data-aksi="salin" data-v="' + h(d.rekening.nomor) + '">Salin</button></div></div>' +
    (bayar.length ? '<div class="pilihan">' + bayar.map(function (x) { return '<label class="cek"><input type="checkbox" data-bayar="' + h(x.id) + '" data-total="' + x.total + '"> ' + h(x.nama) + ' · ' + rp(x.total) + '</label>'; }).join('') + '</div><p style="margin:8px 0" class="ph">Total <b id="totalPilih">Rp 0</b></p>' +
      '<label class="jatuh"><input type="file" id="fileBukti" accept="image/*,application/pdf"><b id="namaBukti">Klik untuk unggah bukti transfer</b><p class="mut kecil">JPG, PNG, atau PDF maks. 5 MB</p></label><button class="tbl-btn utm lebar" style="margin-top:12px" data-aksi="kirimBukti">Kirim bukti bayar</button>' : '<p class="kosong">Tidak ada tagihan yang perlu dibayar.</p>') + '</aside></div>';
}
Aksi.tabTg = function (t) { St.tab.tg = t.dataset.v; Router.tampil(); };
Aksi.salin = function (t) { navigator.clipboard.writeText(t.dataset.v).then(function () { roti('Tersalin'); }, function () { roti(t.dataset.v); }); };
function hitungPilih() { var e = $('#totalPilih'); if (e) e.textContent = rp($$('[data-bayar]:checked').reduce(function (s, c) { return s + +c.dataset.total; }, 0)); }
document.addEventListener('change', function (e) {
  if (e.target.dataset.bayar) hitungPilih();
  if (e.target.id === 'fileBukti') bacaBerkas(e.target.files[0]).then(function (f) { Tg.bukti = f; $('#namaBukti').textContent = e.target.files[0].name + ' ✓'; }, function (er) { roti(er.message); });
});
Aksi.kirimBukti = function (t) {
  var ids = $$('[data-bayar]:checked').map(function (c) { return c.dataset.bayar; });
  if (!ids.length) return roti('Centang tagihan yang dibayar.'); if (!Tg.bukti) return roti('Unggah bukti transfer dulu.');
  t.disabled = true; T('bayar.kirim', { tagihanIds: ids, bukti: Tg.bukti }, 'Bukti terkirim. Menunggu verifikasi.').catch(function (er) { t.disabled = false; roti(er.message); });
};
function tagihanStaf(d, q) {
  var tab = q.tab || '', data = d[0];
  var nav = '<div class="pil gulir">' + [['', 'Tagihan'], ['verifikasi', 'Verifikasi pembayaran'], ['riwayat', 'Riwayat pembayaran'], ['notifikasi', 'Notifikasi & kontak']].map(function (x) { return '<a class="chip ' + (tab === x[0] ? 'on' : '') + '" href="#/tagihan' + (x[0] ? '?tab=' + x[0] : '') + '">' + x[1] + '</a>'; }).join('') + '</div>';
  var isi;
  if (tab === 'verifikasi') {
    var a = d[1];
    isi = a.length ? '<div class="kisi k2">' + a.map(function (g) { return '<section class="panel"><div class="ph"><h2>' + h(g.murid) + '</h2><span class="tag k">Menunggu</span></div><p class="mut kecil">' + tgl(g.tanggal) + (g.catatan ? ' · ' + h(g.catatan) : '') + '</p><table><tbody>' + g.tagihan.map(function (x) { return '<tr><td>' + h(x.nama) + '</td><td class="kanan">' + rp(x.total) + '</td></tr>'; }).join('') + '</tbody></table><div class="ph" style="margin-top:8px"><span>Nominal diterima</span><b style="font-size:20px">' + rp(g.nominal) + '</b></div><div class="pil"><button class="tbl-btn" data-aksi="lihatBukti" data-g="' + h(g.grup) + '">Lihat bukti</button><button class="tbl-btn bahaya" data-aksi="tolak" data-g="' + h(g.grup) + '">Tolak</button><button class="tbl-btn ok" data-aksi="setujui" data-g="' + h(g.grup) + '">Setujui</button></div></section>'; }).join('') + '</div>' : '<div class="panel kosong">Tidak ada bukti yang menunggu.</div>';
  } else if (tab === 'notifikasi') {
    var k = d[1]; St.kontak = k;
    isi = '<section class="panel" style="margin-bottom:16px"><div class="ph"><h2>Kontak (' + k.kontak.length + ')</h2><div class="pil"><button class="tbl-btn" data-aksi="pengingat">Kirim pengingat sekarang</button><button class="tbl-btn utm" data-aksi="siaran">Kirim pengumuman</button></div></div><div class="gulung"><table class="tumpuk-hp"><thead><tr><th>Nama</th><th>Email</th><th>WhatsApp</th><th>Persetujuan</th><th></th></tr></thead><tbody>' + k.kontak.map(function (x) { return '<tr><td><b>' + h(x.nama) + '</b><small>' + h(x.peran) + (x.anak ? ' dari ' + h(x.anak) : '') + '</small></td><td>' + h(x.email) + '</td><td>' + h(x.wa || '—') + '</td><td>' + (x.setujuEmail ? '<span class="tag b">Email</span> ' : '') + (x.setujuWa ? '<span class="tag k">WA</span>' : '') + '</td><td class="kanan"><button class="chip" data-aksi="kontak" data-id="' + h(x.id) + '">Ubah</button></td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="panel"><div class="ph"><h2>Log notifikasi</h2><span class="tag">' + k.antri + ' dalam antrean</span></div>' + (k.log.length ? '<table><tbody>' + k.log.map(function (x) { return '<tr><td>' + tgl(x.tanggal_kirim) + '</td><td>' + h(x.kanal) + '</td><td>' + h(x.tujuan) + '</td><td>' + h(x.jenis_pesan) + '</td><td class="kanan"><span class="tag ' + (x.status_kirim === 'gagal' ? 'm' : '') + '">' + h(x.status_kirim) + '</span></td></tr>'; }).join('') + '</tbody></table>' : '<p class="kosong">Belum ada pengiriman.</p>') + '</section>';
  } else {
    var f = tab === 'riwayat' ? 'lunas' : (St.tab.tgs || ''), l = data.tagihan.filter(function (x) { return !f || (f === 'telat' ? x.terlambat : x.status === f); });
    isi = (tab === 'riwayat' ? '' : '<div class="ph">' + chips([['', 'Semua status'], ['menunggu verifikasi', 'Menunggu'], ['telat', 'Terlambat'], ['belum bayar', 'Belum bayar'], ['lunas', 'Lunas']], St.tab.tgs || '', 'tabTgs') + '<div class="pil"><button class="tbl-btn" data-aksi="pengingat">Kirim pengingat</button><button class="tbl-btn utm" data-aksi="terbit">+ Terbitkan tagihan</button></div></div>') +
      '<section class="panel">' + (l.length ? '<table class="tumpuk-hp"><thead><tr><th>Murid</th><th>Tagihan</th><th>Total</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody>' + l.slice(0, 200).map(function (x) {
        return '<tr><td><span class="orang">' + av(x.murid) + '<span><b>' + h(x.murid) + '</b></span></span></td><td>' + h(x.nama) + '<small>Jatuh tempo ' + tgl(x.tempo) + '</small></td><td><b>' + rp(x.total) + '</b>' + (x.potongan ? '<small>potongan ' + rp(x.potongan) + '</small>' : '') + '</td><td>' + sTag(x) + '</td><td><div class="aksi">' + (x.status === 'belum bayar' ? '<button class="chip" data-aksi="ubahTg" data-id="' + h(x.id) + '">Ubah</button><button class="chip" data-aksi="batalTg" data-id="' + h(x.id) + '">Batalkan</button>' : '') + (x.pembayaranId ? '<button class="chip" data-aksi="kwitansi" data-id="' + h(x.pembayaranId) + '">Kwitansi</button>' : '') + '</div></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="kosong">Tidak ada tagihan.</p>') + '</section>';
  }
  return judul('Manajemen Tagihan', nav) + isi;
}
Aksi.tabTgs = function (t) { St.tab.tgs = t.dataset.v; Router.tampil(); };
Aksi.lihatBukti = function (t) { API.panggil('bayar.bukti', { grup: t.dataset.g }).then(function (f) { modal('Bukti transfer', /^image/.test(f.mime) ? '<img src="' + h(f.url) + '" alt="Bukti transfer" style="width:100%">' : '<a class="tbl-btn" download="bukti.pdf" href="' + h(f.url) + '">Unduh PDF</a>'); }, function (er) { roti(er.message); }); };
Aksi.setujui = function (t) { t.disabled = true; var kartu_ = t.closest('.panel'); kartu_.style.opacity = .5; T('bayar.verifikasi', { grup: t.dataset.g, setuju: true }, 'Lunas. Konfirmasi dikirim.').catch(function (er) { kartu_.style.opacity = 1; t.disabled = false; roti(er.message); }); };
Aksi.tolak = function (t) { var g = t.dataset.g; modal('Tolak bukti bayar', '<div class="form">' + isian('Alasan', 'catatan', '', { wajib: 1, area: 1 }) + '</div>', function (v) { return T('bayar.verifikasi', { grup: g, setuju: false, catatan: v.catatan }, 'Bukti ditolak'); }, 'Tolak bukti'); };
Aksi.terbit = function () {
  var now = new Date(), bulan = [];
  for (var i = 0; i < 12; i++) { var d = new Date(now.getFullYear(), now.getMonth() + i, 1), v = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); bulan.push([v, BLN[d.getMonth()] + ' ' + d.getFullYear()]); }
  modal('Terbitkan tagihan', '<div class="form dua">' + isian('Jenis', 'jenis', 'bulanan', { opsi: [['bulanan', 'Bulanan'], ['sekali', 'Sekali bayar (uang pangkal / event)']] }) + isian('Nominal (kosong = harga paket)', 'nominal', '', { tipe: 'number' }) +
    isian('Potongan (Rp)', 'potongan', '', { tipe: 'number' }) + isian('Jatuh tempo (sekali bayar)', 'jatuhTempo', '', { tipe: 'date' }) + isian('Nama tagihan (sekali bayar)', 'nama', '', { penuh: 1, ph: 'Uang pangkal 2027' }) +
    '<div class="isian penuh">Bulan (untuk bulanan)' + banyak('periode', bulan, [bulan[0][0]]) + '</div><div class="isian penuh">Murid (kosong = semua murid aktif)' + banyak('muridIds', opsiMurid(St.tg.murid), []) + '</div></div>',
    function (v) { return API.panggil('tagihan.terbit', v).then(function (r) { roti(r.jumlah + ' tagihan diterbitkan'); Router.tampil(true); }); }, 'Terbitkan');
};
function cariTg(id) { return St.tg.tagihan.filter(function (x) { return x.id === id; })[0]; }
Aksi.ubahTg = function (t) { var x = cariTg(t.dataset.id); modal('Ubah ' + x.nama, '<div class="form dua">' + isian('Nominal', 'nominal', x.nominal, { tipe: 'number' }) + isian('Potongan / beasiswa', 'potongan', x.potongan, { tipe: 'number' }) + '</div>', function (v) { v.id = x.id; return T('tagihan.ubah', v, 'Tagihan diperbarui'); }); };
Aksi.batalTg = function (t) { var x = cariTg(t.dataset.id); modal('Batalkan ' + x.nama, '<div class="form">' + isian('Alasan pembatalan', 'alasan', '', { wajib: 1 }) + '</div>', function (v) { v.id = x.id; return T('tagihan.batal', v, 'Tagihan dibatalkan (riwayat tetap ada)'); }, 'Batalkan tagihan'); };
Aksi.pengingat = function () { API.panggil('reminder.jalankan', {}).then(function (r) { roti(r.jumlah ? r.jumlah + ' pengingat diantrekan' : 'Tidak ada tagihan H-3 / H-0 yang belum diingatkan.'); }, function (er) { roti(er.message); }); };
Aksi.kontak = function (t) { var x = St.kontak.kontak.filter(function (a) { return a.id === t.dataset.id; })[0]; modal('Kontak ' + x.nama, '<div class="form">' + isian('Email', 'email', x.email) + isian('Nomor WhatsApp', 'wa', x.wa, { ph: '0812…' }) + cek('Setuju menerima email', 'setujuEmail', x.setujuEmail) + cek('Setuju menerima WhatsApp', 'setujuWa', x.setujuWa) + '</div>', function (v) { v.id = x.id; return T('kontak.simpan', v, 'Kontak tersimpan'); }); };
Aksi.siaran = function () { modal('Kirim pengumuman', '<div class="form">' + isian('Sasaran', 'sasaran', 'semua', { opsi: [['semua', 'Murid & orang tua'], ['ortu', 'Orang tua saja'], ['murid', 'Murid saja']] }) + isian('Pesan ({nama} = nama penerima)', 'pesan', 'Halo {nama}, ', { area: 1, wajib: 1 }) + '<p class="mut kecil">Hanya penerima yang menyetujui kanal tersebut yang dikirimi.</p></div>', function (v) { return API.panggil('siaran.kirim', v).then(function (r) { roti(r.jumlah + ' pesan diantrekan'); }); }, 'Antrekan'); };
/* kwitansi: PDF lewat dialog cetak peramban, QR berisi tautan verifikasi */
function qrSvg(t) { if (!window.qrcode) return ''; var q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 3, margin: 4 }); }
Aksi.kwitansi = function (t) {
  API.panggil('kwitansi.get', { id: t.dataset.id }).then(function (k) {
    var url = location.href.split('#')[0] + '#/kwitansi?k=' + encodeURIComponent(k.kode);
    modal('Kwitansi ' + k.no, '<div style="background:#fff;color:#111;border-radius:12px;padding:18px"><h2>' + h(k.bimbel) + '</h2><p class="kecil">Kwitansi pembayaran ' + h(k.no) + '</p><p class="kecil">Diterima dari <b>' + h(k.murid) + '</b> · ' + tgl(k.tanggal) + '</p><table style="margin-top:10px"><tbody>' + k.rincian.map(function (r) { return '<tr><td>' + h(r.nama) + '</td><td class="kanan">' + rp(r.total) + '</td></tr>'; }).join('') + '<tr><td><b>Total</b></td><td class="kanan"><b>' + rp(k.total) + '</b></td></tr></tbody></table><div class="ph" style="margin-top:12px">' + qrSvg(url) + '<span class="kecil">Pindai untuk memeriksa keaslian<br>Diverifikasi: ' + h(k.oleh) + '</span></div></div><button type="button" class="tbl-btn utm lebar" style="margin-top:12px" data-aksi="cetakKotak">Cetak / simpan PDF</button>');
  }, function (er) { roti(er.message); });
};
Aksi.cetakKotak = function () { document.body.classList.add('cetak-kotak'); window.print(); setTimeout(function () { document.body.classList.remove('cetak-kotak'); }, 500); };

/* ---------- murid, paket, guru, materi */
window.gambarKelolaPaket = function (d, q) {
  St.kel = d; var tab = q.tab || (staf() ? 'murid' : 'materi'), peta_ = function (l) { var m = {}; l.forEach(function (x) { m[x.id] = x; }); return m; }, g = peta_(d.guru), p = peta_(d.paket);
  var nav = '<div class="pil">' + (staf() ? [['murid', 'Murid'], ['materi', 'Paket & materi'], ['guru', 'Guru']] : [['materi', 'Materi'], ['murid', 'Murid saya']]).map(function (x) { return '<a class="chip ' + (tab === x[0] ? 'on' : '') + '" href="#/paket?tab=' + x[0] + '">' + x[1] + '</a>'; }).join('') +
    (staf() ? '<button class="tbl-btn utm" data-aksi="' + { murid: 'muridEdit', materi: 'paketEdit', guru: 'guruEdit' }[tab] + '">+ Tambah ' + { murid: 'murid', materi: 'paket', guru: 'guru' }[tab] + '</button>' : '') + '</div>';
  var isi = '';
  if (tab === 'murid') isi = '<section class="panel"><div class="ph"><h2>Murid <span class="tag k">' + d.murid.filter(function (m) { return m.aktif; }).length + ' aktif</span></h2></div><div class="gulung"><table class="tumpuk-hp"><thead><tr><th>Murid</th><th>Jenjang</th><th>Target ujian</th><th>Paket</th><th>Guru</th><th>Status</th><th></th></tr></thead><tbody>' + d.murid.map(function (m) {
    return '<tr><td><span class="orang">' + av(m.nama) + '<span><b>' + h(m.nama) + '</b><small>' + h(m.email) + '</small></span></span></td><td>' + h(m.jenjang) + '</td><td>' + h(m.target) + '</td><td>' + m.paketIds.map(function (i) { return p[i] ? '<span class="tag u">' + h(p[i].mapel) + '</span>' : ''; }).join(' ') + '</td><td>' + h((g[m.guruId] || {}).nama || '—') + '</td><td><span class="tag ' + (m.aktif ? 'k' : '') + '">' + (m.aktif ? 'Aktif' : 'Nonaktif') + '</span></td><td class="kanan"><div class="aksi"><a class="chip" href="#/hasil?m=' + h(m.id) + '">Progres</a>' + (staf() ? '<button class="chip" data-aksi="muridEdit" data-id="' + h(m.id) + '">Ubah</button>' : '') + '</div></td></tr>';
  }).join('') + '</tbody></table></div></section>';
  else if (tab === 'guru') isi = '<section class="panel"><table class="tumpuk-hp"><thead><tr><th>Guru</th><th>Murid diampu</th><th>Status</th><th></th></tr></thead><tbody>' + d.guru.map(function (x) { return '<tr><td><span class="orang">' + av(x.nama) + '<span><b>' + h(x.nama) + '</b><small>' + h(x.email) + '</small></span></span></td><td>' + x.murid + '</td><td><span class="tag ' + (x.aktif ? 'k' : '') + '">' + (x.aktif ? 'Aktif' : 'Nonaktif') + '</span></td><td class="kanan"><button class="chip" data-aksi="guruEdit" data-id="' + h(x.id) + '">Ubah</button></td></tr>'; }).join('') + '</tbody></table></section>';
  else isi = d.paket.map(function (k) {
    return '<section class="panel" style="margin-bottom:14px"><div class="ph"><h2>' + h(k.nama) + ' <span class="tag ' + { kuning: 'k', ungu: 'u', biru: 'b' }[k.warna] + '">' + h(k.mapel) + '</span></h2><div class="pil">' + (staf() ? '<span class="tag">' + rp(k.harga) + '/bln</span><button class="chip" data-aksi="paketEdit" data-id="' + h(k.id) + '">Ubah paket</button>' : '') + '<button class="chip" data-aksi="modulBaru" data-id="' + h(k.id) + '">+ Modul</button></div></div>' +
      (k.modul.map(function (m) { return '<div style="margin-bottom:10px"><div class="ph" style="margin-bottom:4px"><h3>' + h(m.judul) + '</h3><button class="taut" data-aksi="epEdit" data-modul="' + h(m.id) + '">+ Episode</button></div><table class="tumpuk-hp"><tbody>' + m.episode.map(function (e) {
        var milik = staf() || e.guruId === Sesi.boot.me.id;
        return '<tr><td><b><a href="#/episode?id=' + h(e.id) + '">' + h(e.judul) + '</a></b><small>' + mnt(e.durasi) + ' · ' + h((g[e.guruId] || {}).nama || '') + '</small></td><td><span class="tag ' + (e.terbit ? 'k' : '') + '">' + (e.terbit ? 'Terbit' : 'Draf') + '</span></td><td class="kanan"><div class="aksi">' + (milik ? '<button class="chip" data-aksi="epEdit" data-modul="' + h(m.id) + '" data-id="' + h(e.id) + '">Ubah</button><button class="chip" data-aksi="dokUnggah" data-id="' + h(e.id) + '">+ Dokumen</button>' : '') + '</div></td></tr>';
      }).join('') + '</tbody></table></div>'; }).join('') || '<p class="mut">Belum ada modul.</p>') + '</section>';
  }).join('') || '<div class="panel kosong">Belum ada paket.</div>';
  return judul(staf() ? 'Murid & Paket' : 'Materi Ajar', nav) + isi;
};
function cari(l, id) { return l.filter(function (x) { return x.id === id; })[0] || {}; }
Aksi.muridEdit = function (t) {
  var d = St.kel, m = cari(d.murid, t.dataset.id);
  modal(m.id ? 'Ubah murid' : 'Tambah murid', '<div class="form dua">' + isian('Nama', 'nama', m.nama || '', { wajib: 1 }) + isian('Email Google murid', 'email', m.email || '', { tipe: 'email', wajib: 1 }) + isian('Jenjang', 'jenjang', m.jenjang || '') + isian('Target ujian', 'target', m.target || '') +
    isian('Guru', 'guruId', m.guruId, { opsi: [['', '— pilih —']].concat(opsiMurid(d.guru)) }) + isian('Beasiswa (%)', 'beasiswa', m.beasiswa || 0, { tipe: 'number' }) + '<div class="isian penuh">Paket & tes' + banyak('paketIds', opsiMurid(d.paket), m.paketIds || []) + '</div>' +
    isian('Nama orang tua', 'ortuNama', m.ortuNama || '') + isian('Email Google orang tua', 'ortuEmail', m.ortuEmail || '', { tipe: 'email' }) + cek('Akun aktif', 'aktif', m.aktif !== false) + '</div>', function (v) { v.id = m.id; return T('murid.simpan', v, 'Murid tersimpan'); });
};
Aksi.guruEdit = function (t) { var g = cari(St.kel.guru, t.dataset.id); modal(g.id ? 'Ubah guru' : 'Tambah guru', '<div class="form">' + isian('Nama', 'nama', g.nama || '', { wajib: 1 }) + isian('Email Google', 'email', g.email || '', { tipe: 'email', wajib: 1 }) + cek('Akun aktif', 'aktif', g.aktif !== false) + '</div>', function (v) { v.id = g.id; return T('guru.simpan', v, 'Guru tersimpan'); }); };
Aksi.paketEdit = function (t) {
  var p = cari(St.kel.paket, t.dataset.id);
  modal(p.id ? 'Ubah paket' : 'Paket baru', '<div class="form dua">' + isian('Nama paket', 'nama', p.nama || '', { wajib: 1, penuh: 1 }) + isian('Mata pelajaran', 'mapel', p.mapel || '', { wajib: 1 }) + isian('Jenjang', 'jenjang', p.jenjang || '') + isian('Warna kartu', 'warna', p.warna, { opsi: ['kuning', 'ungu', 'biru'] }) + isian('Biaya per bulan (Rp)', 'harga', p.harga || '', { tipe: 'number' }) + cek('Episode harus berurutan', 'kunci', p.kunci) + cek('Paket aktif', 'aktif', p.aktif !== false) + '</div>', function (v) { v.id = p.id; return T('paket.simpan', v, 'Paket tersimpan'); });
};
Aksi.modulBaru = function (t) { var id = t.dataset.id; modal('Modul baru', '<div class="form">' + isian('Judul modul', 'judul', '', { wajib: 1 }) + '</div>', function (v) { v.paketId = id; return T('modul.simpan', v, 'Modul ditambahkan'); }); };
Aksi.epEdit = function (t) {
  var e = {}; St.kel.paket.forEach(function (p) { p.modul.forEach(function (m) { m.episode.forEach(function (x) { if (x.id === t.dataset.id) e = x; }); }); });
  var mid = t.dataset.modul;
  modal(e.id ? 'Ubah episode' : 'Episode baru', '<div class="form dua">' + isian('Judul', 'judul', e.judul || '', { wajib: 1, penuh: 1 }) + isian('Durasi (menit)', 'durasi', e.durasi || '', { tipe: 'number' }) + isian('Urutan', 'urutan', e.urutan || '', { tipe: 'number' }) +
    isian('Tautan video Drive (atau URL .mp4)', 'video', e.video || '', { penuh: 1 }) + (staf() ? isian('Guru pengampu', 'guruId', e.guruId, { opsi: [['', '—']].concat(opsiMurid(St.kel.guru)) }) : '') + isian('Ringkasan / cheat sheet', 'rangkuman', e.rangkuman || '', { area: 1, penuh: 1 }) + cek('Terbitkan ke murid', 'terbit', e.terbit) + '</div>', function (v) { v.id = e.id; v.modulId = mid; return T('episode.simpan', v, 'Episode tersimpan'); });
};
Aksi.dokUnggah = function (t) {
  var id = t.dataset.id;
  modal('Unggah dokumen', '<div class="form">' + isian('Judul (sama dengan yang lama = versi baru)', 'judul', '', { wajib: 1 }) + isian('Jenis', 'jenis', 'PDF', { opsi: ['PDF', 'Slide'] }) + '<label class="isian">Berkas PDF/PPT (maks. 10 MB)<input type="file" id="fileDok" accept=".pdf,.ppt,.pptx"></label>' + isian('…atau tautan Drive', 'tautan', '') + '</div>',
    function (v) { return bacaBerkas($('#fileDok').files[0]).then(function (f) { v.episodeId = id; v.file = f; return T('dokumen.unggah', v, 'Dokumen tersimpan'); }); }, 'Unggah');
};

/* ---------- tes & bank soal (staf/guru) */
window.gambarKelolaTes = function (d, soal, q) {
  St.tes = d; St.soal = soal; var tab = q.tab || 'soal', f = St.tab.soal || '';
  var nav = '<div class="pil">' + [['soal', 'Bank soal'], ['tes', 'Daftar tes'], ['nilai', 'Hasil & penilaian']].map(function (x) { return '<a class="chip ' + (tab === x[0] ? 'on' : '') + '" href="#/tes?tab=' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div>';
  var isi;
  if (tab === 'soal') {
    var l = soal.filter(function (s) { return !f || s.tipe === f; });
    isi = '<div class="ph">' + chips([['', 'Semua tipe'], ['PG', 'Pilihan ganda'], ['isian', 'Isian singkat'], ['esai', 'Esai']], f, 'tabSoal') + '<button class="tbl-btn utm" data-aksi="soalEdit">+ Tambah soal</button></div><section class="panel"><table class="tumpuk-hp"><thead><tr><th>Topik</th><th>Tipe</th><th>Pratinjau soal</th><th>Bobot</th><th></th></tr></thead><tbody>' + l.map(function (s) {
      return '<tr><td><span class="tag k">' + h(s.tag) + '</span></td><td>' + h(s.tipe) + '</td><td>' + h(s.teks.slice(0, 90)) + '<small>' + h(s.guru) + '</small></td><td>' + s.bobot + ' poin</td><td><div class="aksi"><button class="chip" data-aksi="soalEdit" data-id="' + h(s.id) + '">Ubah</button><button class="chip" data-aksi="soalHapus" data-id="' + h(s.id) + '">Hapus</button></div></td></tr>';
    }).join('') + '</tbody></table></section>';
  } else if (tab === 'tes') {
    isi = '<div class="ph"><span></span><button class="tbl-btn utm" data-aksi="tesEdit">+ Susun tes</button></div><section class="panel"><table class="tumpuk-hp"><tbody>' + d.tes.map(function (t) { return '<tr><td><b>' + h(t.judul) + '</b><small>' + h(t.paket) + ' · ' + t.jumlah + ' soal · ' + (t.durasi ? t.durasi + ' mnt' : 'tanpa timer') + '</small></td><td><span class="tag ' + (t.terbit ? 'k' : '') + '">' + (t.terbit ? 'Terbit' : 'Draf') + '</span></td><td class="kanan"><button class="chip" data-aksi="tesEdit" data-id="' + h(t.id) + '">Ubah</button></td></tr>'; }).join('') + '</tbody></table></section>';
  } else isi = '<section class="panel">' + tabelHasil(d.hasil) + '</section>';
  return judul(tab === 'soal' ? 'Bank Soal' : 'Tes', nav) + isi;
};
Aksi.tabSoal = function (t) { St.tab.soal = t.dataset.v; Router.tampil(); };
Aksi.soalEdit = function (t) {
  var s = cari(St.soal, t.dataset.id), o = s.opsi || [];
  modal(s.id ? 'Ubah soal' : 'Soal baru', '<div class="form dua">' + isian('Topic tag', 'tag', s.tag || '', { wajib: 1, ph: 'Aljabar - SPLDV' }) + isian('Tipe', 'tipe', s.tipe, { opsi: [['PG', 'Pilihan ganda'], ['isian', 'Isian singkat'], ['esai', 'Esai + foto']] }) + isian('Teks soal', 'teks', s.teks || '', { area: 1, penuh: 1, wajib: 1 }) +
    [0, 1, 2, 3].map(function (i) { return isian('Opsi ' + 'ABCD'[i] + ' (PG)', 'o' + i, o[i] || ''); }).join('') + isian('Kunci (PG: A–D; isian: pisahkan alternatif dengan |)', 'kunci', s.kunci || '') + isian('Bobot', 'bobot', s.bobot || 10, { tipe: 'number' }) + isian('Pembahasan', 'pembahasan', s.pembahasan || '', { area: 1, penuh: 1 }) + '</div>',
    function (v) { v.id = s.id; v.opsi = [v.o0, v.o1, v.o2, v.o3]; if (v.tipe === 'PG') v.kunci = v.kunci.toUpperCase().trim(); return T('soal.simpan', v, 'Soal tersimpan'); });
};
Aksi.soalHapus = function (t) { var id = t.dataset.id; modal('Hapus soal?', '<p>Soal disembunyikan dari bank soal. Riwayat nilai tetap ada.</p>', function () { return T('soal.hapus', { id: id }, 'Soal dihapus'); }, 'Hapus'); };
Aksi.tesEdit = function (t) {
  var x = cari(St.tes.tes, t.dataset.id);
  Data.ambil('murid.data', {}).then(function (d) {
    modal(x.id ? 'Ubah tes' : 'Susun tes', '<div class="form dua">' + isian('Judul', 'judul', x.judul || '', { wajib: 1, penuh: 1 }) + isian('Paket', 'paketId', x.paketId, { opsi: opsiMurid(d.paket) }) + isian('Timer menit (0 = tanpa)', 'durasi', x.durasi || 0, { tipe: 'number' }) + '<div class="isian penuh">Pilih soal' + banyak('soalIds', St.soal.map(function (s) { return [s.id, s.tag + ' — ' + s.teks.slice(0, 60)]; }), x.soalIds || []) + '</div>' + cek('Terbitkan ke murid', 'terbit', x.terbit) + '</div>', function (v) { v.id = x.id; return T('tes.simpan', v, 'Tes tersimpan'); });
  }, function (er) { roti(er.message); });
};

/* ---------- pengaturan & operator */
Halaman.pengaturan = {
  muat: function (q) { return q.tab === 'akun' ? [['user.list', {}], ['audit.list', {}]] : [['prefs.get', {}]].concat(staf() ? [['setting.get', {}]] : []); },
  gambar: function (d, q) {
    var nav = peran() === 'operator' ? '<div class="pil"><a class="chip ' + (q.tab ? '' : 'on') + '" href="#/pengaturan">Umum</a><a class="chip ' + (q.tab ? 'on' : '') + '" href="#/pengaturan?tab=akun">Konsol Operator</a></div>' : '';
    if (q.tab === 'akun') {
      St.akun = d[0];
      return judul('Konsol Operator', nav) + '<section class="panel" style="margin-bottom:16px"><div class="ph"><h2>Akun Owner & Peran</h2><button class="tbl-btn utm" data-aksi="akun">+ Tambah owner</button></div><table class="tumpuk-hp"><tbody>' + d[0].map(function (u) { return '<tr><td><span class="orang">' + av(u.nama) + '<span><b>' + h(u.nama) + '</b><small>' + h(u.email) + '</small></span></span></td><td><span class="tag ' + (u.peran === 'operator' ? 'k' : 'u') + '">' + h(u.peran) + '</span></td><td><span class="tag">' + (u.aktif ? 'Aktif' : 'Nonaktif') + '</span></td><td class="kanan"><button class="chip" data-aksi="akun" data-id="' + h(u.id) + '">Ubah</button></td></tr>'; }).join('') + '</tbody></table></section>' +
        '<section class="panel"><div class="ph"><h2>Log Audit Sistem</h2><span class="tag k">Rahasia tidak pernah dicatat</span></div><div class="gulung"><table><thead><tr><th>Waktu</th><th>Pengguna</th><th>Peran</th><th>Aksi</th></tr></thead><tbody>' + d[1].map(function (a) { return '<tr><td>' + tgl(a.waktu) + '</td><td>' + h(a.pengguna) + '</td><td>' + h(a.peran) + '</td><td>' + h(a.aksi) + '<small>' + h(a.rincian) + '</small></td></tr>'; }).join('') + '</tbody></table></div></section>';
    }
    var p = d[0], s = d[1];
    var html = judul('Pengaturan', nav) + '<div class="kisi k2"><form class="panel form" data-form="prefs"><h2>Notifikasi saya</h2>' + isian('Email', 'email', p.email) + isian('Nomor WhatsApp', 'wa', p.wa, { ph: '0812…' }) + cek('Terima email dari bimbel', 'setujuEmail', p.setujuEmail) + cek('Terima WhatsApp dari bimbel', 'setujuWa', p.setujuWa) + '<button class="tbl-btn utm">Simpan</button></form>';
    if (s) {
      var v = s.setelan, yn = [['Y', 'Aktif'], ['T', 'Mati']];
      html += '<form class="panel form" data-form="bimbel"><h2>Bimbel & rekening</h2>' + isian('Nama bimbel', 'nama_bimbel', v.nama_bimbel) + isian('Bank', 'rekening_bank', v.rekening_bank) + isian('Nomor rekening', 'rekening_nomor', v.rekening_nomor) + isian('Atas nama', 'rekening_nama', v.rekening_nama) + isian('Alamat aplikasi (untuk tautan)', 'app_url', v.app_url) + '<button class="tbl-btn utm">Simpan</button></form>' +
        '<form class="panel form" data-form="jadwal"><h2>Jadwal tagihan & pengingat</h2>' + isian('Tagihan bulanan otomatis', 'tagihan_otomatis', v.tagihan_otomatis, { opsi: yn }) + isian('Tanggal terbit', 'tagihan_tanggal_terbit', v.tagihan_tanggal_terbit, { tipe: 'number' }) + isian('Tanggal jatuh tempo', 'tagihan_jatuh_tempo', v.tagihan_jatuh_tempo, { tipe: 'number' }) + isian('Email', 'notif_email', v.notif_email, { opsi: yn }) + isian('WhatsApp (Fonnte)', 'notif_wa', v.notif_wa, { opsi: yn }) + isian('Pengingat H-3', 'pengingat_h3', v.pengingat_h3, { opsi: yn }) + isian('Pengingat H-0', 'pengingat_h0', v.pengingat_h0, { opsi: yn }) + isian('Laporan mingguan orang tua', 'laporan_mingguan', v.laporan_mingguan, { opsi: yn }) + '<button class="tbl-btn utm">Simpan</button></form>' +
        '<form class="panel form" data-form="tpl"><h2>Template pesan</h2>' + [['tpl_tagihan', 'Tagihan terbit'], ['tpl_pengingat', 'Pengingat'], ['tpl_lunas', 'Lunas'], ['tpl_tolak', 'Bukti ditolak']].map(function (x) { return isian(x[1], x[0], v[x[0]], { area: 1 }); }).join('') + '<button class="tbl-btn utm">Simpan</button></form>' +
        '<form class="panel form" data-form="rahasia"><h2>Integrasi</h2>' + isian('Token Fonnte' + (s.rahasia.FONNTE_TOKEN ? ' (tersimpan: ' + s.rahasia.FONNTE_TOKEN + ')' : ''), 'FONNTE_TOKEN', '', { tipe: 'password', ph: 'Kosongkan bila tidak diubah' }) + isian('Google Client ID', 'GOOGLE_CLIENT_ID', s.rahasia.GOOGLE_CLIENT_ID) + '<button class="tbl-btn utm">Simpan</button></form>' +
        '<form class="panel form" data-form="uji"><h2>Uji notifikasi</h2>' + isian('Email uji', 'email', '') + isian('Nomor WA uji', 'wa', '') + '<button class="tbl-btn">Kirim uji</button></form>';
    }
    return html + '</div><button class="tbl-btn" data-aksi="keluar">' + ik('keluar') + 'Keluar dari akun</button>';
  }
};
document.addEventListener('submit', function (e) {
  var jenis = e.target.dataset && e.target.dataset.form; if (!jenis) return;
  e.preventDefault(); var v = nilaiForm(e.target), b = $('button', e.target); b.disabled = true;
  var p = jenis === 'prefs' ? ['prefs.simpan', v] : jenis === 'rahasia' ? ['setting.simpan', { rahasia: v }] : jenis === 'uji' ? ['notif.uji', v] : ['setting.simpan', { setelan: v }];
  API.panggil(p[0], p[1]).then(function () { b.disabled = false; roti(jenis === 'uji' ? 'Pesan uji diantrekan' : 'Tersimpan'); }, function (er) { b.disabled = false; roti(er.message); });
});
Aksi.akun = function (t) { var u = cari(St.akun, t.dataset.id); modal(u.id ? 'Ubah akun' : 'Tambah akun', '<div class="form">' + isian('Nama', 'nama', u.nama || '', { wajib: 1 }) + isian('Email Google', 'email', u.email || '', { tipe: 'email', wajib: 1 }) + isian('Peran', 'peran', u.peran || 'owner', { opsi: [['owner', 'Owner'], ['operator', 'Operator (Superadmin)']] }) + cek('Akun aktif', 'aktif', u.aktif !== false) + '</div>', function (v) { v.id = u.id; return T('user.simpan', v, 'Akun tersimpan'); }); };

Halaman.bantuan = {
  gambar: function () {
    var t = [['Cara lanjut menonton', 'Tekan "Lanjutkan" pada kartu paket.'], ['Cara membayar tagihan', 'Menu Tagihan → centang tagihan → unggah bukti transfer → Kirim. Status menjadi "menunggu verifikasi".'], ['Berhenti menerima WA atau email', 'Menu Pengaturan → hapus centang pada Notifikasi saya → Simpan.'], ['Tidak bisa masuk', 'Gunakan akun Google yang emailnya didaftarkan admin bimbel.'], ['Pasang di HP', 'Android: menu ⋮ → Instal aplikasi. iPhone: tombol Bagikan → Tambahkan ke Layar Utama.']];
    return judul('Bantuan') + t.map(function (x) { return '<details class="panel" style="margin-bottom:10px"><summary style="font-weight:700;cursor:pointer">' + x[0] + '</summary><p style="margin-top:8px">' + x[1] + '</p></details>'; }).join('');
  }
};
