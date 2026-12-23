/* mulai.js — layar masuk, halaman verifikasi kwitansi, boot, service worker, mode demo. */
'use strict';
function setelahMasuk(res) {
  if (res.data.gagal) throw new Error('Nama pengguna atau sandi salah.');
  Data.hapus(); API.simpanToken(res.data.token);
  Data.setelahTulis([['auth.boot', {}], ['dash.data', {}]], res.sesudah);
  var b = res.sesudah && res.sesudah[0];
  return (b && b.ok ? Promise.resolve(b.data) : API.panggil('auth.boot', {})).then(function (boot) { Sesi.terapkan(boot); mulaiAplikasi('#/dasbor'); });
}
/* masuk + boot + dasbor dalam SATU panggilan */
function masukDengan(aksi, p) { return API.panggil(aksi, p, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(setelahMasuk).catch(function (er) { roti(er.message); }); }
function mulaiAplikasi(hash) {
  Shell.pasang(); Router.kini = null;
  if (hash && location.hash.length < 3) history.replaceState(null, '', hash);
  Router.tampil();
  var siap = { murid: ['paket', 'tes', 'tagihan'], ortu: ['hasil', 'tagihan'], guru: ['paket', 'catatan', 'tes'], owner: ['tagihan', 'paket', 'catatan'], operator: ['tagihan', 'paket', 'catatan'] }[peran()];
  setTimeout(function () { if (Sesi.boot) siap.forEach(function (id) { Data.siapkan(Halaman[id].muat({})); }); }, 900);
}
window.tampilMasuk = function () {
  var peranDemo = [['murid@contoh.id', 'Murid'], ['ortu@contoh.id', 'Orang Tua'], ['guru@contoh.id', 'Guru'], ['owner@contoh.id', 'Owner'], ['operator@contoh.id', 'Operator']];
  $('#akar').innerHTML = '<div class="masuk"><div class="kotak"><p class="merek"><small>Selamat datang di</small><b>TutorTrack</b></p><h1>Masuk ke ruang belajar Anda</h1><p class="mut kecil">Untuk Murid, Orang Tua, Guru, dan Pemilik Bimbel</p>' +
    (DEMO ? '<p class="tag k" style="justify-self:start">MODE DEMO — data contoh</p><div class="pil">' + peranDemo.map(function (p) { return '<button class="tbl-btn" data-aksi="demo" data-v="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>'
      : '<div id="gbtn" style="min-height:44px"></div><label class="cek"><input type="checkbox" id="ingat"' + (localStorage.getItem('tt_ingat') ? ' checked' : '') + '> Ingat saya di perangkat ini</label><button class="taut" data-aksi="darurat" style="justify-self:start">Akses darurat admin</button>') + '</div></div>';
  if (!DEMO) pasangGoogle();
};
var _gsi;
function pasangGoogle() {
  var skrip = _gsi || (_gsi = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = function () { _gsi = null; gagal(new Error('Skrip Google tidak termuat.')); }; document.head.appendChild(s); }));
  Promise.all([API.panggil('auth.config', {}, { diam: true }), skrip]).then(function (r) {
    var el = $('#gbtn'); if (!el) return;
    if (!r[0].googleClientId) { el.innerHTML = '<p class="kecil">Google Client ID belum diisi. Masuk lewat Akses darurat, lalu isi di Pengaturan.</p>'; return; }
    google.accounts.id.initialize({ client_id: r[0].googleClientId, callback: function (c) { masukDengan('auth.google', { idToken: c.credential }); } });
    google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: 320, locale: 'id' });
  }).catch(function (er) { var el = $('#gbtn'); if (el) el.textContent = er.message; });
}
document.addEventListener('change', function (e) { if (e.target.id === 'ingat') { if (e.target.checked) localStorage.setItem('tt_ingat', '1'); else localStorage.removeItem('tt_ingat'); } });
Aksi.demo = function (t) { masukDengan('auth.demo', { email: t.dataset.v }); };
Aksi.darurat = function () { modal('Akses darurat', '<div class="form">' + isian('Nama pengguna', 'user', 'darurat') + isian('Kata sandi', 'sandi', '', { tipe: 'password', wajib: 1 }) + '</div>', function (v) { return API.panggil('auth.darurat', v, { lengkap: true }).then(setelahMasuk); }, 'Masuk'); };

function halamanKwitansi(kode) {
  $('#akar').innerHTML = '<div class="masuk"><div class="kotak"><p class="merek"><b>TutorTrack</b></p><div id="vk">Memeriksa…</div></div></div>';
  API.panggil('kwitansi.verify', { kode: kode }).then(function (k) {
    $('#vk').innerHTML = k.sah ? '<span class="tag k">Kwitansi asli</span><h1>' + h(k.no) + '</h1><p>' + h(k.bimbel) + '<br>Atas nama ' + h(k.murid) + '<br>' + tgl(k.tanggal) + '<br><b>' + rp(k.total) + '</b></p>' : '<span class="tag m">Tidak sah</span><h1>Kwitansi tidak ditemukan</h1>';
  }, function (er) { $('#vk').textContent = er.message; });
}

(function boot() {
  var siap = DEMO ? new Promise(function (ok, gagal) {
    if (window.DEMO_SERVER) return ok();
    var s = document.createElement('script'); s.src = './js/demo.js?v=1.0.0'; s.onload = ok; s.onerror = gagal; document.head.appendChild(s);
  }) : Promise.resolve();
  siap.then(function () {
    var r = Router.urai();
    if (r.id === 'kwitansi') return halamanKwitansi(r.q.k);
    if (!DEMO) { try { if (!sessionStorage.getItem('tt_warm')) { sessionStorage.setItem('tt_warm', '1'); fetch(CFG.GAS_URL + '?w=1', { mode: 'no-cors' }); } } catch (e) { } }
    if (!API.token) return window.tampilMasuk();
    /* muat ulang tanpa menunggu: tampilkan dari simpanan, segarkan di latar */
    var lama = null; try { lama = JSON.parse(sessionStorage.getItem('tt_boot') || 'null'); } catch (e) { }
    if (lama) { Sesi.terapkan(lama); Data.pulihkan(); mulaiAplikasi(); }
    API.panggil('auth.boot', {}, { diam: !!lama }).then(function (b) {
      var beda = JSON.stringify(b) !== JSON.stringify(lama); Sesi.terapkan(b);
      if (!lama) mulaiAplikasi(); else if (beda) { Shell.pasang(); Router.tampil(); }
    }).catch(function (er) { if (er.code !== 'AUTH_REQUIRED' && !lama) { window.tampilMasuk(); roti(er.message); } });
  });
  if (!DEMO && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () { });
})();
