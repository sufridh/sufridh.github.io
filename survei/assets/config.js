/* Konfigurasi situs survei. Diisi setelah Apps Script diterapkan. */
window.SURVEI_CONFIG = {
  /* URL aplikasi web Apps Script (…/exec) */
  api: 'https://script.google.com/macros/s/AKfycbxNcogNnP2b3GKlhldVl-GUrIsDfxpfr-Xlqsf4Y5xREAbVTUSVqzslnq-z3SNVEE_-Xw/exec',
  /* Tautan Google Form kuesioner per kota */
  kuesioner: {
    jakarta: 'https://docs.google.com/forms/d/e/1FAIpQLSfS7EmLnXTZBr_1hRb_KaFJO-N_1UTFCiTSvTtC-MElKbe1zA/viewform',
    palembang: 'https://docs.google.com/forms/d/e/1FAIpQLSfczDd0SSamkqTtSxKo8ckm5N_i6K46IgTvXqBv8JSe62wCIg/viewform',
    surakarta: 'https://docs.google.com/forms/d/e/1FAIpQLSex7CR-VfOYTrc0BJ8F_Os1GH80qpIWmkfeGICA3LgyGb-QIg/viewform',
    makassar: 'https://docs.google.com/forms/d/e/1FAIpQLSezA1FPP7v-5TFY8A47q3-X7kSU9QduX4z1z3fm8oEdSbgyBg/viewform'
  }
};
window.KOTA_SURVEI = {
  jakarta:   { nama: 'Jakarta',   warna: '#b83f1a', ket: 'Transjakarta, Mikrotrans, KRL, MRT, LRT' },
  palembang: { nama: 'Palembang', warna: '#8a5c0c', ket: 'Teman Bus Trans Musi, Feeder LRT, LRT Sumsel' },
  surakarta: { nama: 'Surakarta', warna: '#7b4a2a', ket: 'Batik Solo Trans, Trans Jateng, KRL, KA BIAS' },
  makassar:  { nama: 'Makassar',  warna: '#0f6b78', ket: 'Trans Sulsel, pete-pete' }
};

/* Peta dasar bersama (tanpa kunci API). Dipakai peta tim, peta rekam, dan admin.
   Carto basemaps kini meminta API key, jadi diganti sumber terbuka + otomatis pindah bila gagal. */
window.dasarPeta = function (peta, opsi) {
  const L = window.L; if (!L || !peta) return null;
  const lembut = 'dasar-lembut';
  const DAFTAR = [
    ['Terang (Esri)', 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 16, attribution: '© Esri, HERE, Garmin, © OpenStreetMap' }],
    ['Jalan terang (OSM)', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: lembut, attribution: '© OpenStreetMap' }],
    ['Jalan (Esri)', 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, className: lembut, attribution: '© Esri, HERE, Garmin, OpenStreetMap' }],
    ['Satelit (Esri)', 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '© Esri, Maxar, Earthstar Geographics' }],
    ['Topografi', 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, subdomains: 'abc', attribution: '© OpenStreetMap, SRTM, OpenTopoMap' }]
  ];
  const lap = DAFTAR.map(d => L.tileLayer(d[1], d[2]));
  const peta0 = {}; DAFTAR.forEach((d, i) => { peta0[d[0]] = lap[i]; });
  let aktif = 0, gagal = 0, ok = 0, pilihManual = false;
  const pasang = i => { if (peta.hasLayer(lap[aktif])) peta.removeLayer(lap[aktif]); aktif = i; gagal = 0; ok = 0; lap[i].addTo(peta); };
  lap[0].addTo(peta);
  /* Pindah otomatis ke sumber berikutnya bila ubin gagal dimuat (diblokir, kunci API, luring sebagian). */
  lap.forEach((l, i) => {
    l.on('tileload', () => { if (i === aktif) ok++; });
    l.on('tileerror', () => {
      if (i !== aktif || pilihManual) return;
      gagal++;
      if (gagal >= 4 && ok === 0 && aktif < 2) pasang(aktif + 1);
    });
  });
  const kontrol = L.control.layers(peta0, null, { position: 'topright', collapsed: true }).addTo(peta);
  peta.on('baselayerchange', e => { pilihManual = true; aktif = lap.indexOf(e.layer); });
  return kontrol;
};

/* Simpan halaman, aset, dan data di perangkat agar portal cepat dibuka ulang dan tetap terbuka saat sinyal lemah. */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
