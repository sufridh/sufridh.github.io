/* Dasbor admin: pemantauan langsung dan ekspor data observasi. */
(() => {
'use strict';
const C = window.SURVEI_CONFIG, KOTA = window.KOTA_SURVEI;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const tgl = iso => { if (!iso) return '–'; const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}.${pad(d.getMinutes())}`; };
const hariIni = d => { const x = new Date(d), n = new Date(); return x.getFullYear() === n.getFullYear() && x.getMonth() === n.getMonth() && x.getDate() === n.getDate(); };
const tglLokal = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WARNA = { halte: '#2f7d4f', terminal: '#3a3a8c', armada: '#d4841a', peta: '#d6336c' };
const NAMA_J = { halte: 'Halte', terminal: 'Terminal', armada: 'Armada', peta: 'Usulan peta' };
let kunci = sessionStorage.getItem('srtw-admin') || '';
let D = null, timer = null, peta = null, lapisan = null, cache = {};
const F = { kota: '', jenis: '', surveyor: '', dari: '', sampai: '' };
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2800); };

async function get(params) {
  if (!C.api) throw new Error('Alamat server belum diatur di assets/config.js.');
  const u = new URL(C.api); Object.entries({ ...params, key: kunci }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u); const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Permintaan ditolak.');
  return j;
}

function tampil(v) { $('#vMasuk').classList.toggle('hide', v !== 'masuk'); $('#vDasbor').classList.toggle('hide', v !== 'dasbor'); $('#keluar').classList.toggle('hide', v !== 'dasbor'); $('#liveP').classList.toggle('hide', v !== 'dasbor'); }

$('#fMasuk').addEventListener('submit', async e => {
  e.preventDefault(); kunci = $('#kunci').value.trim();
  const b = $('#fMasuk button'); b.disabled = true; b.textContent = 'Memeriksa…';
  try { await muat(); sessionStorage.setItem('srtw-admin', kunci); tampil('dasbor'); mulaiLangsung(); }
  catch (x) { const er = $('#mErr'); er.textContent = x.message; er.classList.remove('hide'); }
  b.disabled = false; b.textContent = 'Masuk';
});
$('#keluar').onclick = () => { sessionStorage.removeItem('srtw-admin'); kunci = ''; clearInterval(timer); tampil('masuk'); };

async function muat() {
  D = await get({ action: 'ringkasan' });
  $('#lSheet').href = D.sheet; $('#lFolder').href = D.folder;
  $('#kodeAkses').textContent = D.kodeSurveyor || '—';
  const kq = D.kuesioner || {};
  $('#kue').innerHTML = Object.keys(KOTA).map(k => kq[k] ? `<div style="display:flex;gap:8px;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)"><b>${esc(KOTA[k].nama)}</b><span><a href="${esc(kq[k].isi)}" target="_blank" rel="noopener">Formulir</a> · <a href="${esc(kq[k].sunting)}" target="_blank" rel="noopener">Sunting</a></span></div>` : '').join('') || '<span class="mut">Belum dibuat.</span>';
  $('#liveT').textContent = 'Diperbarui ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  isiSaringan(); render();
}
function mulaiLangsung() { clearInterval(timer); timer = setInterval(() => { if (!document.hidden) muat().catch(() => { $('#liveT').textContent = 'Koneksi terputus, mencoba lagi…'; }); }, 30000); }

function isiSaringan() {
  const chip = (id, opts, key) => {
    const el = $(id);
    el.innerHTML = opts.map(([v, l]) => `<button data-v="${esc(v)}" class="${F[key] === v ? 'on' : ''}">${esc(l)}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; F[key] = b.dataset.v; isiSaringan(); render(); };
  };
  chip('#fKota', [['', 'Semua kota'], ...Object.entries(KOTA).map(([k, v]) => [k, v.nama])], 'kota');
  chip('#fJenis', [['', 'Semua jenis'], ['halte', 'Halte'], ['terminal', 'Terminal'], ['armada', 'Armada'], ['peta', 'Usulan peta']], 'jenis');
  const sv = [...new Map(D.observasi.map(o => [o.kode_surveyor, o.surveyor])).entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  $('#fSurveyor').innerHTML = `<option value="">Semua surveyor</option>` + sv.map(([k, n]) => `<option value="${esc(k)}" ${F.surveyor === k ? 'selected' : ''}>${esc(k)} · ${esc(n)}</option>`).join('');
}
$('#fSurveyor').onchange = e => { F.surveyor = e.target.value; render(); };
$('#fDari').onchange = e => { F.dari = e.target.value; render(); };
$('#fSampai').onchange = e => { F.sampai = e.target.value; render(); };
$('#reset').onclick = () => { Object.keys(F).forEach(k => F[k] = ''); $('#fDari').value = $('#fSampai').value = ''; isiSaringan(); render(); };

function tersaring() {
  return D.observasi.filter(o => (!F.kota || o.kotaSlug === F.kota) && (!F.jenis || o.jenisSlug === F.jenis) && (!F.surveyor || o.kode_surveyor === F.surveyor)
    && (!F.dari || tglLokal(new Date(o.diterima)) >= F.dari) && (!F.sampai || tglLokal(new Date(o.diterima)) <= F.sampai))
    .sort((a, b) => String(b.diterima).localeCompare(String(a.diterima)));
}
const durasi = o => { if (!o.mulai || !o.selesai) return null; const m = (new Date(o.selesai) - new Date(o.mulai)) / 60000; return m > 0 ? Math.round(m) : null; };

function render() {
  const L = tersaring();
  const sv = new Set(L.map(o => o.kode_surveyor));
  const foto = L.reduce((p, o) => p + (+o.jumlah_foto || 0), 0);
  $('#sub').textContent = `${D.observasi.length} observasi tersimpan · data diperbarui otomatis setiap 30 detik`;
  $('#kpi').innerHTML = [[L.length, 'observasi (sesuai saringan)'], [L.filter(o => hariIni(o.diterima)).length, 'masuk hari ini'], [sv.size, 'surveyor aktif'], [foto, 'foto terunggah'],
    [L.filter(o => o.lat === '' || o.lat == null).length, 'tanpa GPS']].map(([v, l]) => `<div><b>${v.toLocaleString('id-ID')}</b><span>${l}</span></div>`).join('');
  $('#kotaC').innerHTML = Object.entries(KOTA).map(([k, v]) => {
    const A = D.observasi.filter(o => o.kotaSlug === k), last = A.map(o => o.diterima).sort().pop();
    return `<div class="card pad cityc" style="--c:${v.warna}"><b style="font-size:17px">${esc(v.nama)}</b><div class="small mut">Terakhir masuk: ${tgl(last)}</div>
      <div class="nums">${['halte', 'terminal', 'armada', 'peta'].map(j => `<div><b>${A.filter(o => o.jenisSlug === j).length}</b><span>${NAMA_J[j]}</span></div>`).join('')}</div></div>`;
  }).join('');
  // surveyor
  const M = new Map();
  L.forEach(o => { const k = o.kode_surveyor + '|' + o.kotaSlug; if (!M.has(k)) M.set(k, { kode: o.kode_surveyor, nama: o.surveyor, kota: o.kota, halte: 0, terminal: 0, armada: 0, foto: 0, last: '' }); const x = M.get(k); x[o.jenisSlug]++; x.foto += +o.jumlah_foto || 0; if (String(o.diterima) > x.last) x.last = o.diterima; });
  $('#tSurveyor tbody').innerHTML = [...M.values()].sort((a, b) => b.last.localeCompare(a.last)).map(x => `<tr><td><b>${esc(x.kode)}</b><div class="small mut">${esc(x.nama)}</div></td><td>${esc(x.kota)}</td><td class="n">${x.halte}</td><td class="n">${x.terminal}</td><td class="n">${x.armada}</td><td class="n">${x.foto}</td><td class="small">${tgl(x.last)}</td></tr>`).join('') || '<tr><td colspan="7" class="mut">Belum ada data.</td></tr>';
  // tabel observasi
  const T = L.slice(0, 300);
  $('#tObs tbody').innerHTML = T.map((o, i) => `<tr class="klik" data-i="${D.observasi.indexOf(o)}"><td class="small">${tgl(o.diterima)}</td><td>${esc(o.kota)}</td><td><span class="tag" style="background:${WARNA[o.jenisSlug]}1a;color:${WARNA[o.jenisSlug]}">${esc(o.jenis)}</span></td><td>${esc(o.kode_surveyor)}<div class="small mut">${esc(o.surveyor)}</div></td><td>${esc(o.lokasi)}</td><td class="small">${esc(o.trayek)}</td><td class="n">${esc(o.jumlah_foto)}</td><td class="n small">${durasi(o) != null ? durasi(o) + ' mnt' : '–'}</td><td class="small">${o.lat !== '' && o.lat != null ? `±${Math.round(o.akurasi_m || 0)} m` : '<span class="tag bad">tidak ada</span>'}</td></tr>`).join('') || '<tr><td colspan="9" class="mut">Belum ada observasi yang cocok dengan saringan.</td></tr>';
  $('#nObs').textContent = L.length > 300 ? `Menampilkan 300 dari ${L.length} observasi. Gunakan saringan atau unduh data untuk melihat semuanya.` : `${L.length} observasi. Klik baris untuk melihat isian lengkap dan foto.`;
  renderPeta(L);
}

function dekode(s) {
  let i = 0, la = 0, lo = 0; const o = [];
  while (i < s.length) {
    for (let k = 0; k < 2; k++) { let sh = 0, r = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); const v = (r & 1) ? ~(r >> 1) : (r >> 1); if (k) lo += v; else la += v; }
    o.push([la / 1e5, lo / 1e5]);
  }
  return o;
}
function renderPeta(L) {
  if (!window.L) return;
  if (!peta) {
    peta = window.L.map('peta', { scrollWheelZoom: true }).setView([-4, 112], 5);
    window.dasarPeta(peta);
    lapisan = window.L.layerGroup().addTo(peta);
  }
  lapisan.clearLayers();
  const pts = [];
  L.forEach(o => {
    if (o.lintasan) {
      const ll = dekode(o.lintasan);
      if (ll.length > 1) {
        ll.forEach(p => pts.push(p));
        window.L.polyline(ll, { color: '#fff', weight: 7, opacity: .9, interactive: false }).addTo(lapisan);
        window.L.polyline(ll, { color: WARNA[o.jenisSlug], weight: 4, dashArray: o.jenisSlug === 'peta' ? '9 6' : null })
          .bindTooltip(`${esc(o.jenis)} · ${esc(o.trayek || '')} ${esc(o.jenisSlug === 'peta' ? o.lokasi : '')} · ${esc(o.lintasan_km)} km · ${esc(o.kode_surveyor)}`, { sticky: true })
          .on('click', () => detail(D.observasi.indexOf(o))).addTo(lapisan);
      }
      if (o.jenisSlug === 'peta') return;
    }
    if (o.lat === '' || o.lat == null) return;
    const ll = [+o.lat, +o.lon]; pts.push(ll);
    if (+o.akurasi_m > 0 && +o.akurasi_m < 500) window.L.circle(ll, { radius: +o.akurasi_m, color: WARNA[o.jenisSlug], weight: 1, opacity: .4, fillOpacity: .06, interactive: false }).addTo(lapisan);
    const m = o.jenisSlug === 'peta' ? window.L.marker(ll, { icon: window.L.divIcon({ className: 'usul-ic', html: '<i></i>', iconSize: [18, 18] }) }) : window.L.circleMarker(ll, { radius: 6, color: '#fff', weight: 1.5, fillColor: WARNA[o.jenisSlug], fillOpacity: 1 });
    const el = document.createElement('div');
    el.innerHTML = `<b>${esc(o.jenis)} · ${esc(o.lokasi || o.trayek)}</b><br>${esc(o.kode_surveyor)} · ${esc(o.surveyor)}<br>${tgl(o.diterima)}<br><a href="#" data-i="${D.observasi.indexOf(o)}">Lihat detail</a>`;
    el.querySelector('a').onclick = ev => { ev.preventDefault(); detail(D.observasi.indexOf(o)); };
    m.bindPopup(el).addTo(lapisan);
  });
  if (pts.length) peta.fitBounds(pts, { padding: [30, 30], maxZoom: 15 });
  setTimeout(() => peta.invalidateSize(), 50);
}

$('#tObs').addEventListener('click', e => { const tr = e.target.closest('tr[data-i]'); if (tr) detail(+tr.dataset.i); });
$('#dTutup').onclick = () => { $('#drawer').classList.remove('on'); $('#drawer').setAttribute('aria-hidden', 'true'); };

async function tabel(kota, jenis) {
  const k = kota + '|' + jenis;
  if (!cache[k] || Date.now() - cache[k].t > 30000) { const j = await get({ action: 'data', kota, jenis }); cache[k] = { t: Date.now(), d: j.tabel[0] }; }
  return cache[k].d;
}
const META_LBL = { diterima: 'Diterima server', id: 'ID observasi', kota: 'Kota', jenis: 'Jenis objek', surveyor: 'Nama surveyor', kode_surveyor: 'Kode surveyor', mulai: 'Mulai pengamatan', selesai: 'Selesai pengamatan',
  lokasi: 'Lokasi/halte naik', id_jenis_lokasi: 'Jenis lokasi', sistem: 'Sistem layanan', trayek: 'Kode trayek', id_arah: 'Arah/tujuan', id_nomor_armada: 'Nomor lambung/pelat', id_jenis_kendaraan: 'Jenis kendaraan', id_halte_turun: 'Halte turun',
  id_periode: 'Periode', id_cuaca: 'Cuaca', lat: 'Lintang', lon: 'Bujur', akurasi_m: 'Akurasi GPS (m)', id_ref_lat: 'Lintang halte (data trayek)', id_ref_lon: 'Bujur halte (data trayek)', foto_umum: 'Foto tampak umum', jumlah_foto: 'Jumlah foto', folder_foto: 'Folder foto', perangkat: 'Perangkat' };
function labelMap(jenis) {
  const m = { ...META_LBL }, I = (window.INSTRUMEN || {})[jenis];
  if (I) I.bagian.forEach(b => b.butir.forEach(x => { m[x.id] = `${x.ref && /^(HLT|BUS)-/.test(x.ref) ? x.ref + ' · ' : ''}${b.judul}: ${x.t}`; if (x.n) m[x.id + '__n'] = `${x.ref ? x.ref + ' · ' : ''}${x.n.t} (${x.n.unit})`; }));
  Object.assign(m, { id_tipe_usulan: 'Jenis usulan', id_operator: 'Operator', lintasan_polyline: 'Lintasan (encoded polyline, presisi 5)', lintasan_titik: 'Jumlah titik GPS lintasan', lintasan_km: 'Panjang lintasan (km)', lintasan_mulai: 'Mulai rekam', lintasan_selesai: 'Selesai rekam', lintasan_durasi_menit: 'Durasi rekam (menit)', lintasan_akurasi_median_m: 'Median akurasi GPS (m)', lintasan_henti: 'Titik henti yang ditandai',
    kedatangan_jumlah: 'Jumlah kedatangan dicatat', kedatangan_selang_rata_menit: 'Rata-rata jarak waktu antarbus (menit)', kedatangan_berhenti_rata_detik: 'Rata-rata lama bus berhenti (detik)', kedatangan_rinci: 'Rincian kedatangan', kedatangan_tertinggal_total: 'Jumlah penumpang tertinggal', catatan_umum: 'Catatan umum', foto_lain: 'Foto tambahan' });
  return m;
}
const idFile = u => (String(u).match(/[-\w]{25,}/) || [])[0];
async function detail(i) {
  const o = D.observasi[i]; if (!o) return;
  $('#dJudul').textContent = `${o.jenis} · ${o.lokasi || o.trayek || o.id}`;
  $('#dIsi').innerHTML = '<p class="mut">Memuat isian…</p>';
  $('#drawer').classList.add('on'); $('#drawer').setAttribute('aria-hidden', 'false');
  try {
    const t = await tabel(o.kotaSlug, o.jenisSlug);
    const r = t.baris.find(x => x.id === o.id) || {};
    const LBL = labelMap(o.jenisSlug), urut = Object.keys(LBL);
    const kol = t.kolom.filter(k => r[k] !== '' && r[k] != null).sort((a, b) => { const ia = urut.indexOf(a.replace(/__(foto|catatan)$/, '')), ib = urut.indexOf(b.replace(/__(foto|catatan)$/, '')); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b); });
    const nm = k => { const base = k.replace(/__(foto|catatan)$/, ''); const l = LBL[base] || base; return k.endsWith('__foto') ? `${l} — foto` : k.endsWith('__catatan') ? `${l} — catatan` : l; };
    const rows = kol.map(k => {
      const v = r[k];
      if (k.endsWith('__foto')) return `<dt>${esc(nm(k))}</dt><dd><div class="thumbs">${String(v).split('\n').map(u => idFile(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener"><img loading="lazy" src="https://drive.google.com/thumbnail?id=${esc(idFile(u))}&sz=w300" alt="Foto"></a>` : '').join('')}</div></dd>`;
      if (k === 'folder_foto') return `<dt>Folder foto</dt><dd><a href="${esc(v)}" target="_blank" rel="noopener">Buka di Drive</a></dd>`;
      if (k === 'kedatangan_rinci') { let a = []; try { a = JSON.parse(v); } catch (x) {} return `<dt>Rincian kedatangan</dt><dd>${a.map(x => `${esc(x.trayek || '?')} · tiba ${esc(x.tiba)} · berangkat ${esc(x.berangkat || '–')} · naik ${esc(x.naik)} / turun ${esc(x.turun)}${x.tinggal !== undefined && x.tinggal !== '' ? ' · tertinggal ' + esc(x.tinggal) : ''}`).join('<br>')}</dd>`; }
      if (['kotaSlug', 'jenisSlug', 'id_gpsWaktu'].includes(k)) return '';
      if (k === 'lintasan_polyline') return `<dt>${esc(nm(k))}</dt><dd><span class="small mut">${String(v).length.toLocaleString('id-ID')} karakter · tampil di peta dasbor dan ikut dalam unduhan GeoJSON</span></dd>`;
      if (k === 'lintasan_henti') { let a = []; try { a = JSON.parse(v); } catch (x) {} return `<dt>${esc(nm(k))}</dt><dd>${a.map(x => `${x.urut}. ${esc(x.nama || 'tanpa nama')} · ${esc(x.jam)} · ${(+x.lat).toFixed(5)}, ${(+x.lon).toFixed(5)}`).join('<br>')}</dd>`; }
      return `<dt>${esc(nm(k))}</dt><dd>${esc(/^(diterima|mulai|selesai)$/.test(k) ? new Date(v).toLocaleString('id-ID') : v)}</dd>`;
    }).join('');
    $('#dIsi').innerHTML = `<dl>${rows}</dl>${o.lat !== '' ? `<p style="margin-top:14px"><a href="https://www.google.com/maps?q=${+o.lat},${+o.lon}" target="_blank" rel="noopener">Buka lokasi di Google Maps</a></p>` : ''}<p class="small mut">Foto tampil bila Anda masuk ke akun Google pemilik folder.</p>`;
  } catch (x) { $('#dIsi').innerHTML = `<p class="err">${esc(x.message)}</p>`; }
}

/* ---------------------------------------------------------------- ekspor */
function unduh(nama, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
const stamp = () => { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`; };
$('#unduhCsv').onclick = () => {
  const L = tersaring(); const k = ['diterima', 'id', 'kota', 'jenis', 'kode_surveyor', 'surveyor', 'lokasi', 'sistem', 'trayek', 'lat', 'lon', 'akurasi_m', 'jumlah_foto', 'mulai', 'selesai', 'folder_foto'];
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  unduh(`observasi-ringkas-${stamp()}.csv`, new Blob(['﻿' + [k.join(','), ...L.map(o => k.map(x => q(o[x])).join(','))].join('\n')], { type: 'text/csv;charset=utf-8' }));
};
$('#unduhXlsx').onclick = async () => {
  /* Pustaka Excel (~900 KB) baru dimuat saat tombol ditekan agar halaman admin cepat terbuka. */
  if (!window.XLSX) {
    try { await new Promise((ok, gagal) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; sc.onload = ok; sc.onerror = gagal; document.head.appendChild(sc); }); }
    catch (e) { toast('Pustaka Excel gagal dimuat. Periksa koneksi lalu coba lagi.'); return; }
  }
  const b = $('#unduhXlsx'); b.disabled = true; b.textContent = 'Menyiapkan…';
  try {
    const j = await get({ action: 'data', kota: F.kota || '', jenis: F.jenis || '' });
    const wb = XLSX.utils.book_new();
    j.tabel.forEach(t => { if (!t.baris.length) return; const ws = XLSX.utils.json_to_sheet(t.baris, { header: t.kolom }); XLSX.utils.book_append_sheet(wb, ws, `${t.kota} ${t.jenis}`.slice(0, 31)); });
    if (!wb.SheetNames.length) { toast('Belum ada data untuk diunduh.'); return; }
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    unduh(`observasi-${F.kota || 'semua-kota'}-${stamp()}.xlsx`, new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (x) { toast(x.message); }
  finally { b.disabled = false; b.textContent = 'Unduh Excel lengkap'; }
};

$('#unduhGeo').onclick = async () => {
  const b = $('#unduhGeo'); b.disabled = true; b.textContent = 'Menyiapkan…';
  try {
    const fitur = [];
    for (const jenis of ['peta', 'armada']) {
      const j = await get({ action: 'data', kota: F.kota || '', jenis });
      j.tabel.forEach(t => t.baris.forEach(r => {
        if (F.surveyor && r.kode_surveyor !== F.surveyor) return;
        const prop = { id: r.id, kota: r.kota, sumber: jenis === 'peta' ? 'Usulan peta' : 'Observasi armada', jenis_usulan: r.id_tipe_usulan || (jenis === 'armada' ? 'Trayek (rekaman armada)' : ''),
          kode_trayek: r.trayek || '', nama: r.lokasi || '', sistem: r.sistem || '', jenis_kendaraan: r.id_jenis_kendaraan || '', operator: r.id_operator || '', jenis_lokasi: r.id_jenis_lokasi || '',
          surveyor: r.surveyor, kode_surveyor: r.kode_surveyor, diterima: r.diterima, status_operasi: r.status_operasi || '', status_verifikasi: 'belum diverifikasi' };
        if (r.lintasan_polyline) {
          fitur.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: dekode(String(r.lintasan_polyline)).map(p => [p[1], p[0]]) },
            properties: { ...prop, geom: 'lintasan', km: +r.lintasan_km || null, durasi_menit: +r.lintasan_durasi_menit || null, mulai_rekam: r.lintasan_mulai || '', selesai_rekam: r.lintasan_selesai || '', median_akurasi_m: +r.lintasan_akurasi_median_m || null } });
          let H = []; try { H = JSON.parse(r.lintasan_henti || '[]'); } catch (x) {}
          H.forEach(h => fitur.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [+h.lon, +h.lat] }, properties: { ...prop, geom: 'titik henti', urut: h.urut, nama_henti: h.nama || '', jam: h.jam || '' } }));
        }
        if (jenis === 'peta' && !/trayek/i.test(r.id_tipe_usulan || '') && r.lat !== '' && r.lat != null)
          fitur.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [+r.lon, +r.lat] }, properties: { ...prop, geom: 'titik usulan', akurasi_m: +r.akurasi_m || null } });
      }));
    }
    if (!fitur.length) { toast('Belum ada usulan atau lintasan terekam.'); return; }
    unduh(`usulan-peta-${F.kota || 'semua-kota'}-${stamp()}.geojson`, new Blob([JSON.stringify({ type: 'FeatureCollection', name: 'usulan_peta', crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } }, features: fitur })], { type: 'application/geo+json' }));
    toast(`${fitur.length} fitur diunduh.`);
  } catch (x) { toast(x.message); }
  finally { b.disabled = false; b.textContent = 'Unduh usulan peta (GeoJSON)'; }
};

if (kunci) { muat().then(() => { tampil('dasbor'); mulaiLangsung(); }).catch(() => { sessionStorage.removeItem('srtw-admin'); kunci = ''; tampil('masuk'); }); }
else tampil('masuk');
})();
