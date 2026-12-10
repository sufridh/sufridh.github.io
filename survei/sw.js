/* Service worker portal survei.
   - Halaman (HTML): ambil dari jaringan dulu, pakai salinan bila sinyal lemah atau luring.
   - Aset dan data situs (assets/, data/): tampilkan salinan tersimpan, perbarui di latar belakang.
   - Pustaka CDN dan huruf: simpan sekali, pakai terus.
   - Permintaan ke Apps Script (kirim data, peta tim) dan ubin peta tidak pernah disimpan.
   Naikkan VER bila mengubah berkas ini. */
const VER = 'srtw-20261211a';
const HALAMAN = ['./', 'index.html', 'jakarta.html', 'palembang.html', 'surakarta.html', 'makassar.html'];
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VER).then(c => Promise.all(HALAMAN.map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('srtw-') && k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const simpan = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(VER).then(x => x.put(req, c)).catch(() => {}); } return res; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === location.origin) {
    e.respondWith((async () => {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
      try { const res = await fetch(req, { signal: ctl.signal }); clearTimeout(t); return simpan(req, res); }
      catch (err) { clearTimeout(t); return (await caches.match(req, { ignoreSearch: true })) || (await caches.match('index.html')) || Response.error(); }
    })());
    return;
  }
  if (url.origin === location.origin && /\/(assets|data)\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => {
      const baru = fetch(req).then(res => simpan(req, res)).catch(() => hit);
      return hit || baru;
    }));
    return;
  }
  if (CDN.test(req.url)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => simpan(req, res))));
  }
});
