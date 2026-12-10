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
const WARNA = { halte: '#15803d', terminal: '#1d4ed8', armada: '#c2410c' };
const NAMA_J = { halte: 'Halte', terminal: 'Terminal', armada: 'Armada' };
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
  chip('#fJenis', [['', 'Semua jenis'], ['halte', 'Halte'], ['terminal', 'Terminal'], ['armada', 'Armada']], 'jenis');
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
      <div class="nums">${['halte', 'terminal', 'armada'].map(j => `<div><b>${A.filter(o => o.jenisSlug === j).length}</b><span>${NAMA_J[j]}</span></div>`).join('')}</div></div>`;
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

function renderPeta(L) {
  if (!window.L) return;
  if (!peta) {
    peta = window.L.map('peta', { scrollWheelZoom: true }).setView([-4, 112], 5);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(peta);
    lapisan = window.L.layerGroup().addTo(peta);
  }
  lapisan.clearLayers();
  const pts = [];
  L.forEach(o => {
    if (o.lat === '' || o.lat == null) return;
    const ll = [+o.lat, +o.lon]; pts.push(ll);
    if (+o.akurasi_m > 0 && +o.akurasi_m < 500) window.L.circle(ll, { radius: +o.akurasi_m, color: WARNA[o.jenisSlug], weight: 1, opacity: .4, fillOpacity: .06, interactive: false }).addTo(lapisan);
    const m = window.L.circleMarker(ll, { radius: 6, color: '#fff', weight: 1.5, fillColor: WARNA[o.jenisSlug], fillOpacity: 1 });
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
  if (I) I.bagian.forEach(b => b.butir.forEach(x => { m[x.id] = `${b.judul}: ${x.t}`; }));
  Object.assign(m, { kedatangan_jumlah: 'Jumlah kedatangan dicatat', kedatangan_selang_rata_menit: 'Rata-rata selang kedatangan (menit)', kedatangan_berhenti_rata_detik: 'Rata-rata lama berhenti (detik)', kedatangan_rinci: 'Rincian kedatangan', catatan_umum: 'Catatan umum', foto_lain: 'Foto tambahan' });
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
      if (k === 'kedatangan_rinci') { let a = []; try { a = JSON.parse(v); } catch (x) {} return `<dt>Rincian kedatangan</dt><dd>${a.map(x => `${esc(x.trayek || '?')} · tiba ${esc(x.tiba)} · berangkat ${esc(x.berangkat || '–')} · naik ${esc(x.naik)} / turun ${esc(x.turun)}`).join('<br>')}</dd>`; }
      if (['kotaSlug', 'jenisSlug', 'id_gpsWaktu'].includes(k)) return '';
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
  if (!window.XLSX) { toast('Pustaka Excel gagal dimuat. Muat ulang halaman.'); return; }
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

if (kunci) { muat().then(() => { tampil('dasbor'); mulaiLangsung(); }).catch(() => { sessionStorage.removeItem('srtw-admin'); kunci = ''; tampil('masuk'); }); }
else tampil('masuk');
})();
