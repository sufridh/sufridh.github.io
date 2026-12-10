/* Aplikasi observasi lapangan per kota. Bergantung pada config.js dan instrumen.js. */
(() => {
'use strict';
const CFG = window.SURVEI_CONFIG, INS = window.INSTRUMEN, KOTA = window.KOTA_SURVEI;
const kota = document.body.dataset.kota, K = KOTA[kota];
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
document.documentElement.style.setProperty('--pri', K.warna);
document.documentElement.style.setProperty('--pri-soft', `color-mix(in srgb, ${K.warna} 12%, #fff)`);

const IC = {
  halte: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18M5 7v13M19 7v13M3 4h18"/><path d="M8 14h8M8 17h8"/></svg>',
  terminal: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V9l9-5 9 5v12"/><path d="M9 21v-6h6v6M3 21h18"/></svg>',
  armada: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 18v3M16 18v3"/><circle cx="8" cy="14.5" r=".8"/><circle cx="16" cy="14.5" r=".8"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-3-7z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  peta: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 6 2 2-.7"/><path d="M9 4l6 2 6-2v9"/><path d="M9 4v14M15 6v7"/><path d="M19 16v6M16 19h6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>'
};

/* ---------------------------------------------------------------- penyimpanan */
const DB_NAME = 'srtw-survei', STORE = 'obs';
const dbp = new Promise((ok, no) => {
  const r = indexedDB.open(DB_NAME, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = async (mode, fn) => { const d = await dbp; return new Promise((ok, no) => { const t = d.transaction(STORE, mode); const s = t.objectStore(STORE); const r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
const simpan = rec => { rec.diubah = Date.now(); return tx('readwrite', s => s.put(rec)); };
const ambil = id => tx('readonly', s => s.get(id));
const hapus = id => tx('readwrite', s => s.delete(id));
const semua = async () => (await tx('readonly', s => s.getAll()) || []).filter(r => r.kota === kota).sort((a, b) => b.diubah - a.diubah);

const PROFIL_KEY = 'srtw-profil';
let profil = null;
try { profil = JSON.parse(localStorage.getItem(PROFIL_KEY) || 'null'); } catch (e) { profil = null; }

/* ---------------------------------------------------------------- utilitas */
const pad = n => String(n).padStart(2, '0');
const jamSekarang = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const tglJam = t => { const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}.${pad(d.getMinutes())}`; };
const detik = s => { if (!s) return null; const [h, m, x] = s.split(':').map(Number); return h * 3600 + m * 60 + (x || 0); };
const uid = () => `${kota.slice(0, 3).toUpperCase()}-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 7)}`;
let toastT;
function toast(msg, ms = 2800) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function periodeSekarang() { const h = new Date().getHours(); return h < 6 ? 'Malam (setelah 19.00)' : h < 9 ? 'Pagi sibuk (06.00–09.00)' : h < 15 ? 'Siang (09.00–15.00)' : h < 19 ? 'Sore sibuk (15.00–19.00)' : 'Malam (setelah 19.00)'; }

async function api(body) {
  if (!CFG.api) throw new Error('Alamat server belum diatur. Hubungi koordinator.');
  const r = await fetch(CFG.api, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Server menolak data.');
  return j;
}

/* ---------------------------------------------------------------- data kota */
let DATA = { sistem: [], trayek: [], halte: [], terminal: [] };
/* Versi data: naikkan bila berkas data/*.json diperbarui agar peramban tidak memakai salinan lama. */
const VDATA = '20261211a';
const dataP = fetch(`data/${kota}.json?v=${VDATA}`).then(r => r.json()).then(d => { DATA = d; }).catch(() => {});

/* ---------------------------------------------------------------- status jaringan */
function statusJaringan() {
  const p = $('#net'); if (!p) return;
  const on = navigator.onLine;
  p.classList.toggle('off', !on);
  p.querySelector('span').textContent = on ? 'Daring' : 'Luring';
}
addEventListener('online', () => { statusJaringan(); kirimAntrean(); });
addEventListener('offline', statusJaringan);

/* ---------------------------------------------------------------- tampilan */
const main = () => $('#app');
function header() {
  $('#top').innerHTML = `<div class="wrap">
    <a class="brand" href="index.html" aria-label="Kembali ke beranda"><i>${IC.halte.replace('stroke-width', 'stroke="#fff" stroke-width')}</i><span>Observasi ${esc(K.nama)}<br><span class="mut small long">Survey Riset Transportasi dan Wellbeing</span></span></a>
    <span class="sp"></span>
    <button class="pill rek hide" id="rekPill" type="button"><i class="dot"></i><span>Merekam</span></button>
    <span class="pill" id="net"><i class="dot"></i><span>Daring</span></span>
  </div>`;
  statusJaringan();
  $('#rekPill').onclick = () => { if (rec && rek.recId === rec.id) { const i = daftarBagian().findIndex(b => b.butir && b.butir.some(x => x.j === 'lintasan')); if (i > 0) pindah(i); } };
}

function viewMasuk() {
  main().innerHTML = `<div class="wrap" style="max-width:560px;padding-top:28px;padding-bottom:40px">
    <h1 style="font-size:30px;margin-bottom:8px">Masuk sebagai surveyor</h1>
    <p class="mut">Data ini disimpan di perangkat Anda dan dicantumkan pada setiap observasi yang Anda kirim.</p>
    <form class="card pad" id="fMasuk" style="margin-top:18px" novalidate>
      <div class="fld"><label class="f req" for="pNama">Nama lengkap</label><input class="in" id="pNama" autocomplete="name" required value="${esc(profil?.nama || '')}"></div>
      <div class="fld"><label class="f req" for="pKode">Kode surveyor</label><input class="in" id="pKode" placeholder="Contoh: ${kota.slice(0, 3).toUpperCase()}-01" required value="${esc(profil?.kode || '')}"><div class="hint">Kode pribadi yang diberikan koordinator lapangan.</div></div>
      <div class="fld"><label class="f req" for="pAkses">Kode akses</label><input class="in" id="pAkses" autocapitalize="characters" required value="${esc(profil?.akses || '')}"><div class="hint">Kode akses tim survei. Tanyakan kepada koordinator bila belum punya.</div></div>
      <div class="err hide" id="pErr"></div>
      <button class="btn pri" style="width:100%;margin-top:6px" type="submit">Masuk</button>
    </form>
  </div>`;
  $('#fMasuk').addEventListener('submit', async e => {
    e.preventDefault();
    const nama = $('#pNama').value.trim(), kode = $('#pKode').value.trim().toUpperCase(), akses = $('#pAkses').value.trim().toUpperCase();
    const err = $('#pErr');
    if (!nama || !kode || !akses) { err.textContent = 'Lengkapi nama, kode surveyor, dan kode akses.'; err.classList.remove('hide'); return; }
    const btn = e.submitter || $('#fMasuk button'); btn.disabled = true; btn.textContent = 'Memeriksa kode akses…';
    let sah = null;
    try {
      if (CFG.api && navigator.onLine) { const r = await fetch(`${CFG.api}?action=cek&kode=${encodeURIComponent(akses)}`); sah = (await r.json()).ok; }
    } catch (x) { sah = null; }
    btn.disabled = false; btn.textContent = 'Masuk';
    if (sah === false) { err.textContent = 'Kode akses tidak berlaku. Periksa kembali atau hubungi koordinator.'; err.classList.remove('hide'); return; }
    profil = { nama, kode, akses };
    localStorage.setItem(PROFIL_KEY, JSON.stringify(profil));
    if (sah === null) toast('Kode akses akan diperiksa saat data dikirim.');
    viewBeranda();
  });
}

async function viewBeranda() {
  const recs = await semua();
  const n = j => recs.filter(r => r.jenis === j && r.status === 'terkirim').length;
  const antre = recs.filter(r => r.status === 'antre' || r.status === 'gagal');
  main().innerHTML = `<div class="wrap" style="padding-top:26px;padding-bottom:48px">
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between;margin-bottom:18px">
      <div><p class="mut" style="margin:0 0 4px">Surveyor: <b style="color:var(--ink)">${esc(profil.nama)}</b> · ${esc(profil.kode)}</p>
      <h1>Pilih objek yang akan diamati</h1></div>
      <button class="btn ghost" id="ganti">Ganti surveyor</button>
    </div>
    ${antre.length ? `<div class="card pad" style="margin-bottom:16px;border-color:color-mix(in srgb,var(--warn) 40%,transparent);background:var(--warn-soft);display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1"><b>${antre.length} observasi belum terkirim.</b><div class="small mut" style="color:#7c4a12">Data aman di perangkat ini dan akan dikirim otomatis saat ada sinyal.</div></div><button class="btn pri" id="kirimSemua">${IC.send}Kirim sekarang</button></div>` : ''}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))">
      ${Object.keys(INS).map(j => `<button class="tile" data-baru="${j}"><span class="ic">${IC[j]}</span><b>${INS[j].nama}</b><span class="mut small">${esc(INS[j].ket)}</span><span class="n">${n(j)} terkirim dari perangkat ini</span></button>`).join('')}
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between;margin:34px 0 10px">
      <div><h2>Peta progres tim</h2><p class="small mut" style="margin:4px 0 0">Lihat lokasi yang sudah diamati surveyor lain agar tidak terjadi pengamatan ganda.</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="petaSaya">${IC.pin}Lokasi saya</button><button class="btn" id="petaMuat">Perbarui</button></div>
    </div>
    <div class="card" style="overflow:hidden">
      <div class="peta-bar"><div class="opts" id="petaFilter">${[['', 'Semua'], ['halte', 'Halte'], ['terminal', 'Terminal'], ['armada', 'Armada'], ['peta', 'Usulan']].map(([v, l], i) => `<label class="opt"><input type="radio" name="pf" value="${v}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('')}</div><span class="small mut" id="petaInfo">Memuat peta…</span></div>
      <div class="peta-bar peta-jalur"><label class="sw"><input type="checkbox" id="jalurTampil" checked><span>Trayek</span></label><div class="cari"><input class="in" id="jalurCari" role="combobox" aria-expanded="false" aria-controls="jalurList" aria-autocomplete="list" inputmode="search" placeholder="Sorot trayek, mis. ${esc((DATA.trayek.find(t => /bus/i.test(t.m)) || DATA.trayek[0] || { k: '1' }).k)}" autocomplete="off"><button class="btn ghost hide" id="jalurHapus" type="button" aria-label="Hapus sorotan">✕</button><div class="cb-list hide" id="jalurList" role="listbox"></div></div></div>
      <div id="peta" style="height:min(62vh,480px)"></div>
      <div class="peta-leg small"><span><i style="background:#2f7d4f"></i>Halte</span><span><i style="background:#3a3a8c"></i>Terminal</span><span><i style="background:#d4841a"></i>Armada</span><span><i style="background:#fff;border:2px solid #1d1b33"></i>Observasi Anda</span>${DATA.halte.length ? '<span><i style="background:#fff;border:1.5px solid #8d88a8;width:8px;height:8px"></i>Halte belum diamati</span>' : ''}<span><b class="ln"></b>Trayek</span><span><b class="ln on"></b>Trayek disorot</span><span><b class="ln usul"></b>Usulan trayek</span><span><i class="dia"></i>Usulan halte/terminal</span></div>
    </div>
    <h2 style="margin:34px 0 10px">Riwayat di perangkat ini</h2>
    <div class="card pad"><div class="list" id="riwayat">${recs.length ? recs.map(baris).join('') : '<p class="mut" style="margin:0">Belum ada observasi. Pilih objek di atas untuk memulai.</p>'}</div></div>
  </div>`;
  $('#ganti').onclick = () => viewMasuk();
  $('#petaMuat').onclick = () => muatPeta(true);
  $('#petaSaya').onclick = lokasiSaya;
  $('#petaFilter').onchange = e => { filterPeta = e.target.value; gambarPeta(); };
  $('#jalurTampil').onchange = e => { tampilJalur = e.target.checked; gambarJalur(); };
  pasangCariJalur();
  $('#jalurHapus').onclick = () => { $('#jalurCari').value = ''; sorot(''); tutupDaftarJalur(); };
  bangunPeta();
  $$('[data-baru]').forEach(b => b.onclick = () => mulai(b.dataset.baru));
  const ks = $('#kirimSemua'); if (ks) ks.onclick = () => kirimAntrean(true);
  $('#riwayat').addEventListener('click', async e => {
    const b = e.target.closest('button[data-aksi]'); if (!b) return;
    const id = b.dataset.id, aksi = b.dataset.aksi;
    if (aksi === 'lanjut') bukaForm(await ambil(id));
    if (aksi === 'kirim') kirimAntrean(true);
    if (aksi === 'hapus') {
      if (b.dataset.yakin) { await hapus(id); toast('Draf dihapus.'); viewBeranda(); }
      else { b.dataset.yakin = '1'; b.textContent = 'Yakin hapus?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.yakin; b.textContent = 'Hapus'; } }, 3500); }
    }
  });
}
function baris(r) {
  const tag = { draf: '<span class="tag neu">Draf</span>', antre: '<span class="tag wait">Menunggu dikirim</span>', mengirim: '<span class="tag wait">Mengirim…</span>', gagal: '<span class="tag bad">Gagal terkirim</span>', terkirim: '<span class="tag ok">Terkirim</span>' }[r.status] || '';
  const judul = `${INS[r.jenis].nama}${r.jenis === 'peta' && r.meta.tipe_usulan ? ' · ' + r.meta.tipe_usulan.replace(/ baru$/, '').toLowerCase() : ''} · ${r.meta.lokasi || r.meta.trayek || 'tanpa nama'}`;
  const aksi = r.status === 'draf' ? `<button class="btn" data-aksi="lanjut" data-id="${esc(r.id)}">Lanjutkan</button><button class="btn ghost bad" data-aksi="hapus" data-id="${esc(r.id)}">Hapus</button>`
    : (r.status === 'gagal' || r.status === 'antre') ? `<button class="btn" data-aksi="kirim" data-id="${esc(r.id)}">Kirim ulang</button>` : '';
  return `<div class="row"><span class="ic" style="width:36px;height:36px;border-radius:10px;background:var(--pri-soft);display:grid;place-items:center;flex:none">${IC[r.jenis].replace('<svg', '<svg style="width:20px;height:20px;stroke:var(--pri)"')}</span>
    <div class="grow"><b>${esc(judul)}</b><div class="small mut">${tglJam(r.dibuat)} · ${r.foto.length} foto${r.error && r.status === 'gagal' ? ' · ' + esc(r.error) : ''}</div></div>${tag}<div class="row-aksi">${aksi}</div></div>`;
}

/* ---------------------------------------------------------------- peta progres tim */
let peta = null, lapTitik = null, lapHalte = null, lapSaya = null, lapJalur = null, lapUsul = null, rendUsul = null, filterPeta = '', petaT = null;
const WARNA_USUL = '#d6336c';
let JALUR = [], jalurP = null, tampilJalur = true, sorotan = '', rendJalur = null;
const WARNA_JALUR = '#8d88a8', WARNA_SOROT = '#1d1b33';
function dekode(s) {
  let i = 0, la = 0, lo = 0; const o = [];
  while (i < s.length) {
    for (let k = 0; k < 2; k++) {
      let sh = 0, r = 0, b;
      do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
      const v = (r & 1) ? ~(r >> 1) : (r >> 1);
      if (k) lo += v; else la += v;
    }
    o.push([la / 1e5, lo / 1e5]);
  }
  return o;
}
function muatJalur() {
  if (!jalurP) jalurP = fetch(`data/${kota}-jalur.json?v=${VDATA}`).then(r => r.json()).then(j => {
    JALUR = (j.t || []).map(t => ({ ...t, ll: t.g.map(dekode) }));
  }).catch(() => { JALUR = []; });
  return jalurP;
}
const rel = m => /kereta|krl|mrt|lrt/i.test(m || '');
function gambarJalur() {
  if (!peta || !lapJalur) return;
  lapJalur.clearLayers();
  if (!tampilJalur && !sorotan) return;
  const redup = !!sorotan;
  JALUR.forEach(t => {
    if (t.k === sorotan || !tampilJalur) return;
    L.polyline(t.ll, { renderer: rendJalur, color: WARNA_JALUR, weight: rel(t.m) ? 2 : 2.5, opacity: redup ? .22 : .5, dashArray: rel(t.m) ? '6 5' : null, lineCap: 'round', interactive: false })
      .addTo(lapJalur);
  });
  const t = JALUR.find(x => x.k === sorotan);
  if (t) {
    L.polyline(t.ll, { renderer: rendJalur, color: '#fff', weight: 9, opacity: .9, lineCap: 'round', interactive: false }).addTo(lapJalur);
    L.polyline(t.ll, { renderer: rendJalur, color: WARNA_SOROT, weight: 5, opacity: .9, dashArray: rel(t.m) ? '10 6' : null, lineCap: 'round', interactive: false }).addTo(lapJalur);
  }
}
let viewSebelum = null;
function sorot(k) {
  if (k && !sorotan && peta) viewSebelum = { c: peta.getCenter(), z: peta.getZoom() };
  const lepas = !k && sorotan;
  sorotan = k;
  const b = $('#jalurHapus'); if (b) b.classList.toggle('hide', !k);
  const ci = $('#jalurCari'); if (ci) { if (k && ci.value !== k) ci.value = k; else if (!k && ci.value) ci.value = ''; }
  if (peta) { peta.closePopup(); hapusHover(); }
  gambarJalur(); gambarPeta();
  const t = JALUR.find(x => x.k === k);
  if (t && peta) peta.fitBounds(L.latLngBounds(t.ll.flat()), { padding: [24, 24] });
  else if (lepas && peta && viewSebelum) { peta.setView(viewSebelum.c, viewSebelum.z, { animate: true }); }
  if (!k) viewSebelum = null;
}

/* ---------- Pilih trayek: daftar sendiri (datalist bawaan sering tidak muncul) ---------- */
let cbIdx = -1, cbItems = [];
const normJ = x => String(x || '').toLowerCase();
function isiDaftarJalur(q) {
  const el = $('#jalurList'); if (!el) return;
  q = normJ(q).trim();
  let a = JALUR.slice();
  if (q) {
    const skor = t => { const k = normJ(t.k), n = normJ(t.n); return k === q ? 0 : k.startsWith(q) ? 1 : k.includes(q) ? 2 : n.includes(q) ? 3 : 9; };
    a = a.map(t => [skor(t), t]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0] || String(x[1].k).localeCompare(String(y[1].k), 'id', { numeric: true })).map(x => x[1]);
  } else a.sort((x, y) => String(x.k).localeCompare(String(y.k), 'id', { numeric: true }));
  cbItems = a.slice(0, 80); cbIdx = -1;
  if (!JALUR.length) el.innerHTML = '<div class="cb-kosong">Data trayek belum dimuat…</div>';
  else if (!a.length) el.innerHTML = '<div class="cb-kosong">Tidak ada trayek yang cocok.</div>';
  else el.innerHTML = cbItems.map((t, i) => `<div class="cb-opt${t.k === sorotan ? ' on' : ''}" role="option" id="cb-${i}" data-i="${i}"><b>${esc(t.k)}</b><span>${esc(t.n)}</span></div>`).join('') + (a.length > 80 ? `<div class="cb-kosong">+${a.length - 80} lainnya, ketik untuk mempersempit</div>` : '');
}
function bukaDaftarJalur(semua) {
  const el = $('#jalurList'), ci = $('#jalurCari'); if (!el || !ci) return;
  isiDaftarJalur(semua ? '' : ci.value);
  el.classList.remove('hide'); ci.setAttribute('aria-expanded', 'true');
  const on = el.querySelector('.cb-opt.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function tutupDaftarJalur() {
  const el = $('#jalurList'), ci = $('#jalurCari'); if (el) el.classList.add('hide'); if (ci) ci.setAttribute('aria-expanded', 'false'); cbIdx = -1;
}
function pilihJalur(k) {
  const ci = $('#jalurCari'); if (ci) { ci.value = k; ci.blur(); }
  tutupDaftarJalur(); sorot(k);
}
function pasangCariJalur() {
  const ci = $('#jalurCari'), el = $('#jalurList'); if (!ci || !el) return;
  /* Fokus/ketuk: tampilkan semua trayek (walau kolom sudah terisi), ketik: saring */
  ci.addEventListener('focus', () => { bukaDaftarJalur(true); try { ci.select(); } catch (e) {} });
  ci.addEventListener('click', () => { if (el.classList.contains('hide')) bukaDaftarJalur(true); });
  ci.addEventListener('input', () => { const v = ci.value.trim(); if (!v && sorotan) sorot(''); bukaDaftarJalur(false); const ex = JALUR.find(x => normJ(x.k) === normJ(v)); if (ex && ex.k !== sorotan && cbItems.length === 1) cbIdx = 0; });
  ci.addEventListener('keydown', e => {
    const buka = !el.classList.contains('hide');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!buka) { bukaDaftarJalur(true); return; }
      if (!cbItems.length) return;
      cbIdx = (cbIdx + (e.key === 'ArrowDown' ? 1 : -1) + cbItems.length) % cbItems.length;
      el.querySelectorAll('.cb-opt').forEach((o, i) => { o.classList.toggle('akt', i === cbIdx); if (i === cbIdx) { o.scrollIntoView({ block: 'nearest' }); ci.setAttribute('aria-activedescendant', o.id); } });
    } else if (e.key === 'Enter') {
      if (buka && cbItems.length) { e.preventDefault(); pilihJalur(cbItems[cbIdx >= 0 ? cbIdx : 0].k); }
    } else if (e.key === 'Escape') { tutupDaftarJalur(); }
  });
  /* Mouse: pilih saat pointerdown (preventDefault menjaga fokus kolom).
     Sentuh: jangan preventDefault agar daftar bisa digulir; pilih hanya bila jari diangkat tanpa bergeser (ketukan). */
  let sx = 0, sy = 0, geser = false, sentuh = false;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { const o = e.target.closest('.cb-opt'); e.preventDefault(); if (o) pilihJalur(cbItems[+o.dataset.i].k); return; }
    sentuh = true; geser = false; sx = e.clientX; sy = e.clientY;
  });
  el.addEventListener('pointermove', e => { if (sentuh && (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8)) geser = true; });
  el.addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse' || !sentuh) return;
    const o = e.target.closest('.cb-opt'); const ok = !geser; sentuh = false;
    if (ok && o) { e.preventDefault(); pilihJalur(cbItems[+o.dataset.i].k); }
  });
  el.addEventListener('pointercancel', () => { geser = true; setTimeout(() => { sentuh = false; }, 400); }); /* peramban mengambil alih untuk menggulir */
  /* Menggulir daftar membuat kolom kehilangan fokus: jangan tutup daftar selama jari masih di daftar */
  ci.addEventListener('blur', () => setTimeout(() => { if (!sentuh && document.activeElement !== ci) tutupDaftarJalur(); }, 150));
  document.addEventListener('pointerdown', e => { if (!el.classList.contains('hide') && !el.contains(e.target) && e.target !== ci) tutupDaftarJalur(); });
  if (!window._escSorot) { window._escSorot = 1; document.addEventListener('keydown', e => { if (e.key === 'Escape' && sorotan && document.activeElement !== $('#jalurCari')) sorot(''); }); }
}

/* ---------- Ketuk/hover trayek di peta: toleransi lebar + pilihan bila tumpang tindih ---------- */
let lapHover = null, hoverK = '', hoverT = 0, popBaru = 0;
function bboxJalur(t) {
  if (t.bb) return t.bb;
  let a = 90, b = 180, c = -90, d = -180;
  t.ll.forEach(ln => ln.forEach(p => { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; }));
  return (t.bb = [a, b, c, d]);
}
function cariJalur(ll, px) {
  if (!peta || !JALUR.length || (!tampilJalur && !sorotan)) return [];
  const tol = px * 360 / (256 * Math.pow(2, peta.getZoom())) * 1.15;
  const pt = peta.latLngToLayerPoint(ll), out = [];
  for (const t of JALUR) {
    if (!tampilJalur && t.k !== sorotan) continue;
    const bb = bboxJalur(t);
    if (ll.lat < bb[0] - tol || ll.lat > bb[2] + tol || ll.lng < bb[1] - tol || ll.lng > bb[3] + tol) continue;
    let dm = Infinity;
    for (const ln of t.ll) for (let i = 1; i < ln.length; i++) {
      const a = ln[i - 1], b = ln[i];
      if (Math.max(a[0], b[0]) < ll.lat - tol || Math.min(a[0], b[0]) > ll.lat + tol || Math.max(a[1], b[1]) < ll.lng - tol || Math.min(a[1], b[1]) > ll.lng + tol) continue;
      const d = L.LineUtil.pointToSegmentDistance(pt, peta.latLngToLayerPoint(a), peta.latLngToLayerPoint(b));
      if (d < dm) dm = d;
    }
    if (dm <= px) out.push({ t, d: dm });
  }
  return out.sort((x, y) => x.d - y.d);
}
let tipJalur = null;
function hapusHover() {
  hoverK = ''; if (lapHover) lapHover.clearLayers();
  if (peta) { if (tipJalur) tipJalur.close(); peta.getContainer().style.cursor = ''; } /* Map.closeTooltip() wajib diberi argumen; tanpa itu melempar galat dan menggagalkan zoom/geser */
}
function pasangKlikJalur() {
  lapHover = L.layerGroup().addTo(peta); hoverK = ''; popBaru = 0; viewSebelum = null;
  const tolK = () => (L.Browser.mobile || L.Browser.touch) ? 20 : 11;
  peta.on('popupopen', () => { popBaru = Date.now(); });
  peta.on('click', e => {
    if (Date.now() - popBaru < 60) return; /* klik ini milik penanda halte/titik, bukan trayek */
    const ci = $('#jalurCari'); if (ci && document.activeElement === ci) ci.blur();
    const h = cariJalur(e.latlng, tolK());
    /* Sudah ada sorotan: ketuk ruang kosong atau jalur yang sama = batalkan sorotan */
    if (sorotan) {
      if (!h.length) { sorot(''); return; }
      if (h.length === 1) { sorot(h[0].t.k === sorotan ? '' : h[0].t.k); return; }
    } else {
      if (!h.length) return;
      if (h.length === 1) { sorot(h[0].t.k); return; }
    }
    const box = document.createElement('div'); box.className = 'jl-pil';
    box.innerHTML = `<div class="jl-jdl">${h.length} trayek di sini, pilih satu</div>` + h.slice(0, 8).map((x, i) => `<button type="button" class="jl-btn${x.t.k === sorotan ? ' on' : ''}" data-k="${i}"><b>${esc(x.t.k)}</b><span>${esc(x.t.n)}${x.t.k === sorotan ? ' · disorot' : ''}</span></button>`).join('') + (sorotan ? '<button type="button" class="jl-btn" data-lepas="1"><b>✕</b><span>Batalkan sorotan</span></button>' : '') + (h.length > 8 ? `<div class="jl-jdl">+${h.length - 8} lainnya. Perbesar peta.</div>` : '');
    box.addEventListener('click', ev => { const b = ev.target.closest('.jl-btn'); if (!b) return; if (b.dataset.lepas) sorot(''); else sorot(h[+b.dataset.k].t.k); });
    /* Daftar bisa lebih tinggi dari peta: batasi tinggi, aktifkan gulir, dan cegah peta merebut gulir/geser */
    box.style.maxHeight = Math.max(140, peta.getSize().y - 90) + 'px';
    box.style.overflowY = 'auto'; box.style.overscrollBehavior = 'contain'; box.style.touchAction = 'pan-y'; box.style.webkitOverflowScrolling = 'touch';
    L.DomEvent.disableScrollPropagation(box);
    ['pointerdown', 'touchstart', 'touchmove', 'mousedown', 'dblclick'].forEach(t => box.addEventListener(t, ev => ev.stopPropagation(), { passive: true }));
    L.popup({ className: 'jl-popup', maxWidth: 280, autoPanPadding: [20, 20] }).setLatLng(e.latlng).setContent(box).openOn(peta);
  });
  if (L.Browser.mobile) return;
  peta.on('mousemove', e => {
    const n = Date.now(); if (n - hoverT < 45) return; hoverT = n;
    if (peta._popup && peta.hasLayer(peta._popup)) return;
    const h = cariJalur(e.latlng, 9);
    const c = peta.getContainer();
    if (!h.length) { if (hoverK) hapusHover(); return; }
    const t = h[0].t; c.style.cursor = 'pointer';
    const info = `<b>${esc(t.k)}</b> · ${esc(t.n)}${h.length > 1 ? ` <span class="mut">(+${h.length - 1} lainnya)</span>` : ''}`;
    if (hoverK !== t.k) {
      hoverK = t.k; lapHover.clearLayers();
      if (t.k !== sorotan) L.polyline(t.ll, { renderer: rendJalur, color: WARNA_SOROT, weight: 4.5, opacity: .75, lineCap: 'round', interactive: false }).addTo(lapHover);
    }
    if (!tipJalur) tipJalur = L.tooltip({ direction: 'top', offset: [0, -8], className: 'jl-tip', opacity: .97 });
    tipJalur.setContent(info).setLatLng(e.latlng); peta.openTooltip(tipJalur);
  });
  peta.on('mouseout', hapusHover);
  peta.on('zoomstart movestart', hapusHover);
}
let TITIK = []; try { TITIK = JSON.parse(localStorage.getItem('srtw-peta-' + kota) || '[]'); } catch (e) { TITIK = []; }
const WJ = { halte: '#2f7d4f', terminal: '#3a3a8c', armada: '#d4841a' };
async function muatPeta(tampil) {
  if (!CFG.api || !profil) return;
  try {
    const r = await fetch(`${CFG.api}?action=peta&kota=${kota}&kode=${encodeURIComponent(profil.akses)}`);
    const j = await r.json();
    if (!j.ok) throw new Error(j.error);
    TITIK = j.titik || [];
    try { localStorage.setItem('srtw-peta-' + kota, JSON.stringify(TITIK)); localStorage.setItem('srtw-peta-t-' + kota, j.waktu); } catch (e) {}
    gambarPeta();
    if (tampil) toast('Peta diperbarui.');
  } catch (x) {
    const el = $('#petaInfo'); if (el) el.textContent = navigator.onLine ? 'Peta belum bisa dimuat. Coba Perbarui.' : 'Luring: menampilkan data peta terakhir.';
  }
}
// Leaflet 1.9.4 dapat menjadwalkan penggambaran ulang kanvas yang sudah dilepas saat peta dihapus; abaikan penggambaran itu.
if (window.L && L.Canvas) { const gambarUlang = L.Canvas.prototype._redraw; L.Canvas.prototype._redraw = function () { if (this._ctx) gambarUlang.call(this); else this._redrawRequest = null; }; }
function hapusPeta(m) { m.stop(); m.remove(); }
function bangunPeta() {
  tipJalur = null;
  if (peta) { hapusPeta(peta); peta = null; }
  const el = $('#peta'); if (!el) return;
  if (!window.L) { el.innerHTML = '<p class="mut" style="padding:20px">Peta tidak dapat dimuat. Periksa koneksi internet lalu muat ulang halaman.</p>'; return; }
  peta = L.map(el, { preferCanvas: true, zoomControl: true });
  window.dasarPeta(peta);
  peta.createPane('jalur').style.zIndex = 350;
  rendJalur = L.canvas({ pane: 'jalur', tolerance: 6 });
  lapJalur = L.layerGroup().addTo(peta);
  peta.createPane('usulan').style.zIndex = 380;
  rendUsul = L.canvas({ pane: 'usulan', tolerance: 6 });
  lapUsul = L.layerGroup().addTo(peta);
  pasangKlikJalur();
  lapHalte = L.layerGroup().addTo(peta); lapTitik = L.layerGroup().addTo(peta); lapSaya = L.layerGroup().addTo(peta);
  muatJalur().then(() => { gambarJalur(); gambarPeta(); if (sorotan) sorot(sorotan); });
  let zLama = peta.getZoom();
  let tHalte = 0;
  peta.on('moveend', () => { const z = peta.getZoom(); if (DATA.halte.length > 300) { clearTimeout(tHalte); if ((z < 15) !== (zLama < 15)) gambarPeta(); else if (z >= 15) tHalte = setTimeout(() => gambarHalte(), 120); } zLama = z; });
  const H = DATA.halte.filter(h => h.la != null);
  if (H.length) {
    const q = (a, f) => { const x = a.slice().sort((m, n) => m - n); return x[Math.min(x.length - 1, Math.max(0, Math.round(f * (x.length - 1))))]; };
    const la = H.map(h => h.la), lo = H.map(h => h.lo);
    peta.fitBounds([[q(la, .05), q(lo, .05)], [q(la, .95), q(lo, .95)]], { padding: [16, 16] });
  }
  else peta.setView({ jakarta: [-6.2, 106.83], palembang: [-2.98, 104.75], surakarta: [-7.566, 110.82], makassar: [-5.14, 119.43] }[kota], 12);
  gambarPeta();
  muatPeta(false);
  clearInterval(petaT); petaT = setInterval(() => { if ($('#peta') && !document.hidden) muatPeta(false); else if (!$('#peta')) clearInterval(petaT); }, 60000);
}
const kunciNama = s => String(s || '').trim().toLowerCase();
function sudahDiamati() {
  const m = new Map();
  TITIK.forEach(t => { if (t.jenis !== 'armada' && t.jenis !== 'peta' && t.lokasi) { const k = t.jenis + '|' + kunciNama(t.lokasi); if (!m.has(k)) m.set(k, []); m.get(k).push(t); } });
  return m;
}
/* Halte belum diamati. Di kota padat (lebih dari 300 halte) hanya halte di sekitar layar yang digambar
   saat peta diperbesar, sehingga peta tetap ringan di ponsel. */
function gambarHalte(S) {
  if (!peta || !lapHalte) return;
  lapHalte.clearLayers();
  if (filterPeta && filterPeta !== 'halte') return;
  S = S || sudahDiamati();
  const padat = DATA.halte.length > 300, rapat = padat && peta.getZoom() < 15;
  const bb = padat && !rapat ? peta.getBounds().pad(0.25) : null;
  DATA.halte.forEach(h => {
    if (h.la == null) return;
    const diJalur = sorotan && h.r && h.r.includes(sorotan);
    if (!diJalur && (rapat || (bb && !bb.contains([h.la, h.lo])))) return;
    if (S.has('halte|' + kunciNama(h.n))) return;
    L.circleMarker([h.la, h.lo], diJalur ? { radius: 4.5, color: WARNA_SOROT, weight: 2, fillColor: '#fff', fillOpacity: 1 } : { radius: 3, color: WARNA_JALUR, weight: 1.2, opacity: sorotan ? .35 : .8, fillColor: '#fff', fillOpacity: sorotan ? .35 : .9 })
      .bindTooltip(esc(h.n) + ' · belum diamati' + (h.q === 'C' ? ' · lokasi perkiraan' : '') + (h.r && h.r.length ? '<br><span style="opacity:.7">' + esc(h.r.slice(0, 6).join(', ')) + (h.r.length > 6 ? '…' : '') + '</span>' : '')).addTo(lapHalte);
  });
}
function gambarPeta() {
  if (!peta) return;
  lapTitik.clearLayers(); if (lapUsul) lapUsul.clearLayers();
  const kodeAda = new Set(JALUR.map(x => String(x.k).toLowerCase()));
  const S = sudahDiamati();
  const rapat = DATA.halte.length > 300 && peta.getZoom() < 15;
  gambarHalte(S);
  const usulJalur = t => t.jalur && (t.jenis === 'peta' || (t.jenis === 'armada' && JALUR.length && !kodeAda.has(String(t.trayek || '').toLowerCase())));
  if (!filterPeta || filterPeta === 'peta') TITIK.forEach(t => {
    const saya = profil && t.kode === profil.kode;
    const info = `<b>Usulan ${t.jenis === 'peta' ? esc((t.tipe || '').replace(/ baru$/, '').toLowerCase()) : 'trayek'}: ${esc(t.trayek || '')}${t.trayek && t.lokasi ? ' · ' : ''}${esc(t.jenis === 'peta' ? t.lokasi || '' : '')}</b><br>${esc(t.kode)} · ${esc(t.surveyor)}${saya ? ' (Anda)' : ''}<br>${tglJam(t.diterima)} · belum diverifikasi`;
    if (usulJalur(t)) {
      let ll; try { ll = dekode(t.jalur); } catch (e) { ll = []; }
      if (ll.length > 1) {
        L.polyline(ll, { renderer: rendUsul, color: '#fff', weight: 8, opacity: .95, interactive: false }).addTo(lapUsul);
        L.polyline(ll, { renderer: rendUsul, color: WARNA_USUL, weight: 4, dashArray: '9 6', lineCap: 'round' }).bindTooltip(info, { sticky: true }).addTo(lapUsul);
      }
    }
    if (t.jenis === 'peta' && !/trayek/i.test(t.tipe || '') && t.lat !== '' && t.lat != null)
      L.marker([+t.lat, +t.lon], { icon: L.divIcon({ className: 'usul-ic' + (saya ? ' saya' : ''), html: '<i></i>', iconSize: [18, 18] }), keyboard: false }).bindPopup(info).addTo(lapUsul);
  });
  const L2 = TITIK.filter(t => t.jenis !== 'peta' && (!filterPeta || t.jenis === filterPeta));
  L2.forEach(t => {
    let ll = t.lat !== '' && t.lat != null ? [+t.lat, +t.lon] : null;
    if (!ll && t.jenis === 'halte') { const h = DATA.halte.find(x => kunciNama(x.n) === kunciNama(t.lokasi)); if (h && h.la != null) ll = [h.la, h.lo]; }
    if (!ll) return;
    const saya = profil && t.kode === profil.kode;
    L.circleMarker(ll, { radius: saya ? 8.5 : 7.5, color: saya ? '#1d1b33' : '#fff', weight: saya ? 3 : 2, fillColor: WJ[t.jenis], fillOpacity: 1 })
      .bindPopup(`<b>${esc(INS[t.jenis].nama)} · ${esc(t.lokasi || t.trayek || '')}</b><br>${t.jenis === 'armada' && t.trayek ? 'Trayek ' + esc(t.trayek) + '<br>' : ''}${esc(t.kode)} · ${esc(t.surveyor)}${saya ? ' (Anda)' : ''}<br>${tglJam(t.diterima)}`).addTo(lapTitik);
  });
  const nH = [...S.keys()].filter(k => k.startsWith('halte|')).length, nT = [...S.keys()].filter(k => k.startsWith('terminal|')).length;
  const nU = TITIK.filter(t => t.jenis === 'peta').length;
  const nA = TITIK.filter(t => t.jenis === 'armada').length, nSaya = TITIK.filter(t => profil && t.kode === profil.kode).length;
  const tw = localStorage.getItem('srtw-peta-t-' + kota);
  const el = $('#petaInfo');
  if (el) el.textContent = `${nH} halte${DATA.halte.length ? ' dari ' + DATA.halte.length.toLocaleString('id-ID') : ''} · ${nT} terminal · ${nA} perjalanan armada${nU ? ` · ${nU} usulan` : ''} · ${nSaya} milik Anda${tw ? ' · diperbarui ' + tglJam(tw).split(' ')[1] : ''}${rapat ? ' · perbesar peta untuk melihat halte yang belum diamati' : ''}`;
}
function lokasiSaya() {
  if (!peta || !navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(p => {
    lapSaya.clearLayers();
    const ll = [p.coords.latitude, p.coords.longitude];
    L.circle(ll, { radius: p.coords.accuracy, color: '#2563eb', weight: 1, fillOpacity: .08 }).addTo(lapSaya);
    L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1 }).bindTooltip('Posisi Anda').addTo(lapSaya);
    peta.setView(ll, 16);
  }, () => toast('Lokasi belum didapat. Izinkan akses lokasi di browser.'), { enableHighAccuracy: true, timeout: 15000 });
}
function peringatanGanda() {
  if (rec && rec.jenis === 'peta') { hintUsulan(); return; }
  const el = $('#lokHint'); if (!el || !rec || rec.jenis === 'armada') return;
  const L2 = sudahDiamati().get(rec.jenis + '|' + kunciNama(rec.meta.lokasi)) || [];
  const lain = L2;
  if (lain.length) {
    const t = lain[lain.length - 1];
    el.innerHTML = `<span class="tag wait">Sudah diamati</span> oleh ${esc(t.kode)} (${esc(t.surveyor)}) pada ${tglJam(t.diterima)}${lain.length > 1 ? ` dan ${lain.length - 1} observasi lain` : ''}. Pastikan dengan koordinator sebelum melanjutkan.`;
  } else el.textContent = DATA.halte.length ? 'Daftar berasal dari data trayek aktif; nama yang belum ada boleh ditulis langsung.' : '';
}

/* ---------------------------------------------------------------- formulir */
let rec = null, bagianAktif = 0, simpanT = null;
async function mulai(jenis) {
  rec = { id: uid(), kota, jenis, status: 'draf', dibuat: Date.now(), mulai: new Date().toISOString(),
          meta: { periode: periodeSekarang() }, jawaban: {}, foto: [] };
  await simpan(rec);
  bukaForm(rec);
  ambilLokasi();
}
function simpanNanti() { clearTimeout(simpanT); simpanT = setTimeout(() => rec && simpan(rec), 400); }

const TIPE_USULAN = [['trayek', 'Trayek baru'], ['halte', 'Halte atau titik henti baru'], ['terminal', 'Terminal atau sub-terminal baru']];
const tipeSlug = r => (TIPE_USULAN.find(t => t[1] === ((r && r.meta.tipe_usulan) || '')) || [''])[0];
const jenisHalte = r => /^Tempat perhentian/.test((r && r.meta.jenis_lokasi) || '') ? 'tpb' : 'halte';
function bagianRec() { return INS[rec.jenis].bagian.map((b, i) => ({ ...b, id: 'b' + i })).filter(b => (!b.khusus || b.khusus === tipeSlug(rec)) && (!b.lokasi || b.lokasi === jenisHalte(rec))); }
function daftarBagian() { return [{ judul: 'Identitas', id: '_id' }, ...bagianRec(), { judul: 'Periksa dan kirim', id: '_akhir' }]; }

function bukaForm(r, ke = 0) {
  if (rek.watch != null && rek.recId !== r.id) hentikanRekam('jeda');
  rec = r; bagianAktif = 0;
  const B = daftarBagian();
  main().innerHTML = `<div class="wrap" style="padding-top:14px">
      <div style="display:flex;align-items:center;gap:10px"><button class="btn ghost" id="keluar" style="padding-left:0">${IC.back}Simpan dan keluar</button><span class="sp" style="flex:1"></span><span class="small mut" id="simpanInfo">Tersimpan otomatis</span></div>
      <h1 style="font-size:26px;margin:4px 0 10px">${rec.jenis === 'peta' ? 'Tambah ke peta' : 'Observasi ' + INS[rec.jenis].nama.toLowerCase()}</h1>
      <div class="prog"><i id="progBar"></i></div>
      <nav class="steps" id="steps">${B.map((b, i) => `<button data-i="${i}">${i + 1}. ${esc(b.judul)}</button>`).join('')}</nav>
    </div>
    <div class="wrap" style="padding-bottom:28px">${B.map((b, i) => `<section class="card pad sec" data-i="${i}" ${i ? 'hidden' : ''}>${renderBagian(b)}</section>`).join('')}</div>
    <div class="bar-bottom"><div class="wrap"><button class="btn" id="prev">Sebelumnya</button><span class="small mut" id="posInfo"></span><button class="btn pri" id="next">Berikutnya</button></div></div>`;
  $('#keluar').onclick = async () => { const jeda = rek.watch != null; if (jeda) hentikanRekam('jeda'); await simpan(rec); rec = null; toast(jeda ? 'Draf disimpan. Rekaman lintasan dijeda.' : 'Draf disimpan.'); viewBeranda(); };
  $('#steps').onclick = e => { const b = e.target.closest('button'); if (b) pindah(+b.dataset.i); };
  $('#prev').onclick = () => pindah(bagianAktif - 1);
  $('#next').onclick = () => bagianAktif === B.length - 1 ? kirim() : pindah(bagianAktif + 1);
  pindah(Math.min(ke, B.length - 1), true);
  refreshFoto(); tandai(); renderKedatangan(); renderLintasan(); peringatanGanda();
  muatJalur().then(() => { cekTrayekBaru(); gambarRekam(); });
  if (navigator.onLine) muatPeta(false).then(() => { peringatanGanda(); cekTrayekBaru(); });
}

function pindah(i, awal) {
  const B = daftarBagian(); i = Math.max(0, Math.min(B.length - 1, i)); bagianAktif = i;
  $$('.sec').forEach(s => s.hidden = +s.dataset.i !== i);
  $$('#steps button').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  const on = $(`#steps button[data-i="${i}"]`); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: awal ? 'auto' : 'smooth' });
  $('#prev').disabled = i === 0; $('#next').disabled = false;
  $('#next').innerHTML = i === B.length - 1 ? `${IC.send}Kirim observasi` : 'Berikutnya';
  $('#posInfo').textContent = `${i + 1} dari ${B.length}`;
  if (B[i].id === '_akhir') renderAkhir();
  const lp = $(`.sec[data-i="${i}"] #ltsPeta`); if (lp) petaRekam();
  if (!awal) window.scrollTo({ top: 0, behavior: 'smooth' });
}

const optHTML = (name, opsi, nilai, tipe = 'radio') => `<div class="opts">${opsi.map(o => `<label class="opt"><input type="${tipe}" name="${esc(name)}" value="${esc(o)}" ${(tipe === 'radio' ? nilai === o : (nilai || []).includes(o)) ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`;
const fotoTools = (key, wajib, label = 'Tambah foto') => `<label class="btn" style="position:relative">${IC.cam}${label}${wajib ? ' <span class="tag bad" style="margin-left:2px">wajib</span>' : ''}<input type="file" accept="image/*" multiple data-foto="${esc(key)}" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>`;

function renderBagian(b) {
  if (b.id === '_id') return renderIdentitas();
  if (b.id === '_akhir') return '<div id="akhir"></div>';
  return `<h2 style="margin-bottom:4px">${esc(b.judul)}</h2>${b.ket ? `<p class="mut small">${esc(b.ket)}</p>` : ''}<div style="margin-top:8px">${b.butir.map(renderButir).join('')}</div>`;
}

function renderIdentitas() {
  const I = INS[rec.jenis].identitas, m = rec.meta, arm = !!I.armada;
  const sistem = DATA.sistem.length ? DATA.sistem : [];
  const f = [];
  if (I.usulan) return renderIdentitasUsulan();
  if (arm) {
    f.push(`<div class="fld"><label class="f req">Sistem layanan</label>${optHTML('m:sistem', sistem, m.sistem)}</div>`);
    f.push(`<div class="fld"><label class="f req" for="mTrayek">Kode trayek/koridor</label><input class="in" id="mTrayek" data-meta="trayek" data-combo="trayek" value="${esc(m.trayek || '')}" placeholder="Contoh: 1, 9A, JAK.01, K2"><div class="hint" id="trHint"></div></div>`);
    f.push(`<div class="grid g2" style="gap:0 14px"><div class="fld"><label class="f" for="mArah">Arah/tujuan akhir</label><input class="in" id="mArah" data-meta="arah" value="${esc(m.arah || '')}"></div>
      <div class="fld"><label class="f" for="mNo">Nomor lambung atau pelat</label><input class="in" id="mNo" data-meta="nomor_armada" value="${esc(m.nomor_armada || '')}" autocapitalize="characters"></div></div>`);
    f.push(`<div class="fld"><label class="f">Jenis kendaraan</label>${optHTML('m:jenis_kendaraan', ['Bus besar (12 m atau lebih)', 'Bus sedang', 'Mikrobus', 'Angkot/minibus', 'Kereta/LRT/MRT'], m.jenis_kendaraan)}</div>`);
    f.push(`<div class="grid g2" style="gap:0 14px"><div class="fld"><label class="f req" for="mLok">Halte naik</label><input class="in" id="mLok" data-meta="lokasi" data-combo="halte" value="${esc(m.lokasi || '')}"></div>
      <div class="fld"><label class="f" for="mTurun">Halte turun</label><input class="in" id="mTurun" data-meta="halte_turun" data-combo="halte" value="${esc(m.halte_turun || '')}"></div></div>`);
  } else {
    f.push(`<div class="fld"><label class="f req" for="mLok">${esc(I.lokasi)}</label><input class="in" id="mLok" data-meta="lokasi" data-combo="${I.lokasiDaftar}" value="${esc(m.lokasi || '')}" placeholder="Ketik untuk mencari, atau tulis nama baru"><div class="hint" id="lokHint">${DATA.halte.length ? 'Daftar berasal dari data trayek aktif; nama yang belum ada boleh ditulis langsung.' : ''}</div></div>`);
    f.push(`<div class="fld"><label class="f">Jenis ${I.lokasi.split(' ')[1]}</label>${optHTML('m:jenis_lokasi', I.jenisLokasi, m.jenis_lokasi)}</div>`);
    f.push(`<div class="fld"><label class="f">Sistem layanan yang singgah</label>${optHTML('m:sistem', sistem, (m.sistem || '').split('; ').filter(Boolean), 'checkbox')}</div>`);
    f.push(`<div class="fld"><label class="f" for="mTrayek">Kode trayek yang singgah</label><input class="in" id="mTrayek" data-meta="trayek" value="${esc(m.trayek || '')}" placeholder="Pisahkan dengan koma, contoh: 1, 1A, 9"><div class="hint">Terisi otomatis bila nama halte dipilih dari daftar; periksa dan sesuaikan dengan papan di lokasi.</div></div>`);
  }
  f.push(`<div class="grid g2" style="gap:0 14px"><div class="fld"><label class="f">Periode</label>${optHTML('m:periode', ['Pagi sibuk (06.00–09.00)', 'Siang (09.00–15.00)', 'Sore sibuk (15.00–19.00)', 'Malam (setelah 19.00)'], m.periode)}</div>
    <div class="fld"><label class="f">Cuaca</label>${optHTML('m:cuaca', ['Cerah', 'Berawan', 'Hujan ringan', 'Hujan lebat'], m.cuaca)}</div></div>`);
  f.push(gpsBlok(false, 'Lokasi dipakai koordinator untuk memeriksa titik pengamatan. Izinkan akses lokasi bila browser meminta.'));
  f.push(fotoBlok(arm ? 'Foto armada dari luar' : 'Foto tampak umum', !arm, arm ? 'Usahakan nomor lambung atau pelat terbaca.' : 'Ambil dari jarak yang memperlihatkan seluruh halte/terminal dan papan namanya.'));
  return `<h2 style="margin-bottom:14px">Identitas pengamatan</h2>${f.join('')}`;
}
const gpsBlok = (wajib, hint) => `<div class="fld"><label class="f ${wajib ? 'req' : ''}">Lokasi GPS</label><div class="card" style="padding:12px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;box-shadow:none"><span style="color:var(--pri)">${IC.pin.replace('<svg', '<svg style="width:22px;height:22px"')}</span><span class="grow small" id="gpsInfo" style="flex:1">${gpsTeks()}</span><button class="btn" type="button" data-aksi="gps">Perbarui lokasi</button></div><div class="hint">${hint}</div></div>`;
const fotoBlok = (judul, wajib, hint) => `<div class="fld"><label class="f ${wajib ? 'req' : ''}">${judul}</label><div class="hint" style="margin:0 0 8px">${hint}</div>${fotoTools('foto_umum', wajib, 'Ambil foto')}<div class="photos" data-ph="foto_umum"></div></div>`;

function renderIdentitasUsulan() {
  const m = rec.meta, tp = tipeSlug(rec), f = [];
  f.push(`<div class="fld"><label class="f req">Yang ingin ditambahkan</label>${optHTML('m:tipe_usulan', TIPE_USULAN.map(t => t[1]), m.tipe_usulan)}</div>`);
  if (!tp) return `<h2 style="margin-bottom:6px">Tambah ke peta</h2><p class="mut small" style="margin-bottom:14px">Usulan langsung tampil di peta tim sebagai data yang belum diverifikasi. Koordinator memeriksanya sebelum dimasukkan ke peta resmi.</p>${f.join('')}`;
  if (tp === 'trayek') {
    f.push(`<div class="grid g2" style="gap:0 14px"><div class="fld"><label class="f" for="mTrayek">Kode trayek</label><input class="in" id="mTrayek" data-meta="trayek" data-combo="trayek" value="${esc(m.trayek || '')}" placeholder="Seperti tertulis di armada, mis. K7 atau 05A"><div class="hint" id="trHint">Kosongkan bila trayek tidak berkode.</div></div>
      <div class="fld"><label class="f req" for="mLok">Nama trayek atau rute</label><input class="in" id="mLok" data-meta="lokasi" value="${esc(m.lokasi || '')}" placeholder="Asal – tujuan, mis. Terminal Kertapati – Pasar 16 Ilir"></div></div>`);
    f.push(`<div class="fld"><label class="f">Sistem layanan</label>${optHTML('m:sistem', [...DATA.sistem, 'Angkutan tidak resmi/lainnya'], m.sistem)}</div>`);
    f.push(`<div class="fld"><label class="f">Jenis kendaraan</label>${optHTML('m:jenis_kendaraan', ['Bus besar (12 m atau lebih)', 'Bus sedang', 'Mikrobus', 'Angkot/minibus'], m.jenis_kendaraan)}</div>`);
    f.push(`<div class="fld"><label class="f" for="mOp">Operator</label><input class="in" id="mOp" data-meta="operator" value="${esc(m.operator || '')}" placeholder="Bila tertulis di armada atau diketahui dari petugas"></div>`);
    f.push(gpsBlok(false, 'Posisi awal saat mulai merekam. Lintasan direkam di bagian berikutnya.'));
    f.push(fotoBlok('Foto armada', false, 'Usahakan kode trayek, papan rute, atau nomor lambung terbaca.'));
  } else {
    const jl = tp === 'halte' ? ['Halte BRT (platform tinggi/tertutup)', 'Halte bus (shelter terbuka)', 'Titik henti dengan rambu saja', 'Titik henti tidak resmi (tanpa rambu)', 'Lainnya'] : INS.terminal.identitas.jenisLokasi;
    f.push(`<div class="fld"><label class="f req" for="mLok">Nama ${tp === 'halte' ? 'halte atau titik henti' : 'terminal'}</label><input class="in" id="mLok" data-meta="lokasi" data-combo="${tp}" value="${esc(m.lokasi || '')}" placeholder="${tp === 'halte' ? 'Seperti di papan nama, atau nama tempat terdekat' : 'Seperti di papan nama'}"><div class="hint" id="lokHint"></div></div>`);
    f.push(`<div class="fld"><label class="f">Jenis ${tp === 'halte' ? 'titik henti' : 'terminal'}</label>${optHTML('m:jenis_lokasi', jl, m.jenis_lokasi)}</div>`);
    f.push(`<div class="fld"><label class="f" for="mTrayek">Trayek yang singgah</label><input class="in" id="mTrayek" data-meta="trayek" value="${esc(m.trayek || '')}" placeholder="Pisahkan dengan koma, mis. K2, K5"></div>`);
    f.push(gpsBlok(true, `Berdiri tepat di ${tp === 'halte' ? 'titik henti' : 'gerbang atau area naik terminal'}, lalu tekan Perbarui lokasi sampai akurasinya di bawah 20 m.`));
    f.push(fotoBlok('Foto lokasi', true, 'Perlihatkan papan nama, rambu, atau ciri tempat agar mudah ditemukan.'));
  }
  return `<h2 style="margin-bottom:14px">Identitas usulan</h2>${f.join('')}`;
}
function gpsTeks() {
  const m = rec.meta;
  if (m.lat == null) return m.gpsErr ? `<span style="color:var(--bad)">${esc(m.gpsErr)}</span>` : 'Mencari lokasi…';
  return `<b>${(+m.lat).toFixed(6)}, ${(+m.lon).toFixed(6)}</b> · akurasi ±${Math.round(m.akurasi)} m${m.akurasi > 50 ? ' <span class="tag wait">kurang akurat</span>' : ''}`;
}
function ambilLokasi() {
  if (!navigator.geolocation) { rec.meta.gpsErr = 'Perangkat tidak mendukung GPS.'; return; }
  const el = $('#gpsInfo'); if (el) el.textContent = 'Mencari lokasi…';
  navigator.geolocation.getCurrentPosition(p => {
    Object.assign(rec.meta, { lat: p.coords.latitude, lon: p.coords.longitude, akurasi: p.coords.accuracy, gpsWaktu: new Date().toISOString(), gpsErr: '' });
    simpanNanti(); const e = $('#gpsInfo'); if (e) e.innerHTML = gpsTeks();
  }, err => {
    rec.meta.gpsErr = err.code === 1 ? 'Akses lokasi ditolak. Aktifkan izin lokasi di browser.' : 'Lokasi belum didapat. Coba lagi di tempat terbuka.';
    const e = $('#gpsInfo'); if (e) e.innerHTML = gpsTeks();
  }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 });
}

function renderButir(b) {
  const v = rec.jawaban[b.id], cat = rec.jawaban[b.id + '__catatan'];
  let input = '';
  if (b.j === 'pilih') input = optHTML(b.id, b.o, v);
  else if (b.j === 'cek') input = optHTML(b.id, b.o, v || [], 'checkbox');
  else if (b.j === 'angka') input = `<div class="num"><input class="in" type="number" inputmode="decimal" min="0" data-id="${b.id}" value="${esc(v ?? '')}"><span class="unit">${esc(b.unit || '')}</span></div>`;
  else if (b.j === 'waktu') input = `<div class="time"><input class="in" type="time" step="1" data-id="${b.id}" value="${esc(v || '')}"><button class="btn" type="button" data-sekarang="${b.id}">${IC.clock}Sekarang</button></div>`;
  else if (b.j === 'skala') input = `<div class="scale">${Array.from({ length: b.max - b.min + 1 }, (_, i) => b.min + i).map(n => `<label class="opt"><input type="radio" name="${b.id}" value="${n}" ${String(v) === String(n) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div><div class="scale-l"><span>${esc(b.label[0])}</span><span>${esc(b.label[1])}</span></div>`;
  else if (b.j === 'lintasan') return `<div class="item" data-item="${b.id}"><div class="item-h"><b>${esc(b.t)}</b>${b.ref ? `<span class="ref">${esc(b.ref)}</span>` : ''}</div><p class="small mut">${esc(b.h)}</p><div id="lts"></div></div>`;
  else if (b.j === 'kedatangan') return `<div class="item" data-item="${b.id}"><div class="item-h"><b>${esc(b.t)}</b>${b.ref ? `<span class="ref">${esc(b.ref)}</span>` : ''}</div><p class="small mut">${esc(b.h)}</p><div id="kdt"></div><div class="tools"><button class="btn pri" type="button" data-aksi="tiba">${IC.plus}Armada tiba sekarang</button></div><div class="small mut" id="kdtRingkas" style="margin-top:10px"></div></div>`;
  const wajibCat = b.catatanWajib && v === b.catatanWajib;
  return `<div class="item" data-item="${b.id}">
    <div class="item-h"><b>${esc(b.t)}</b>${b.ref ? `<span class="ref">${esc(b.ref)}</span>` : ''}</div>
    ${b.h ? `<p class="small mut" style="margin-top:-4px">${esc(b.h)}</p>` : ''}
    ${input}
    ${b.n ? `<div class="num" style="margin-top:10px"><span class="unit" style="min-width:fit-content">${esc(b.n.t)}</span><input class="in" type="number" inputmode="decimal" min="0" data-id="${b.id}__n" value="${esc(rec.jawaban[b.id + '__n'] ?? '')}" style="max-width:110px"><span class="unit">${esc(b.n.unit || '')}</span></div>` : ''}
    <div class="tools">${b.foto ? fotoTools(b.id, b.foto === 2) : ''}<button class="btn" type="button" data-catat="${b.id}">${IC.note}Catatan</button></div>
    <div class="photos" data-ph="${b.id}"></div>
    <div class="fld ${cat || wajibCat ? '' : 'hide'}" data-cat="${b.id}" style="margin:10px 0 0"><textarea class="in" data-id="${b.id}__catatan" placeholder="${wajibCat ? 'Wajib diisi: jelaskan apa yang teramati' : 'Tulis keterangan tambahan'}">${esc(cat || '')}</textarea></div>
  </div>`;
}

let autoTr = '';
function onInput(e) {
  if (!rec) return;
  const t = e.target;
  if (t.dataset.foto && e.type === 'change') { tambahFoto(t.dataset.foto, t.files); t.value = ''; return; }
  if (t.dataset.meta) {
    rec.meta[t.dataset.meta] = t.value;
    if (t.dataset.meta === 'lokasi' && rec.jenis === 'halte') {
      const h = DATA.halte.find(x => x.n.toLowerCase() === t.value.trim().toLowerCase());
      if (h) {
        rec.meta.ref_lat = h.la; rec.meta.ref_lon = h.lo;
        const tr = $('#mTrayek'), auto = (h.r || []).join(', ');
        /* isi otomatis bila kolom trayek kosong atau masih berisi isian otomatis sebelumnya (bukan ketikan surveyor) */
        if (tr && auto && (!rec.meta.trayek || rec.meta.trayek === autoTr)) { rec.meta.trayek = auto; autoTr = auto; tr.value = auto; }
      }
    }
    if (t.dataset.meta === 'lokasi') peringatanGanda();
    if (t.dataset.meta === 'trayek') cekTrayekBaru();
    simpanNanti(); tandai(); return;
  }
  if (t.name && t.name.startsWith('m:')) {
    const k = t.name.slice(2);
    if (t.type === 'checkbox') rec.meta[k] = $$(`input[name="${CSS.escape(t.name)}"]:checked`).map(x => x.value).join('; ');
    else rec.meta[k] = t.value;
    if (k === 'tipe_usulan') { simpan(rec).then(() => bukaForm(rec)); return; }
    if (k === 'jenis_lokasi' && rec.jenis === 'halte' && INS.halte.bagian.some(b => b.lokasi)) { const y = scrollY; simpan(rec).then(() => { bukaForm(rec); scrollTo(0, y); }); return; }
    simpanNanti(); return;
  }
  if (t.dataset.henti != null) { const h = (rec.jawaban.lintasan || {}).henti?.[+t.dataset.henti]; if (h) { h.nama = t.value; simpanNanti(); if (e.type === 'change') gambarRekam(); } return; }
  if (t.dataset.kdt != null) {
    const row = rec.jawaban.kedatangan[+t.dataset.kdt]; if (!row) return;
    row[t.dataset.f] = t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value;
    simpanNanti(); ringkasKedatangan(); return;
  }
  if (t.dataset.id) { rec.jawaban[t.dataset.id] = t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value; simpanNanti(); tandai(); return; }
  if (t.name && t.name.startsWith('k:')) {
    const [, i, f] = t.name.split(':'); const row = (rec.jawaban.kedatangan || [])[+i]; if (row) { row[f] = t.value; simpanNanti(); }
    return;
  }
  if (t.name) {
    if (t.type === 'checkbox') rec.jawaban[t.name] = $$(`input[name="${CSS.escape(t.name)}"]:checked`).map(x => x.value);
    else {
      rec.jawaban[t.name] = t.value;
      const b = cariButir(t.name);
      if (b && b.catatanWajib) { const box = $(`[data-cat="${t.name}"]`); if (box && t.value === b.catatanWajib) { box.classList.remove('hide'); box.querySelector('textarea').placeholder = 'Wajib diisi: jelaskan apa yang teramati'; } }
    }
    simpanNanti(); tandai();
  }
}
function cariButir(id) { for (const b of INS[rec.jenis].bagian) for (const x of b.butir) if (x.id === id) return x; return null; }

function onClick(e) {
  if (!rec) return;
  const c = e.target.closest('[data-catat]');
  if (c) { const box = $(`[data-cat="${c.dataset.catat}"]`); box.classList.toggle('hide'); if (!box.classList.contains('hide')) box.querySelector('textarea').focus(); return; }
  const s = e.target.closest('[data-sekarang]');
  if (s) { const inp = $(`input[data-id="${s.dataset.sekarang}"]`); inp.value = jamSekarang(); rec.jawaban[s.dataset.sekarang] = inp.value; simpanNanti(); tandai(); return; }
  const a = e.target.closest('[data-aksi]');
  if (a && a.dataset.aksi === 'gps') { ambilLokasi(); return; }
  if (a && a.dataset.aksi === 'rekMulai') { mulaiRekam(); return; }
  if (a && a.dataset.aksi === 'rekJeda') { hentikanRekam('jeda'); return; }
  if (a && a.dataset.aksi === 'rekSelesai') { hentikanRekam('selesai'); toast('Rekaman selesai. Periksa titik henti lalu lanjutkan.'); return; }
  if (a && a.dataset.aksi === 'rekHenti') { tandaiHenti(); return; }
  if (a && a.dataset.aksi === 'hapusHenti') { LTS().henti.splice(+a.dataset.k, 1); simpanNanti(); renderLintasan(); return; }
  if (a && a.dataset.aksi === 'rekUlang') {
    if (a.dataset.yakin) { if (rek.watch != null) hentikanRekam('jeda'); rec.jawaban.lintasan = { titik: [], henti: [], mulai: '', selesai: '', status: 'belum' }; simpanNanti(); renderLintasan(); tandai(); }
    else { a.dataset.yakin = '1'; a.textContent = 'Yakin hapus rekaman?'; setTimeout(() => { if (a.isConnected) { delete a.dataset.yakin; a.textContent = 'Hapus rekaman'; } }, 3500); }
    return;
  }
  if (a && a.dataset.aksi === 'tiba') { (rec.jawaban.kedatangan ||= []).push({ trayek: '', tiba: jamSekarang(), berangkat: '', naik: '', turun: '', tinggal: '', tepat: '', tertib: '' }); simpanNanti(); renderKedatangan(); return; }
  if (a && a.dataset.aksi === 'berangkat') { const r = rec.jawaban.kedatangan[+a.dataset.k]; r.berangkat = jamSekarang(); simpanNanti(); renderKedatangan(); return; }
  if (a && a.dataset.aksi === 'hapusKdt') { rec.jawaban.kedatangan.splice(+a.dataset.k, 1); simpanNanti(); renderKedatangan(); return; }
  const d = e.target.closest('[data-hapusfoto]');
  if (d) { rec.foto = rec.foto.filter(f => f.key !== d.dataset.hapusfoto); simpanNanti(); refreshFoto(); tandai(); }
}

function renderKedatangan() {
  const el = $('#kdt'); if (!el) return;
  const L = rec.jawaban.kedatangan || [];
  el.innerHTML = L.length ? L.map((r, i) => `<div class="card" style="padding:12px;margin-bottom:10px;box-shadow:none">
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><b style="flex:1">Kedatangan ${i + 1}</b><button class="btn ghost bad" type="button" data-aksi="hapusKdt" data-k="${i}" style="min-height:34px;padding:4px 8px">Hapus</button></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px">
      <div><label class="f small">Kode trayek</label><input class="in" data-combo="trayek" data-kdt="${i}" data-f="trayek" value="${esc(r.trayek)}"></div>
      <div><label class="f small">Jam tiba</label><input class="in" type="time" step="1" data-kdt="${i}" data-f="tiba" value="${esc(r.tiba)}"></div>
      <div><label class="f small">Jam berangkat</label>${r.berangkat ? `<input class="in" type="time" step="1" data-kdt="${i}" data-f="berangkat" value="${esc(r.berangkat)}">` : `<button class="btn pri" type="button" data-aksi="berangkat" data-k="${i}" style="width:100%;white-space:normal;line-height:1.15">Berangkat sekarang</button>`}</div>
      <div><label class="f small">Penumpang naik</label><input class="in" type="number" inputmode="numeric" min="0" data-kdt="${i}" data-f="naik" value="${esc(r.naik)}"></div>
      <div><label class="f small">Penumpang turun</label><input class="in" type="number" inputmode="numeric" min="0" data-kdt="${i}" data-f="turun" value="${esc(r.turun)}"></div>
      <div><label class="f small">Tertinggal (tidak terangkut)</label><input class="in" type="number" inputmode="numeric" min="0" data-kdt="${i}" data-f="tinggal" value="${esc(r.tinggal ?? '')}"></div>
    </div>
    <div class="grid g2" style="margin-top:10px;gap:10px"><div><label class="f small">Berhenti tepat di area halte?</label>${optHTML(`k:${i}:tepat`, ['Ya', 'Tidak'], r.tepat)}</div><div><label class="f small">Naik-turun tertib?</label>${optHTML(`k:${i}:tertib`, ['Ya', 'Tidak'], r.tertib)}</div></div>
  </div>`).join('') : '<p class="small mut">Belum ada kedatangan yang dicatat.</p>';
  ringkasKedatangan();
}
function ringkasKedatangan() {
  const L = rec.jawaban.kedatangan || [], el = $('#kdtRingkas'); if (!el) return;
  const s = hitungKedatangan(L);
  el.textContent = L.length ? `${L.length} kedatangan · bus datang rata-rata tiap ${String(s.headway ?? '–').replace('.', ',')} menit · rata-rata berhenti ${String(s.dwell ?? '–').replace('.', ',')} detik` : '';
}
function hitungKedatangan(L) {
  const t = L.map(r => detik(r.tiba)).filter(x => x != null).sort((a, b) => a - b);
  const hw = t.slice(1).map((x, i) => x - t[i]);
  const dw = L.map(r => (detik(r.berangkat) ?? NaN) - (detik(r.tiba) ?? NaN)).filter(x => x >= 0);
  const avg = a => a.length ? a.reduce((p, c) => p + c, 0) / a.length : null;
  return { headway: hw.length ? +(avg(hw) / 60).toFixed(1) : null, dwell: dw.length ? Math.round(avg(dw)) : null };
}

/* ---------------------------------------------------------------- rekam lintasan */
const rek = { watch: null, recId: null, lock: null, tick: null, pos: null, peta: null, garis: null, casing: null, henti: null, posM: null, ikut: true };
const LTS = () => (rec.jawaban.lintasan ||= { titik: [], henti: [], mulai: '', selesai: '', status: 'belum' });
function jarakM(a, b) {
  const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const panjangKm = T => T.slice(1).reduce((p, c, i) => p + jarakM(T[i], c), 0) / 1000;
const durasiTeks = d => { d = Math.max(0, Math.round(d)); return `${pad(Math.floor(d / 3600))}:${pad(Math.floor(d / 60) % 60)}:${pad(d % 60)}`; };
const rekamAktif = () => rek.watch != null && rec && rek.recId === rec.id;

async function kunciLayar() { try { if ('wakeLock' in navigator && !rek.lock) { rek.lock = await navigator.wakeLock.request('screen'); rek.lock.addEventListener('release', () => { rek.lock = null; }); } } catch (e) { rek.lock = null; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && rek.watch != null) kunciLayar(); });
addEventListener('beforeunload', e => { if (rek.watch != null) { e.preventDefault(); e.returnValue = ''; } });

function mulaiRekam() {
  if (!navigator.geolocation) { toast('Perangkat tidak mendukung GPS.'); return; }
  const lt = LTS();
  if (!lt.mulai) lt.mulai = new Date().toISOString();
  lt.status = 'merekam'; lt.selesai = '';
  rek.recId = rec.id; rek.ikut = true;
  rek.watch = navigator.geolocation.watchPosition(posBaru, err => {
    if (err.code === 1) { toast('Akses lokasi ditolak. Aktifkan izin lokasi di browser.', 5000); hentikanRekam('jeda'); }
    else perbaruiRekamUI('Sinyal GPS lemah. Rekaman berlanjut saat sinyal kembali.');
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  kunciLayar();
  clearInterval(rek.tick); rek.tick = setInterval(() => perbaruiRekamUI(), 1000);
  simpan(rec); renderLintasan();
}
function posBaru(p) {
  if (!rec || rec.id !== rek.recId) return;
  const c = p.coords, lt = LTS();
  rek.pos = { la: c.latitude, lo: c.longitude, acc: c.accuracy, t: Date.now() };
  if (lt.status === 'merekam' && c.accuracy <= 50) {
    const ts = Math.round((Date.now() - Date.parse(lt.mulai)) / 1000);
    const pt = [+c.latitude.toFixed(6), +c.longitude.toFixed(6), ts, Math.round(c.accuracy)];
    const akhir = lt.titik[lt.titik.length - 1];
    const d = akhir ? jarakM(akhir, pt) : Infinity;
    if (!akhir || (d >= 12 && d >= c.accuracy / 2) || (ts - akhir[2] >= 60 && d >= 5)) { lt.titik.push(pt); simpanNanti(); }
  }
  gambarRekam(); perbaruiRekamUI();
}
function hentikanRekam(mode) {
  if (rek.watch != null) navigator.geolocation.clearWatch(rek.watch);
  rek.watch = null; clearInterval(rek.tick); rek.tick = null;
  if (rek.lock) { rek.lock.release().catch(() => {}); rek.lock = null; }
  if (rec && rec.id === rek.recId) {
    const lt = LTS(); lt.status = mode === 'selesai' ? 'selesai' : (lt.titik.length ? 'jeda' : 'belum');
    if (mode === 'selesai') lt.selesai = new Date().toISOString();
    simpan(rec); renderLintasan(); tandai();
  }
  pillRekam();
}
function tandaiHenti() {
  const lt = LTS(), p = rek.pos;
  if (!p || Date.now() - p.t > 30000) { toast('Menunggu sinyal GPS… coba lagi sebentar.'); return; }
  lt.henti.push({ la: +p.la.toFixed(6), lo: +p.lo.toFixed(6), t: Math.round((Date.now() - Date.parse(lt.mulai)) / 1000), jam: jamSekarang().slice(0, 5), nama: '' });
  simpanNanti(); renderLintasan();
  toast(`Titik henti ${lt.henti.length} ditandai. Beri nama bila ada papan halte.`);
}
function pillRekam() {
  const p = $('#rekPill'); if (!p) return;
  const on = rek.watch != null;
  p.classList.toggle('hide', !on);
  if (on && rec && rec.id === rek.recId) { const lt = LTS(); p.querySelector('span').textContent = `Merekam ${durasiTeks((Date.now() - Date.parse(lt.mulai)) / 1000)} · ${panjangKm(lt.titik).toFixed(1).replace('.', ',')} km`; }
}
function perbaruiRekamUI(pesan) {
  pillRekam();
  if (!rec || !$('#lts')) return;
  const lt = LTS(), on = rekamAktif();
  const akhir = lt.titik[lt.titik.length - 1];
  const dur = on ? (Date.now() - Date.parse(lt.mulai)) / 1000 : akhir ? akhir[2] : 0;
  const set = (id, v) => { const el = $(id); if (el) el.innerHTML = v; };
  set('#rkDur', durasiTeks(dur));
  set('#rkKm', panjangKm(lt.titik).toFixed(2).replace('.', ','));
  set('#rkN', lt.titik.length.toLocaleString('id-ID'));
  set('#rkAcc', rek.pos && on ? `±${Math.round(rek.pos.acc)} m` : '–');
  const st = $('#rkSt');
  if (st) st.innerHTML = pesan ? esc(pesan) : on ? (rek.pos && rek.pos.acc > 50 ? '<b style="color:var(--warn)">Akurasi GPS rendah.</b> Titik baru disimpan setelah akurasi di bawah 50 m. Dekatkan ponsel ke jendela.' : 'Merekam. Biarkan layar tetap menyala dan halaman ini terbuka. Anda boleh mengisi bagian lain sambil merekam.') : lt.status === 'selesai' ? 'Rekaman selesai. Anda masih bisa melanjutkannya bila perjalanan belum berakhir.' : lt.titik.length ? 'Rekaman dijeda.' : 'Tekan Mulai rekam saat armada berangkat.';
}
function renderLintasan() {
  const el = $('#lts'); if (!el || !rec) return;
  const lt = LTS(), on = rekamAktif(), ada = lt.titik.length > 0;
  el.innerHTML = `<div class="rekam ${on ? 'on' : ''}">
    <div class="rk-stat"><div><b id="rkDur">00:00:00</b><span>Durasi</span></div><div><b id="rkKm">0</b><span>Kilometer</span></div><div><b id="rkN">0</b><span>Titik</span></div><div><b id="rkAcc">–</b><span>Akurasi</span></div></div>
    <div class="rk-btn">${on
      ? `<button class="btn pri" type="button" data-aksi="rekHenti">${IC.pin}Tandai titik henti</button><button class="btn" type="button" data-aksi="rekJeda">Jeda</button><button class="btn" type="button" data-aksi="rekSelesai">Selesai</button>`
      : `<button class="btn pri" type="button" data-aksi="rekMulai"><i class="rk-dot"></i>${ada ? 'Lanjutkan rekaman' : 'Mulai rekam'}</button>${ada && lt.status !== 'selesai' ? '<button class="btn" type="button" data-aksi="rekSelesai">Selesai</button>' : ''}${ada ? '<button class="btn ghost bad" type="button" data-aksi="rekUlang">Hapus rekaman</button>' : ''}`}</div>
    <p class="small mut" id="rkSt" style="margin:10px 0"></p>
    <div id="ltsPeta" class="rk-peta"></div>
    ${lt.henti.length ? `<h3 style="margin:16px 0 6px;font-size:15px">Titik henti (${lt.henti.length})</h3><div class="rk-henti">${lt.henti.map((h, i) => `<div class="rk-h"><span class="no">${i + 1}</span><span class="small mut">${esc(h.jam || '')}</span><input class="in" data-henti="${i}" data-combo="halte" value="${esc(h.nama || '')}" placeholder="Nama halte atau tempat (opsional)"><button class="btn ghost bad" type="button" data-aksi="hapusHenti" data-k="${i}" aria-label="Hapus titik henti">✕</button></div>`).join('')}</div>` : ''}
  </div>`;
  perbaruiRekamUI();
  petaRekam();
}
function petaRekam() {
  const el = $('#ltsPeta');
  if (rek.peta) { hapusPeta(rek.peta); rek.peta = null; }
  if (!el || !window.L || el.offsetParent === null) return;
  rek.peta = L.map(el, { zoomControl: true, preferCanvas: true });
  window.dasarPeta(rek.peta);
  const rd = L.canvas();
  JALUR.forEach(t => L.polyline(t.ll, { renderer: rd, color: WARNA_JALUR, weight: 2, opacity: .4, interactive: false }).addTo(rek.peta));
  rek.casing = L.polyline([], { renderer: rd, color: '#fff', weight: 9, opacity: .95, interactive: false }).addTo(rek.peta);
  rek.garis = L.polyline([], { renderer: rd, color: WARNA_USUL, weight: 5, opacity: 1, lineCap: 'round', interactive: false }).addTo(rek.peta);
  rek.henti = L.layerGroup().addTo(rek.peta);
  rek.posM = null;
  rek.peta.on('dragstart', () => { rek.ikut = false; });
  gambarRekam(true);
}
function gambarRekam(awal) {
  if (!rek.peta || !rec) return;
  const lt = LTS(), ll = lt.titik.map(p => [p[0], p[1]]);
  rek.casing.setLatLngs(ll); rek.garis.setLatLngs(ll);
  rek.henti.clearLayers();
  lt.henti.forEach((h, i) => L.circleMarker([h.la, h.lo], { radius: 7, color: '#fff', weight: 2, fillColor: '#1d1b33', fillOpacity: 1 }).bindTooltip(`${i + 1}. ${esc(h.nama || 'Titik henti')}`).addTo(rek.henti));
  const p = rek.pos && rekamAktif() ? [rek.pos.la, rek.pos.lo] : null;
  if (p) { if (!rek.posM) rek.posM = L.circleMarker(p, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).addTo(rek.peta); else rek.posM.setLatLng(p); }
  if (awal) {
    if (ll.length > 1) rek.peta.fitBounds(ll, { padding: [20, 20], maxZoom: 16 });
    else if (p || rec.meta.lat != null) rek.peta.setView(p || [rec.meta.lat, rec.meta.lon], 15);
    else rek.peta.setView({ jakarta: [-6.2, 106.83], palembang: [-2.98, 104.75], surakarta: [-7.566, 110.82], makassar: [-5.14, 119.43] }[kota], 12);
  } else if (p && rek.ikut) rek.peta.panTo(p, { animate: true });
}
function rdp(P, tolM) {
  if (P.length < 3) return P;
  const ky = 111320, kx = 111320 * Math.cos(P[0][0] * Math.PI / 180);
  const xy = P.map(p => [p[1] * kx, p[0] * ky]), keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
  const st = [[0, P.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let dm = 0, im = -1;
    const [x1, y1] = xy[a], [x2, y2] = xy[b], L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = xy[i]; let t = L2 ? ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L2 : 0; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1))); if (d > dm) { dm = d; im = i; }
    }
    if (dm > tolM) { keep[im] = 1; st.push([a, im], [im, b]); }
  }
  return P.filter((_, i) => keep[i]);
}
function polyEnc(P) {
  let la0 = 0, lo0 = 0, o = '';
  const e = v => { v = v < 0 ? ~(v << 1) : v << 1; let s = ''; while (v >= 0x20) { s += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return s + String.fromCharCode(v + 63); };
  P.forEach(p => { const a = Math.round(p[0] * 1e5), b = Math.round(p[1] * 1e5); o += e(a - la0) + e(b - lo0); la0 = a; lo0 = b; });
  return o;
}
function ringkasLintasan(v) {
  const o = {}, T = (v && v.titik) || [];
  if (T.length < 2) return o;
  let pts = T.map(p => [p[0], p[1]]), tol = 0, enc = polyEnc(pts);
  while (enc.length > 45000 && tol < 400) { tol = tol ? tol * 2 : 5; enc = polyEnc(rdp(pts, tol)); }
  Object.assign(o, { lintasan_polyline: enc, lintasan_titik: T.length, lintasan_km: +panjangKm(T).toFixed(2), lintasan_mulai: v.mulai || '', lintasan_selesai: v.selesai || '',
    lintasan_durasi_menit: Math.round(T[T.length - 1][2] / 60), lintasan_akurasi_median_m: [...T].sort((a, b) => a[3] - b[3])[T.length >> 1][3] });
  if ((v.henti || []).length) o.lintasan_henti = JSON.stringify(v.henti.map((h, i) => ({ urut: i + 1, nama: h.nama || '', lat: h.la, lon: h.lo, jam: h.jam || '', detik_sejak_mulai: h.t })));
  return o;
}
function cekTrayekBaru() {
  const el = $('#trHint'); if (!el || !rec) return;
  const k = String(rec.meta.trayek || '').trim().toLowerCase();
  if (!k) { el.textContent = rec.jenis === 'peta' ? 'Kosongkan bila trayek tidak berkode.' : ''; return; }
  const ada = JALUR.find(x => String(x.k).toLowerCase() === k);
  const sudah = TITIK.filter(t => t.jalur && String(t.trayek || '').toLowerCase() === k && t.id !== rec.id);
  const s = sudah[sudah.length - 1];
  if (rec.jenis === 'armada') el.innerHTML = ada ? `Ada di peta: ${esc(ada.n)}.` : JALUR.length ? `<span class="tag wait">Belum ada di peta</span> Rekam lintasannya di bagian Lintasan agar trayek ini bisa ditambahkan.${s ? ` Sudah direkam ${sudah.length} kali oleh tim.` : ''}` : '';
  else el.innerHTML = ada ? `<span class="tag wait">Sudah ada di peta</span> ${esc(ada.k)} · ${esc(ada.n)}. Lanjutkan hanya bila rutenya berbeda.`
    : s ? `<span class="tag wait">Sudah direkam</span> oleh ${esc(s.kode)} pada ${tglJam(s.diterima)}. Rekaman arah sebaliknya tetap berguna.`
    : '<span class="tag ok">Belum ada di peta</span>';
}
function hintUsulan() {
  const el = $('#lokHint'); if (!el || !rec) return;
  const tp = tipeSlug(rec), n = kunciNama(rec.meta.lokasi);
  if (!n) { el.textContent = ''; return; }
  const ada = tp === 'halte' ? DATA.halte.find(h => kunciNama(h.n) === n) : DATA.terminal.find(x => kunciNama(x) === n);
  const sudah = TITIK.filter(t => t.jenis === 'peta' && kunciNama(t.lokasi) === n && t.id !== rec.id);
  el.innerHTML = ada ? `<span class="tag wait">Sudah ada di peta</span> Untuk mengamatinya, gunakan pilihan ${tp === 'halte' ? 'Halte' : 'Terminal'} di beranda. Lanjutkan hanya bila tempatnya berbeda.`
    : sudah.length ? `<span class="tag wait">Sudah diusulkan</span> oleh ${esc(sudah[sudah.length - 1].kode)} pada ${tglJam(sudah[sudah.length - 1].diterima)}.` : '';
}

/* ---------------------------------------------------------------- foto */
async function kompres(file, label) {
  const img = await new Promise((ok, no) => { const u = URL.createObjectURL(file); const i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
  const max = 1600, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
  const fs = Math.max(14, Math.round(w / 55)), bh = fs * 1.9;
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, h - bh, w, bh);
  g.fillStyle = '#fff'; g.font = `600 ${fs}px system-ui, sans-serif`; g.textBaseline = 'middle';
  g.fillText(label, fs * .6, h - bh / 2);
  const data = c.toDataURL('image/jpeg', .8);
  const t = document.createElement('canvas'), ts = 180 / Math.max(w, h); t.width = Math.round(w * ts); t.height = Math.round(h * ts);
  t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  return { data, thumb: t.toDataURL('image/jpeg', .7) };
}
async function tambahFoto(item, files) {
  if (!files || !files.length) return;
  toast('Memproses foto…', 1500);
  for (const f of files) {
    try {
      const m = rec.meta, d = new Date();
      const label = `${K.nama} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}.${pad(d.getMinutes())}${m.lat != null ? ` · ${(+m.lat).toFixed(5)}, ${(+m.lon).toFixed(5)}` : ''} · ${profil.kode}`;
      const { data, thumb } = await kompres(f, label);
      const n = rec.foto.filter(x => x.item === item).length + 1;
      rec.foto.push({ key: `${item}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, item, nama: `${rec.id}_${item}_${n}.jpg`, data, thumb, waktu: d.toISOString() });
    } catch (x) { toast('Foto tidak bisa dibaca. Coba ambil ulang.'); }
  }
  await simpan(rec); refreshFoto(); tandai();
}
function refreshFoto() {
  $$('[data-ph]').forEach(box => {
    const it = box.dataset.ph;
    box.innerHTML = rec.foto.filter(f => f.item === it).map(f => `<div class="ph"><img src="${f.thumb}" alt="Foto ${esc(it)}"><button type="button" data-hapusfoto="${esc(f.key)}" aria-label="Hapus foto">×</button>${f.fileId ? '<span class="st">terunggah</span>' : ''}</div>`).join('');
  });
}

/* ---------------------------------------------------------------- kelengkapan */
function cekLengkap() {
  const B = daftarBagian(), hasil = [], wajib = [];
  const m = rec.meta, arm = rec.jenis === 'armada', usul = rec.jenis === 'peta', tp = tipeSlug(rec);
  let isiId = 0, totId = arm ? 4 : 3;
  if (usul) {
    totId = 3;
    if (tp) isiId++; else wajib.push('Pilih yang ingin ditambahkan ke peta.');
    if (m.lokasi) isiId++; else if (tp) wajib.push(tp === 'trayek' ? 'Nama trayek atau rute belum diisi.' : 'Nama lokasi belum diisi.');
    if (tp === 'trayek') { if (rec.foto.some(f => f.item === 'foto_umum') || m.jenis_kendaraan) isiId++; const lt = rec.jawaban.lintasan; if (!lt || panjangKm(lt.titik || []) < .2) wajib.push('Lintasan trayek belum direkam (minimal sekitar 200 m).'); }
    else if (tp) { totId = 4; if (rec.foto.some(f => f.item === 'foto_umum')) isiId++; else wajib.push('Foto lokasi belum diambil.'); if (m.lat != null) isiId++; else wajib.push('Lokasi GPS belum didapat.'); }
  } else if (arm) { if (m.sistem) isiId++; else wajib.push('Sistem layanan belum dipilih.'); if (m.trayek) isiId++; else wajib.push('Kode trayek belum diisi.'); if (m.lokasi) isiId++; else wajib.push('Halte naik belum diisi.'); if (m.lat != null) isiId++; }
  else { if (m.lokasi) isiId++; else wajib.push('Nama lokasi belum diisi.'); if (rec.foto.some(f => f.item === 'foto_umum')) isiId++; else wajib.push('Foto tampak umum belum diambil.'); if (m.lat != null) isiId++; }
  hasil.push({ judul: B[0].judul, isi: isiId, total: totId });
  bagianRec().forEach(b => {
    let isi = 0;
    b.butir.forEach(x => {
      const v = rec.jawaban[x.id];
      const ok = x.j === 'kedatangan' ? (v || []).length > 0 : x.j === 'lintasan' ? ((v || {}).titik || []).length > 1 : Array.isArray(v) ? v.length > 0 : v !== undefined && v !== '';
      if (ok) isi++;
      if (x.foto === 2 && !rec.foto.some(f => f.item === x.id)) wajib.push(`Foto wajib untuk "${x.t}" belum diambil.`);
      if (x.catatanWajib && v === x.catatanWajib && !String(rec.jawaban[x.id + '__catatan'] || '').trim()) wajib.push(`Catatan untuk "${x.t}" wajib diisi.`);
    });
    hasil.push({ judul: b.judul, isi, total: b.butir.length });
  });
  return { hasil, wajib };
}
function tandai() {
  if (!rec) return;
  bagianRec().forEach(b => b.butir.forEach(x => {
    const el = $(`[data-item="${x.id}"]`); if (!el) return;
    const v = rec.jawaban[x.id];
    el.classList.toggle('done', x.j === 'kedatangan' ? (v || []).length > 0 : x.j === 'lintasan' ? ((v || {}).titik || []).length > 1 : Array.isArray(v) ? v.length > 0 : v !== undefined && v !== '');
  }));
  const { hasil } = cekLengkap();
  const isi = hasil.reduce((p, c) => p + c.isi, 0), tot = hasil.reduce((p, c) => p + c.total, 0);
  const bar = $('#progBar'); if (bar) bar.style.width = `${Math.round(isi / tot * 100)}%`;
  hasil.forEach((h, i) => { const b = $(`#steps button[data-i="${i}"]`); if (b) b.classList.toggle('ok', h.isi === h.total); });
  const si = $('#simpanInfo'); if (si) si.textContent = 'Tersimpan otomatis ' + jamSekarang().slice(0, 5);
}

function renderAkhir() {
  const { hasil, wajib } = cekLengkap();
  const kosong = hasil.reduce((p, c) => p + (c.total - c.isi), 0);
  $('#akhir').innerHTML = `<h2 style="margin-bottom:12px">Periksa dan kirim</h2>
    <table class="small"><thead><tr><th>Bagian</th><th class="n">Terisi</th></tr></thead><tbody>
    ${hasil.map((h, i) => `<tr><td><a href="#" data-ke="${i}">${esc(h.judul)}</a></td><td class="n">${h.isi}/${h.total} ${h.isi === h.total ? '<span class="tag ok">lengkap</span>' : ''}</td></tr>`).join('')}
    </tbody></table>
    <p class="small mut" style="margin-top:10px">Total foto: ${rec.foto.length}. Mulai pengamatan ${tglJam(new Date(rec.mulai))}.</p>
    ${wajib.length ? `<div class="card" style="padding:12px 14px;margin:14px 0;background:var(--bad-soft);border-color:color-mix(in srgb,var(--bad) 30%,transparent);box-shadow:none"><b style="color:var(--bad)">Yang harus dilengkapi sebelum mengirim</b><ul style="margin:6px 0 0;padding-left:20px">${wajib.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>`
      : kosong ? `<div class="card" style="padding:12px 14px;margin:14px 0;background:var(--warn-soft);border-color:color-mix(in srgb,var(--warn) 35%,transparent);box-shadow:none"><b style="color:var(--warn)">${kosong} butir masih kosong.</b><div class="small">Butir yang memang tidak bisa diamati boleh dibiarkan kosong; jelaskan alasannya di catatan umum.</div></div>` : ''}
    <div class="fld" style="margin-top:16px"><label class="f" for="catUmum">Catatan umum</label><textarea class="in" id="catUmum" data-id="catatan_umum" placeholder="Kondisi khusus selama pengamatan, kendala di lapangan, atau hal lain yang perlu diketahui">${esc(rec.jawaban.catatan_umum || '')}</textarea></div>
    <div class="fld"><label class="f">Foto tambahan</label>${fotoTools('foto_lain', false)}<div class="photos" data-ph="foto_lain"></div></div>`;
  refreshFoto();
  $('#akhir').onclick = e => { const a = e.target.closest('[data-ke]'); if (a) { e.preventDefault(); pindah(+a.dataset.ke); } };
  const nb = $('#next'); nb.disabled = wajib.length > 0;
}

/* ---------------------------------------------------------------- pengiriman */
async function kirim() {
  if (rek.watch != null && rek.recId === rec.id) hentikanRekam('selesai');
  const { wajib } = cekLengkap();
  if (wajib.length) { toast('Lengkapi butir wajib terlebih dahulu.'); return; }
  rec.status = 'antre'; rec.selesai = new Date().toISOString();
  await simpan(rec);
  const r = rec; rec = null;
  await viewBeranda();
  toast('Observasi disimpan. Mengirim…');
  kirimAntrean(true, r.id);
}

let mengirim = false;
async function kirimAntrean(tampil, fokusId) {
  if (mengirim || !profil) return;
  const L = (await semua()).filter(r => r.status === 'antre' || r.status === 'gagal');
  if (!L.length) return;
  if (!navigator.onLine) { if (tampil) toast('Tidak ada sinyal. Data akan dikirim otomatis nanti.'); return; }
  mengirim = true;
  let sukses = 0;
  for (const r of L) {
    try {
      r.status = 'mengirim'; await simpan(r); segarRiwayat();
      let folder = r.folderFoto || '';
      for (let i = 0; i < r.foto.length; i++) {
        const f = r.foto[i]; if (f.fileId) continue;
        if (tampil) toast(`Mengunggah foto ${i + 1} dari ${r.foto.length}…`, 60000);
        const j = await api({ action: 'foto', kode: profil.akses, kota, id: r.id, nama: f.nama, data: f.data });
        f.fileId = j.fileId; f.url = j.url; folder = j.folder; r.folderFoto = folder;
        await simpan(r);
      }
      const jaw = {};
      const m = r.meta;
      ['tipe_usulan', 'operator', 'jenis_lokasi', 'arah', 'nomor_armada', 'jenis_kendaraan', 'halte_turun', 'periode', 'cuaca', 'ref_lat', 'ref_lon', 'gpsWaktu'].forEach(k => { if (m[k] != null && m[k] !== '') jaw['id_' + k] = m[k]; });
      Object.entries(r.jawaban).forEach(([k, v]) => {
        if (k === 'kedatangan') {
          const s = hitungKedatangan(v || []);
          jaw.kedatangan_jumlah = (v || []).length; jaw.kedatangan_selang_rata_menit = s.headway ?? ''; jaw.kedatangan_berhenti_rata_detik = s.dwell ?? '';
          jaw.kedatangan_rinci = JSON.stringify(v || []);
          jaw.kedatangan_tertinggal_total = (v || []).reduce((p, x) => p + (+x.tinggal || 0), 0);
        } else if (k === 'lintasan') Object.assign(jaw, ringkasLintasan(v));
        else jaw[k] = Array.isArray(v) ? v.join('; ') : v;
      });
      const perItem = {};
      r.foto.forEach(f => (perItem[f.item] ||= []).push(f.url));
      Object.entries(perItem).forEach(([k, v]) => { jaw[k + '__foto'] = v.join('\n'); });
      await api({ action: 'observasi', kode: profil.akses, kota, jenis: r.jenis, id: r.id, surveyor: profil.nama, kodeSurveyor: profil.kode,
        perangkat: navigator.userAgent.slice(0, 120), mulai: r.mulai, selesai: r.selesai || '', lat: m.lat ?? '', lon: m.lon ?? '', akurasi: m.akurasi ?? '',
        lokasi: m.lokasi || '', sistem: m.sistem || '', trayek: m.trayek || '', jumlahFoto: r.foto.length, folderFoto: folder, jawaban: jaw });
      r.status = 'terkirim'; r.error = '';
      r.foto.forEach(f => { delete f.data; });
      await simpan(r); sukses++;
    } catch (x) {
      r.status = 'gagal'; r.error = x.message || 'Gagal terhubung ke server.'; await simpan(r);
      if (tampil) toast(r.error, 5000);
    }
    segarRiwayat();
  }
  mengirim = false;
  if (sukses && tampil) toast(sukses === 1 ? 'Observasi berhasil terkirim.' : `${sukses} observasi berhasil terkirim.`);
  if (sukses) muatPeta(false);
  if (!rec) viewBeranda();
}
async function segarRiwayat() { const el = $('#riwayat'); if (!el) return; const recs = await semua(); el.innerHTML = recs.map(baris).join(''); }


/* ---------- Kombo pilihan (halte/terminal/trayek): pengganti datalist bawaan yang sering tidak muncul ---------- */
(() => {
  const box = document.createElement('div'); box.className = 'cb-list hide'; box.setAttribute('role', 'listbox'); box.id = 'cbUmum';
  let inp = null, items = [], idx = -1, sentuh = false, geser = false, sx = 0, sy = 0;
  const sumber = k => k === 'halte' ? DATA.halte.map(h => ({ v: h.n, s: (h.r || []).slice(0, 6).join(', ') }))
    : k === 'terminal' ? DATA.terminal.map(v => ({ v, s: '' }))
    : DATA.trayek.map(t => ({ v: t.k, s: t.n }));
  function tutup() { box.classList.add('hide'); idx = -1; if (inp) inp.setAttribute('aria-expanded', 'false'); }
  function isi() {
    if (!inp) return;
    const q = inp.value.trim().toLowerCase(), all = sumber(inp.dataset.combo);
    if (!all.length) { items = []; box.innerHTML = '<div class="cb-kosong">Data belum dimuat…</div>'; }
    else {
      let a = all;
      if (q) {
        const sk = x => { const v = x.v.toLowerCase(); return v === q ? 0 : v.startsWith(q) ? 1 : v.includes(q) ? 2 : x.s.toLowerCase().includes(q) ? 3 : 9; };
        a = all.map(x => [sk(x), x]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0] || x[1].v.localeCompare(y[1].v, 'id', { numeric: true })).map(x => x[1]);
      } else a = all.slice().sort((x, y) => x.v.localeCompare(y.v, 'id', { numeric: true }));
      items = a.slice(0, 60); idx = -1;
      box.innerHTML = items.length ? items.map((x, i) => `<div class="cb-opt" role="option" data-i="${i}"><b style="min-width:0">${esc(x.v)}</b>${x.s ? `<span>${esc(x.s)}</span>` : ''}</div>`).join('') + (a.length > 60 ? `<div class="cb-kosong">+${a.length - 60} lainnya, ketik untuk mempersempit</div>` : '')
        : '<div class="cb-kosong">Tidak ada yang cocok. Nama baru boleh ditulis langsung.</div>';
    }
    box.scrollTop = 0;
  }
  function buka(el) {
    inp = el; const p = el.parentElement; if (!p) return;
    p.style.position = 'relative'; p.appendChild(box);
    box.style.top = (el.offsetTop + el.offsetHeight + 4) + 'px';
    el.setAttribute('aria-expanded', 'true'); isi(); box.classList.remove('hide');
  }
  function pilih(i) {
    const x = items[i]; if (!x || !inp) return;
    inp.value = x.v; tutup();
    inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const kombo = t => t && t.matches && t.matches('input[data-combo]') ? t : null;
  document.addEventListener('focusin', e => { const t = kombo(e.target); if (t) buka(t); });
  document.addEventListener('click', e => { const t = kombo(e.target); if (t && box.classList.contains('hide')) buka(t); });
  document.addEventListener('input', e => { const t = kombo(e.target); if (t) { if (t !== inp || box.classList.contains('hide')) buka(t); else isi(); } });
  document.addEventListener('keydown', e => {
    if (!inp || e.target !== inp || box.classList.contains('hide')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!items.length) return;
      idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      box.querySelectorAll('.cb-opt').forEach((o, i) => { o.classList.toggle('akt', i === idx); if (i === idx) o.scrollIntoView({ block: 'nearest' }); });
    } else if (e.key === 'Enter' && idx >= 0) { e.preventDefault(); pilih(idx); }
    else if (e.key === 'Escape') tutup();
  });
  /* Mouse: pilih saat pointerdown. Sentuh: pilih hanya pada ketukan (tanpa bergeser) agar daftar bisa digulir. */
  box.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { e.preventDefault(); const o = e.target.closest('.cb-opt'); if (o) pilih(+o.dataset.i); return; }
    sentuh = true; geser = false; sx = e.clientX; sy = e.clientY;
  });
  box.addEventListener('pointermove', e => { if (sentuh && (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8)) geser = true; });
  box.addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse' || !sentuh) return;
    const o = e.target.closest('.cb-opt'), ok = !geser; sentuh = false;
    if (ok && o) { e.preventDefault(); pilih(+o.dataset.i); }
  });
  box.addEventListener('pointercancel', () => { geser = true; setTimeout(() => { sentuh = false; }, 400); });
  document.addEventListener('focusout', e => { if (kombo(e.target)) setTimeout(() => { if (!sentuh && document.activeElement !== inp) tutup(); }, 150); });
  document.addEventListener('pointerdown', e => { if (!box.classList.contains('hide') && !box.contains(e.target) && e.target !== inp) tutup(); });
})();

/* ---------------------------------------------------------------- mulai */
header();
document.body.insertAdjacentHTML('beforeend', '<div class="toast" id="toast" role="status" aria-live="polite"></div>');
dataP.then(() => { if (!rec && $('#peta')) bangunPeta(); if (rec) { const s = $('.sec[data-i="0"]'); if (s) { s.innerHTML = renderIdentitas(); refreshFoto(); } } });
main().addEventListener('input', onInput);
main().addEventListener('change', onInput);
main().addEventListener('click', onClick);
if (!profil) viewMasuk(); else { viewBeranda(); kirimAntrean(false); }
})();
