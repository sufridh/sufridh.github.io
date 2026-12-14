/**
 * Survey Riset Transportasi dan Wellbeing
 * Backend observasi lapangan + pembuat kuesioner Google Form.
 *
 * Cara pakai (sekali saja):
 *   1. Jalankan fungsi `siapkan` → membuat spreadsheet data observasi, folder foto
 *      di Drive, kunci admin, dan kode akses surveyor.
 *   2. Jalankan fungsi `buatKuesioner` empat kali → setiap eksekusi membuat 1 Google Form (Jakarta, Palembang, Surakarta, Makassar).
 *   3. Terapkan sebagai aplikasi web: Execute as = Me, Who has access = Anyone.
 *   4. Jalankan `info` untuk melihat semua tautan, kunci admin, dan kode surveyor.
 */

var KOTA = {
  jakarta:   { nama: 'Jakarta',   layanan: ['Transjakarta BRT (koridor utama)', 'Transjakarta non-BRT (Angkutan Umum Integrasi)', 'Transjabodetabek', 'Royaltrans', 'Transjakarta Rusun', 'Mikrotrans (JakLingko)'] },
  palembang: { nama: 'Palembang', layanan: ['Teman Bus Trans Musi', 'Feeder LRT Musi Emas'] },
  surakarta: { nama: 'Surakarta', layanan: ['Batik Solo Trans (koridor 1–5)', 'Feeder Batik Solo Trans', 'Trans Jateng (Solo–Sragen / Solo–Wonogiri)'] },
  makassar:  { nama: 'Makassar',  layanan: ['Trans Sulsel'] }
};
var JENIS = { halte: 'Halte', terminal: 'Terminal', armada: 'Armada', peta: 'Usulan peta' };
var JUDUL = 'Survey Riset Transportasi dan Wellbeing';
/** Folder Google Drive tempat file Google Form (dan spreadsheet jawabannya) disimpan. */
var FOLDER_KUESIONER = '1ExRLEGOqb4Y7lfRDJfubkomieX2KP-0T';
var P = PropertiesService.getScriptProperties();

/* ------------------------------------------------------------------ setup */

function siapkan() {
  var props = P.getProperties();
  if (!props.SHEET_ID) {
    var ss = SpreadsheetApp.create(JUDUL + ' — Data Observasi');
    var first = ss.getSheets()[0];
    first.setName('Ringkasan');
    first.getRange('A1').setValue('Data observasi lapangan. Setiap kota dan jenis objek punya tab sendiri; kolom bertambah otomatis.');
    P.setProperty('SHEET_ID', ss.getId());
  }
  if (!props.FOLDER_ID) {
    var root = DriveApp.createFolder(JUDUL + ' — Foto Observasi');
    P.setProperty('FOLDER_ID', root.getId());
    Object.keys(KOTA).forEach(function (k) { root.createFolder(KOTA[k].nama); });
  }
  if (!props.ADMIN_KEY) P.setProperty('ADMIN_KEY', acak_(24));
  if (!props.KODE_SURVEYOR) P.setProperty('KODE_SURVEYOR', 'SRTW-' + acak_(6).toUpperCase());
  var ss2 = SpreadsheetApp.openById(P.getProperty('SHEET_ID'));
  Object.keys(KOTA).forEach(function (k) {
    Object.keys(JENIS).forEach(function (j) { tab_(ss2, k, j); });
  });
  info();
}

function info() {
  var p = P.getProperties();
  var forms = p.FORMS ? JSON.parse(p.FORMS) : {};
  var out = {
    spreadsheet: p.SHEET_ID ? 'https://docs.google.com/spreadsheets/d/' + p.SHEET_ID + '/edit' : null,
    folderFoto: p.FOLDER_ID ? 'https://drive.google.com/drive/folders/' + p.FOLDER_ID : null,
    kunciAdmin: p.ADMIN_KEY,
    kodeSurveyor: p.KODE_SURVEYOR,
    kuesioner: forms,
    spreadsheetKuesioner: p.QSHEET_ID ? 'https://docs.google.com/spreadsheets/d/' + p.QSHEET_ID + '/edit' : null,
    webApp: ScriptApp.getService().getUrl()
  };
  Logger.log(JSON.stringify(out, null, 2));
  return out;
}

function acak_(n) {
  var c = 'abcdefghijkmnpqrstuvwxyz23456789', s = '';
  for (var i = 0; i < n; i++) s += c.charAt(Math.floor(Math.random() * c.length));
  return s;
}

/* ------------------------------------------------------------------ sheets */

var META = ['diterima', 'id', 'kota', 'jenis', 'surveyor', 'kode_surveyor', 'perangkat', 'mulai', 'selesai',
            'lat', 'lon', 'akurasi_m', 'lokasi', 'sistem', 'trayek', 'jumlah_foto', 'folder_foto'];

function tab_(ss, kota, jenis) {
  var name = KOTA[kota].nama + ' – ' + JENIS[jenis];
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, META.length).setValues([META]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function header_(sh) {
  var lc = sh.getLastColumn();
  return lc ? sh.getRange(1, 1, 1, lc).getValues()[0] : [];
}

/* ------------------------------------------------------------------ web app */

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var q = (e && e.parameter) || {};
  try {
    if (q.action === 'cek') {
      return json_({ ok: P.getProperty('KODE_SURVEYOR') === String(q.kode || '').trim().toUpperCase() });
    }
    if (q.action === 'peta') {
      if (P.getProperty('KODE_SURVEYOR') !== String(q.kode || '').trim().toUpperCase()) return json_({ ok: false, error: 'Kode akses surveyor tidak berlaku.' });
      if (!KOTA[q.kota]) return json_({ ok: false, error: 'Kota tidak dikenal.' });
      return json_(petaKota_(q.kota));
    }
    if (q.action === 'ringkasan' || q.action === 'data') {
      if (q.key !== P.getProperty('ADMIN_KEY')) return json_({ ok: false, error: 'Kunci admin salah.' });
      return json_(q.action === 'ringkasan' ? ringkasan_() : dataKota_(q.kota, q.jenis));
    }
    return json_({ ok: true, layanan: JUDUL });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Format data tidak dikenali.' }); }
  if (String(body.kode || '').trim().toUpperCase() !== P.getProperty('KODE_SURVEYOR')) {
    return json_({ ok: false, error: 'Kode akses surveyor tidak berlaku.' });
  }
  if (!KOTA[body.kota]) return json_({ ok: false, error: 'Kota tidak dikenal.' });
  try {
    if (body.action === 'foto') return json_(simpanFoto_(body));
    if (body.action === 'observasi') return json_(simpanObservasi_(body));
    return json_({ ok: false, error: 'Aksi tidak dikenal.' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function folderObs_(kota, id) {
  var root = DriveApp.getFolderById(P.getProperty('FOLDER_ID'));
  var kf = root.getFoldersByName(KOTA[kota].nama);
  var kotaF = kf.hasNext() ? kf.next() : root.createFolder(KOTA[kota].nama);
  var tgl = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  var tf = kotaF.getFoldersByName(tgl);
  var tglF = tf.hasNext() ? tf.next() : kotaF.createFolder(tgl);
  var of = tglF.getFoldersByName(id);
  return of.hasNext() ? of.next() : tglF.createFolder(id);
}

function simpanFoto_(b) {
  var id = String(b.id || '').replace(/[^\w\-]/g, '');
  if (!id) throw new Error('ID observasi kosong.');
  var m = String(b.data || '').match(/^data:(image\/[a-z+]+);base64,(.+)$/);
  if (!m) throw new Error('Foto tidak valid.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var folder;
  try { folder = folderObs_(b.kota, id); } finally { lock.releaseLock(); }
  var nama = String(b.nama || 'foto').replace(/[^\w\-.]/g, '_').slice(0, 80);
  var file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], nama));
  return { ok: true, fileId: file.getId(), url: file.getUrl(), folder: folder.getUrl() };
}

function simpanObservasi_(b) {
  var id = String(b.id || '').replace(/[^\w\-]/g, '');
  if (!JENIS[b.jenis]) throw new Error('Jenis objek tidak dikenal.');
  var ss = SpreadsheetApp.openById(P.getProperty('SHEET_ID'));
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = tab_(ss, b.kota, b.jenis);
    // jangan simpan dua kali bila dikirim ulang
    var last = sh.getLastRow();
    if (last > 1) {
      var ids = sh.getRange(2, 2, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) if (ids[i][0] === id) return { ok: true, duplikat: true };
    }
    var row = {
      diterima: new Date(), id: id, kota: KOTA[b.kota].nama, jenis: JENIS[b.jenis],
      surveyor: b.surveyor || '', kode_surveyor: b.kodeSurveyor || '', perangkat: b.perangkat || '',
      mulai: b.mulai || '', selesai: b.selesai || '', lat: b.lat || '', lon: b.lon || '', akurasi_m: b.akurasi || '',
      lokasi: b.lokasi || '', sistem: b.sistem || '', trayek: b.trayek || '',
      jumlah_foto: b.jumlahFoto || 0, folder_foto: b.folderFoto || ''
    };
    var jaw = b.jawaban || {};
    Object.keys(jaw).forEach(function (k) {
      var v = jaw[k];
      row[k] = (v && typeof v === 'object') ? JSON.stringify(v) : v;
    });
    var head = header_(sh);
    var baru = Object.keys(row).filter(function (k) { return head.indexOf(k) < 0; });
    if (baru.length) {
      sh.getRange(1, head.length + 1, 1, baru.length).setValues([baru]).setFontWeight('bold');
      head = head.concat(baru);
    }
    sh.appendRow(head.map(function (k) { return row.hasOwnProperty(k) ? row[k] : ''; }));
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ admin */

function bacaTab_(sh) {
  var v = sh.getDataRange().getValues();
  if (v.length < 2) return [];
  var h = v[0];
  return v.slice(1).map(function (r) {
    var o = {};
    h.forEach(function (k, i) { o[k] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
    return o;
  });
}

function ringkasan_() {
  var ss = SpreadsheetApp.openById(P.getProperty('SHEET_ID'));
  var hasil = [];
  Object.keys(KOTA).forEach(function (k) {
    Object.keys(JENIS).forEach(function (j) {
      bacaTab_(tab_(ss, k, j)).forEach(function (r) {
        hasil.push({ id: r.id, kotaSlug: k, kota: r.kota, jenisSlug: j, jenis: r.jenis, diterima: r.diterima, surveyor: r.surveyor,
                     kode_surveyor: r.kode_surveyor, lokasi: r.lokasi, sistem: r.sistem, trayek: r.trayek, lat: r.lat, lon: r.lon,
                     akurasi_m: r.akurasi_m, jumlah_foto: r.jumlah_foto, folder_foto: r.folder_foto, mulai: r.mulai, selesai: r.selesai,
                     tipe: r.id_tipe_usulan || '', lintasan: r.lintasan_polyline || '', lintasan_km: r.lintasan_km || '' });
      });
    });
  });
  return { ok: true, waktu: new Date().toISOString(), observasi: hasil,
           sheet: 'https://docs.google.com/spreadsheets/d/' + P.getProperty('SHEET_ID') + '/edit',
           folder: 'https://drive.google.com/drive/folders/' + P.getProperty('FOLDER_ID'),
           kodeSurveyor: P.getProperty('KODE_SURVEYOR'),
           kuesioner: P.getProperty('FORMS') ? JSON.parse(P.getProperty('FORMS')) : {} };
}

/** Titik observasi satu kota untuk peta progres tim (tanpa isian rinci). */
function petaKota_(kota) {
  var ss = SpreadsheetApp.openById(P.getProperty('SHEET_ID'));
  var out = [];
  Object.keys(JENIS).forEach(function (j) {
    bacaTab_(tab_(ss, kota, j)).forEach(function (r) {
      out.push({ id: r.id, jenis: j, lokasi: r.lokasi, trayek: r.trayek, lat: r.lat, lon: r.lon,
                 kode: r.kode_surveyor, surveyor: r.surveyor, diterima: r.diterima,
                 tipe: r.id_tipe_usulan || '', jalur: r.lintasan_polyline || '' });
    });
  });
  return { ok: true, waktu: new Date().toISOString(), titik: out };
}

function dataKota_(kota, jenis) {
  var ss = SpreadsheetApp.openById(P.getProperty('SHEET_ID'));
  var ks = kota && KOTA[kota] ? [kota] : Object.keys(KOTA);
  var js = jenis && JENIS[jenis] ? [jenis] : Object.keys(JENIS);
  var out = [];
  ks.forEach(function (k) { js.forEach(function (j) {
    var sh = tab_(ss, k, j);
    out.push({ kota: KOTA[k].nama, jenis: JENIS[j], kolom: header_(sh), baris: bacaTab_(sh) });
  }); });
  return { ok: true, tabel: out };
}

/* ------------------------------------------------------------------ kuesioner */

var SKALA7 = ['Sangat tidak setuju', 'Sangat setuju'];
var DESKRIPSI_DATA = 'Jawaban Anda bersifat rahasia dan hanya dipakai untuk keperluan penelitian. Hasil disajikan secara agregat tanpa identitas pribadi. ' +
  'Lokasi hanya dipakai untuk memetakan sebaran responden, dan nomor HP hanya dipakai untuk menghubungi pemenang undian hadiah berupa saldo Shopeepay/ Dana. ' +
  'Keduanya tidak dipublikasikan dan tidak dibagikan kepada pihak lain.';
/* Pengantar formulir kuesioner (deskripsi di bawah judul formulir). */
function pengantarForm_(kota) {
  return 'Perkenalkan saya Zenia F Saraswati Mahasiswa S-3 Perencanaan Wilayah dan Kota, Institut Teknologi Bandung yang sedang menyelesaikan studi Penelitian Disertasi saya dengan judul ' +
    'Relasi Persepsi Kualitas Pelayanan Angkutan Umum Massal yang Berelasi dengan Subjective Well-Being di Perkotaan Indonesia.\n\n' +
    'Survei ini merupakan bagian dari penelitian saya mengenai kualitas layanan bus/BRT, pengalaman perjalanan, dan kualitas hidup penumpang di Kota ' + kota + ', ' +
    'dengan waktu pengisian sekitar 15–20 menit di setiap kuesionernya. Tidak ada jawaban benar atau salah, silakan jawab sesuai pengalaman Anda.\n\n' +
    DESKRIPSI_DATA + '\n\n' +
    'Mohon bantuan pengisian kuesioner untuk kelancaran penelitian ini. Atas kebaikannya, saya ucapkan terima kasih.';
}
var JUDUL_ALAMAT = 'Alamat tempat tinggal';
var BANTU_ALAMAT = 'Tulis nama jalan atau gang, RT/RW, dan kelurahan. Nomor rumah boleh tidak ditulis. Contoh: Jl. Kramat Raya Gg. Mawar, RT 03/RW 05, Kel. Kenari';
var JUDUL_HP = 'Nomor HP/WhatsApp untuk hadiah (opsional)';
var BANTU_HP = 'Silakan mengisi apabila ingin ikut undian hadiah bagi responden. Nomor ini tidak dipakai dalam analisis. Contoh: 081234567890';

/* Pengantar tiap bagian (teks keterangan di bawah judul halaman). */
var ANONIM_ = ' Seluruh jawaban dibuat anonim dan tidak dibagikan untuk memastikan keamanan data responden.';
var SKALA_SETUJU_ = 'Berikut adalah pernyataan tentang layanan bus/BRT yang paling sering Anda gunakan. Seberapa setuju Anda dengan setiap pernyataan?\n1 = sangat tidak setuju, 7 = sangat setuju.';
var BANTU_BAGIAN = {
  A: 'Bagian ini bertujuan untuk memahami karakteristik sosiodemografi dan kebiasaan perjalanan penumpang bus/BRT.' + ANONIM_,
  B: 'Bagian ini bermaksud untuk memahami kondisi ekonomi yang berpotensi berpengaruh terhadap kebutuhan perjalanan dan kepuasan menggunakan layanan bus/BRT.' + ANONIM_,
  C: 'Bagian ini bertujuan untuk memahami keberagaman kebiasaan perjalanan masyarakat sehari-hari.',
  D: [
    'Bagian ini bertujuan mengetahui kualitas layanan bus/BRT yang Anda gunakan dari aspek kondisi fisik fasilitas dan pelayanan.',
    'Bagian ini bertujuan mengetahui kualitas layanan bus/BRT yang Anda gunakan dari aspek keandalan sistem pelayanan.',
    'Bagian ini bertujuan mengetahui kepekaan petugas dan operator layanan bus/BRT dalam membantu kelancaran perjalanan Anda.',
    'Bagian ini bertujuan mengetahui kualitas layanan bus/BRT dalam menjamin keamanan, kenyamanan, dan kelancaran perjalanan Anda.',
    'Bagian ini bertujuan mengetahui kepekaan petugas dan operator layanan bus/BRT untuk memastikan layanan yang diberikan sesuai dengan kebutuhan perjalanan Anda.',
    'Bagian ini bertujuan mengetahui upaya yang diberikan layanan bus/BRT untuk mewujudkan suasana interaksi antarpenumpang yang kondusif dan nyaman.'
  ].map(function (t) { return t + '\n\n' + SKALA_SETUJU_; }),
  E: 'Pikirkan perjalanan dengan bus/BRT yang paling sering Anda lakukan dalam satu bulan terakhir. ' +
    'Pilih angka yang paling menggambarkan perasaan Anda: −3 berarti sangat condong ke keadaan di sebelah kiri, +3 sangat condong ke keadaan di sebelah kanan, dan 0 netral.',
  E1: 'Bagian E bermaksud untuk memahami tingkat kepuasan Anda terhadap layanan bus/BRT yang sering digunakan berdasarkan persepsi keamanan, kenyamanan, kemudahan, dan kesenangan yang Anda rasakan. ' +
    'Silakan mengisi pernyataan yang paling sesuai menggambarkan perasaan Anda.\n\n',
  F: 'Pernyataan di bawah bertujuan untuk memahami kemudahan Anda melakukan kegiatan sehari-hari selama menggunakan cara bepergian/kebiasaan perjalanan saat ini.\n\n' +
    'Seberapa setuju Anda dengan pernyataan berikut?\n1 = sangat tidak setuju, 7 = sangat setuju.',
  G: 'Bagian ini bertujuan untuk memahami penilaian Anda terhadap kualitas hidup Anda secara keseluruhan.\n\n' +
    'Seberapa setuju Anda dengan pernyataan berikut?\n1 = sangat tidak setuju, 7 = sangat setuju.',
  Penutup: 'Terima kasih telah mengikuti survei ini sampai akhir. Sebagai apresiasi, kami memberikan hadiah berupa saldo e-money bagi Bapak/Ibu yang telah berkontribusi ' +
    'sebesar RpXXXX bagi XX responden dan RpXXXX bagi XXX responden.\n\nTerima kasih atas keikutsertaannya membantu pengisian kuesioner penelitian ini.'
};
function validasiHp_() {
  return FormApp.createTextValidation().setHelpText('Tulis nomor HP Indonesia yang diawali 08, 62, atau +62, tanpa spasi.')
    .requireTextMatchesPattern('^(\\+62|62|0)8[0-9]{7,12}$').build();
}
var KOLOM_STS = ['−3', '−2', '−1', '0', '+1', '+2', '+3'];

var SERVPERF = [
  ['Tangibles (bukti fisik)', [
    ['TG1', 'Bagian dalam bus/BRT (kursi, lantai, jendela) bersih.'],
    ['TG2', 'Kursi di dalam bus/BRT dalam kondisi baik dan nyaman untuk duduk.'],
    ['TG3', 'Suhu dan sirkulasi udara di dalam bus/BRT nyaman & sejuk.'],
    ['TG4', 'Kondisi mesin bus/BRT terawat.'],
    ['TG5', 'Halte memiliki fasilitas yang memadai (atap, tempat duduk, penerangan).'],
    ['TG6', 'Petugas dan pengemudi berpenampilan rapi.'],
    ['TG7', 'Kondisi eksterior kendaraan bus/BRT terawat.']]],
  ['Reliability (keandalan)', [
    ['RL1', 'Bus/BRT datang dan berangkat sesuai jadwal.'],
    ['RL2', 'Waktu menunggu bus/BRT di halte wajar.'],
    ['RL3', 'Waktu tempuh bus/BRT sampai tujuan wajar.'],
    ['RL4', 'Bus/BRT berhenti untuk menaik-turunkan penumpang di setiap titik halte yang semestinya.'],
    ['RL5', 'Jumlah armada bus/BRT memadai, termasuk pada jam sibuk.']]],
  ['Responsiveness (daya tanggap/kepekaan) Operator Bus', [
    ['RS1', 'Petugas cepat menanggapi permintaan atau keluhan penumpang.'],
    ['RS2', 'Petugas bersedia membantu penumpang yang membutuhkan.'],
    ['RS3', 'Petugas bersedia memberi informasi yang saya butuhkan (misalnya halte tujuan).'],
    ['RS4', 'Informasi rute dan jadwal mudah diperoleh dan dipahami.']]],
  ['Assurance (kualitas layanan yang terjamin)', [
    ['AS1', 'Pengemudi mengemudikan bus/BRT dengan aman dan berhati-hati.'],
    ['AS2', 'Pengemudi menaati peraturan lalu lintas.'],
    ['AS3', 'Petugas dan pengemudi bersikap sopan kepada penumpang.'],
    ['AS4', 'Bus/BRT dilengkapi dengan CCTV atau petugas untuk melindungi penumpang dari kriminalitas'],
    ['AS5', 'Petugas memahami rute dan prosedur layanan dengan baik.']]],
  ['Empathy (empati)', [
    ['EM1', 'Petugas memahami kebutuhan khusus penumpang (lansia, penyandang disabilitas, ibu hamil, penumpang yang membawa anak).'],
    ['EM2', 'Petugas tidak terburu-buru saat penumpang naik dan turun.'],
    ['EM3', 'Bus/BRT dan halte mudah digunakan oleh lansia dan penyandang disabilitas.'],
    ['EM4', 'Jam operasional bus/BRT sesuai dengan kebutuhan perjalanan saya.']]],
  ['Interaksi antarpenumpang', [
    ['PI1', 'Petugas bus/BRT menjaga suasana agar penumpang lain tidak membuat kebisingan yang mengganggu'],
    ['PI2', 'Terdapat himbauan (secara lisan, visual, atau dari petugas khusus) agar penumpang menjaga kebersihan (tidak membuang sampah dan tidak makan sembarangan).'],
    ['PI3', 'Terdapat himbauan (secara lisan, visual, atau dari petugas khusus) agar penumpang lain bersikap sopan, termasuk memberikan kursi prioritas kepada yang membutuhkan.'],
    ['PI4', 'Terdapat himbauan (secara lisan, visual, atau dari petugas khusus) agar penumpang lain naik dan turun dengan tertib (tidak berdesakan dan tidak menghambat keberangkatan).'],
    ['PI5', 'Terdapat himbauan (secara lisan, visual, atau dari petugas khusus) agar penumpang lain tidak mengganggu, tidak merundung, dan tidak melakukan hal yang tidak pantas.']]]
];

var STS = [
  ['Rasa aman (safety)', [
    ['SF1', 'Saya merasa selama menggunakan bus/BRT, keselamatan dan keamanan perjalanan saya: ', 'sangat buruk', 'sangat baik'],
    ['SF2', 'Perasaan saya terhadap risiko kecelakaan selama menaiki bus/BRT:', 'sangat cemas', 'sangat tenang'],
    ['SF3', 'Perasaan saya terhadap risiko/ancaman kejahatan (pencopetan, pelecehan) selama menaiki bus/BRT:', 'sangat cemas', 'sangat tenang'],
    ['SF4', 'Perasaan saya terkait keselamatan saya saat menunggu kedatangan, naik dan turun dari bus/BRT:', 'sangat cemas', 'sangat tenang']]],
  ['Kenyamanan (comfort)', [
    ['CF1', 'Dari sisi kenyamanan tubuh, perjalanan saya dengan bus/BRT berjalan:', 'sangat buruk', 'sangat baik'],
    ['CF2', 'Setibanya di tujuan, badan saya terasa:', 'sangat lelah', 'sangat segar'],
    ['CF3', 'Selama di dalam bus/BRT, saya merasa:', 'sangat resah & sesak', 'sangat leluasa & tenang'],
    ['CF4', 'Saat menunggu di halte dalam cuaca panas atau hujan, saya merasa:', 'sangat cemas, tidak terlindungi', 'sangat tenang, terlindungi']]],
  ['Kemudahan (convenience)', [
    ['CV1', 'Dari sisi kemudahan dan kelancaran, perjalanan saya dengan bus/BRT berjalan:', 'sangat buruk', 'sangat baik'],
    ['CV2', 'Terkait waktu perjalanan saya, saya merasa:', 'sangat terburu-buru', 'sangat santai'],
    ['CV3', 'Saat menunggu dan berpindah moda, saya merasa:', 'sangat gelisah', 'sangat tenang'],
    ['CV4', 'Perjalanan dari rumah ke halte dan sebaliknya terasa:', 'sangat sulit', 'sangat mudah']]],
  ['Kesenangan (pleasure)', [
    ['PL1', 'Sebagai sebuah pengalaman, perjalanan saya dengan bus/BRT terasa:', 'sangat tidak menyenangkan', 'sangat menyenangkan'],
    ['PL2', 'Selama di dalam bus/BRT, saya merasa:', 'sangat bosan', 'sangat antusias'],
    ['PL3', 'Selama di dalam bus/BRT, saat beristirahat, membaca, atau memakai ponsel, saya merasa:', 'sangat tidak nyaman, terburu-buru', 'sangat nyaman, tenang'],
    ['PL4', 'Setelah perjalanan dengan bus/BRT, suasana hati saya:', 'jauh memburuk', 'jauh membaik']]],
  ['Penilaian keseluruhan', [
    ['TS1', 'Secara keseluruhan, perjalanan saya dengan bus/BRT:', 'berjalan sangat buruk', 'berjalan sangat baik'],
    ['TS2', 'Secara keseluruhan, perjalanan saya dengan bus/BRT memiliki standar:', 'sangat rendah', 'sangat tinggi']]]
];

var PA = [
  ['PA1', 'Dengan cara saya bepergian saat ini, mudah bagi saya melakukan kegiatan sehari-hari.'],
  ['PA2', 'Dengan cara saya bepergian saat ini, saya dapat menjalani hidup sesuai keinginan saya.'],
  ['PA3', 'Dengan cara saya bepergian saat ini, saya dapat melakukan semua kegiatan yang saya sukai.'],
  ['PA4', 'Dengan cara saya bepergian saat ini, akses ke kegiatan yang saya inginkan memuaskan.']
];
var QOL = [
  ['QL1', 'Saya puas dengan kehidupan saya saat ini.'],
  ['QL2', 'Dibandingkan tahun lalu, saya lebih puas dengan kehidupan saya saat ini.'],
  ['QL3', 'Kehidupan saya sehari-hari terasa utuh dan tercukupi.'],
  ['QL4', 'Saya merasa tidak tenang dan banyak kesulitan dalam kehidupan sehari-hari.'],
  ['QL5', 'Saya merasa bahagia.'],
  ['QL6', 'Saya merasa sehat.']
];

/** Daftar kecamatan per kota (batas RBI BIG). */
var KECAMATAN = {"jakarta": ["Cakung", "Cempaka Putih", "Cengkareng", "Cilandak", "Cilincing", "Cipayung", "Ciracas", "Duren Sawit", "Gambir", "Grogol Petamburan", "Jagakarsa", "Jatinegara", "Johar Baru", "Kalideres", "Kebayoran Baru", "Kebayoran Lama", "Kebon Jeruk", "Kelapa Gading", "Kemayoran", "Kembangan", "Koja", "Kramatjati", "Makasar", "Mampang Prapatan", "Matraman", "Menteng", "Pademangan", "Pal Merah", "Pancoran", "Pasar Minggu", "Pasar Rebo", "Penjaringan", "Pesanggrahan", "Pulogadung", "Sawah Besar", "Senen", "Setiabudi", "Taman Sari", "Tambora", "Tanah Abang", "Tanjung Priok", "Tebet"], "palembang": ["Alang-alang Lebar", "Bukitkecil", "Gandus", "Ilir Barat Dua", "Ilir Barat Satu", "Ilir Timur Dua", "Ilir Timur Satu", "Ilir Timur Tiga", "Jakabaring", "Kalidoni", "Kemuning", "Kertapati", "Plaju", "Sako", "Seberang Ulu Dua", "Seberang Ulu Satu", "Sematangborang", "Sukarami"], "surakarta": ["Banjarsari", "Jebres", "Laweyan", "Pasar Kliwon", "Serengan"], "makassar": ["Biringkanaya", "Bontoala", "Makassar", "Mamajang", "Manggala", "Mariso", "Panakkukang", "Rappocini", "Tallo", "Tamalanrea", "Tamalate", "Ujung Pandang", "Ujung Tanah", "Wajo", "Kepulauan Sangkarrang"]};

function angka_(min, max) {
  return FormApp.createTextValidation().setHelpText('Isi dengan angka ' + min + '–' + max + '.').requireNumberBetween(min, max).build();
}

function buatKuesioner() {
  var tujuan = DriveApp.getFolderById(FOLDER_KUESIONER);
  if (!P.getProperty('QSHEET_ID')) {
    var qs = SpreadsheetApp.create(JUDUL + ' — Jawaban Kuesioner');
    P.setProperty('QSHEET_ID', qs.getId());
    DriveApp.getFileById(qs.getId()).moveTo(tujuan);
  }
  var forms = P.getProperty('FORMS') ? JSON.parse(P.getProperty('FORMS')) : {};
  // Satu formulir per eksekusi agar tidak melewati batas waktu 6 menit. Jalankan ulang sampai keempat formulir selesai.
  var sisa = Object.keys(KOTA).filter(function (k) { return !forms[k]; });
  if (sisa.length) {
    var k = sisa[0];
    // buang formulir setengah jadi dari eksekusi sebelumnya yang terhenti
    var sah = Object.keys(forms).map(function (x) { return forms[x].id; });
    var it = DriveApp.getFilesByName('Kuesioner Penumpang Bus/BRT \u2014 ' + KOTA[k].nama);
    while (it.hasNext()) { var fl = it.next(); if (sah.indexOf(fl.getId()) < 0) fl.setTrashed(true); }
    var f = buatForm_(k);
    f.setDestination(FormApp.DestinationType.SPREADSHEET, P.getProperty('QSHEET_ID'));
    DriveApp.getFileById(f.getId()).moveTo(tujuan);
    forms[k] = { isi: f.getPublishedUrl(), sunting: f.getEditUrl(), id: f.getId() };
    P.setProperty('FORMS', JSON.stringify(forms));
    Logger.log('Selesai: ' + KOTA[k].nama + '. Sisa: ' + (sisa.length - 1) + ' formulir.');
  }
  // beri nama tab jawaban sesuai kota
  var ss = SpreadsheetApp.openById(P.getProperty('QSHEET_ID'));
  ss.getSheets().forEach(function (sh) {
    var url = sh.getFormUrl();
    if (!url) return;
    Object.keys(forms).forEach(function (k) {
      if (url.indexOf(forms[k].id) >= 0 && sh.getName() !== 'Jawaban ' + KOTA[k].nama) sh.setName('Jawaban ' + KOTA[k].nama);
    });
  });
  var awal = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1');
  if (awal && ss.getSheets().length > 1) ss.deleteSheet(awal);
  info();
}

/** Menambahkan butir alamat dan nomor HP ke formulir yang sudah ada (aman dijalankan ulang). */
function tambahKontak() {
  var forms = JSON.parse(P.getProperty('FORMS') || '{}');
  Object.keys(forms).forEach(function (k) {
    var f = FormApp.openById(forms[k].id);
    f.setDescription(f.getDescription().replace(/Jawaban Anda bersifat rahasia[\s\S]*$/, DESKRIPSI_DATA));
    var items = f.getItems();
    var judul = items.map(function (it) { return it.getTitle(); });
    if (judul.indexOf(JUDUL_ALAMAT) < 0) {
      var idx = judul.indexOf('Kecamatan tempat tinggal');
      var a = f.addTextItem().setTitle(JUDUL_ALAMAT).setHelpText(BANTU_ALAMAT).setRequired(true);
      if (idx >= 0) f.moveItem(a.getIndex(), idx + 1);
    }
    if (judul.indexOf(JUDUL_HP) < 0) {
      f.addTextItem().setTitle(JUDUL_HP).setHelpText(BANTU_HP).setValidation(validasiHp_());
    }
    Logger.log(KOTA[k].nama + ': alamat dan nomor HP sudah ada.');
  });
}

function buatForm_(k) {
  var kota = KOTA[k].nama;
  var f = FormApp.create('Kuesioner Penumpang Bus/BRT — ' + kota);
  f.setTitle('Kuesioner Penumpang Bus/BRT Kota ' + kota)
   .setDescription(pengantarForm_(kota))
   .setProgressBar(true)
   .setCollectEmail(false)
   .setAllowResponseEdits(false)
   .setShowLinkToRespondAgain(true)
   .setConfirmationMessage('Terima kasih atas waktu dan jawaban Anda. Partisipasi Anda sangat membantu penelitian ini.');

  // Persetujuan
  // Setiap pertanyaan penyaring diletakkan di bagian tersendiri agar lompatan "kirim formulir" bekerja.
  var setuju = f.addMultipleChoiceItem().setTitle('Apakah Anda bersedia mengikuti survei ini?').setRequired(true);
  setuju.setChoices([setuju.createChoice('Ya, saya bersedia', FormApp.PageNavigationType.CONTINUE),
                     setuju.createChoice('Tidak bersedia', FormApp.PageNavigationType.SUBMIT)]);
  f.addPageBreakItem().setTitle('Penyaringan');
  var umur = f.addMultipleChoiceItem().setTitle('Apakah usia Anda 17 tahun atau lebih?').setRequired(true);
  umur.setChoices([umur.createChoice('Ya', FormApp.PageNavigationType.CONTINUE),
                   umur.createChoice('Tidak', FormApp.PageNavigationType.SUBMIT)]);
  f.addPageBreakItem().setTitle('Penggunaan bus/BRT');
  var pakai = f.addMultipleChoiceItem().setTitle('Dalam satu bulan terakhir, apakah Anda menggunakan bus/BRT di Kota ' + kota + '?').setRequired(true);
  pakai.setChoices([pakai.createChoice('Ya', FormApp.PageNavigationType.CONTINUE),
                    pakai.createChoice('Tidak', FormApp.PageNavigationType.SUBMIT)]);
  f.addPageBreakItem().setTitle('Layanan yang digunakan');
  f.addCheckboxItem().setTitle('Layanan bus/BRT apa saja yang Anda gunakan dalam satu bulan terakhir?')
    .setChoiceValues(KOTA[k].layanan).showOtherOption(true).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Dari layanan tersebut, mana yang paling sering Anda gunakan?')
    .setHelpText('Pertanyaan berikutnya merujuk pada layanan yang dipilih di sini. ')
    .setChoiceValues(KOTA[k].layanan).showOtherOption(true).setRequired(true);
  f.addTextItem().setTitle('Koridor atau kode trayek yang paling sering Anda naiki')
    .setHelpText('Contoh: Koridor 1, 9A, JAK.01, K2. Boleh dikosongkan bila tidak ingat.');

  // A. Profil sosial
  f.addPageBreakItem().setTitle('Bagian A. Profil responden').setHelpText(BANTU_BAGIAN.A);
  f.addTextItem().setTitle('Usia (tahun)').setValidation(angka_(17, 100)).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Jenis kelamin').setChoiceValues(['Perempuan', 'Laki-laki']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Status pernikahan').setChoiceValues(['Belum menikah', 'Menikah', 'Cerai hidup/cerai mati']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Pendidikan terakhir').setChoiceValues(['Tidak sekolah', 'SD/sederajat', 'SMP/sederajat', 'SMA/SMK/sederajat', 'Diploma (D1–D3)', 'Sarjana (S1/D4)', 'Magister (S2)', 'Doktor (S3)']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Pekerjaan utama').setChoiceValues(['PNS/ASN/TNI/Polri', 'Pegawai lembaga atau instansi nonpemerintah', 'Pegawai BUMN/BUMD', 'Pegawai perusahaan asing', 'Pegawai swasta', 'Wiraswasta/usaha sendiri', 'Pelajar/mahasiswa', 'Pensiunan', 'Tidak bekerja']).showOtherOption(true).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Status pekerjaan').setChoiceValues(['Bekerja penuh waktu', 'Bekerja paruh waktu', 'Tidak bekerja']).setRequired(true);
  var kec = KECAMATAN[k].concat(['Di luar Kota ' + kota]);
  f.addListItem().setTitle('Kecamatan tempat tinggal').setChoiceValues(kec).setRequired(true);
  f.addTextItem().setTitle(JUDUL_ALAMAT).setHelpText(BANTU_ALAMAT).setRequired(true);
  f.addListItem().setTitle('Kecamatan tujuan perjalanan yang paling sering').setChoiceValues(kec).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Apakah Anda penyandang disabilitas atau pengguna kursi roda?').setChoiceValues(['Ya', 'Tidak']).setRequired(true);

  // B. Ekonomi rumah tangga
  f.addPageBreakItem().setTitle('Bagian B. Ekonomi Rumah Tangga').setHelpText(BANTU_BAGIAN.B);
  f.addMultipleChoiceItem().setTitle('Pendapatan rumah tangga per bulan').setChoiceValues([
    'Rp1 Sampai Rp1.000.000', 'Rp1.000.001–Rp2.000.000', 'Rp2.000.001–Rp3.000.000', 'Rp3.000.001–Rp4.000.000', 'Rp4.000.001–Rp5.000.000',
    'Rp5.000.001–Rp6.000.000', 'Rp6.000.001–Rp7.000.000', 'Rp7.000.001–Rp8.000.000', 'Rp8.000.001–Rp9.000.000', 'Rp9.000.001–Rp10.000.000',
    'Lebih dari Rp10.000.000', 'Belum/tidak berpendapatan']).setRequired(true);
  f.addTextItem().setTitle('Pengeluaran transportasi Anda sendiri per bulan (Rp)').setHelpText('Tulis angka saja, tanpa titik maupun koma. Contoh: 300000').setValidation(angka_(0, 100000000)).setRequired(true);
  f.addTextItem().setTitle('Pengeluaran transportasi seluruh anggota keluarga dalam rumah tangga anda per bulan (Rp)').setHelpText('Tulis angka saja, tanpa titik maupun koma. Contoh: 300000').setValidation(angka_(0, 1000000000)).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Jumlah anggota keluarga serumah (termasuk Anda)').setChoiceValues(['1', '2', '3', '4', '5', '6 atau lebih']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Jumlah anggota keluarga serumah yang rutin bepergian (sekolah, kuliah, bekerja)').setChoiceValues(['1', '2', '3', '4', '5 atau lebih']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Jenis tempat tinggal').setChoiceValues([
    'Rumah milik sendiri (dibeli atau dibangun sendiri)', 'Perumahan bersubsidi pemerintah', 'Rumah susun milik (rusunami)',
    'Hunian pengganti dari program penataan kota (relokasi)', 'Sewa/kontrak/kos milik perorangan atau swasta', 'Sewa milik pemerintah (misalnya rusunawa)'])
    .showOtherOption(true).setRequired(true);

  // C. Perilaku perjalanan
  f.addPageBreakItem().setTitle('Bagian C. Kebiasaan Bepergian').setHelpText(BANTU_BAGIAN.C);
  f.addMultipleChoiceItem().setTitle('Apa alasan anda menggunakan angkutan umum untuk perjalanan sehari-hari?').setChoiceValues(['Saya tidak memiliki kendaraan pribadi', 'Saya tidak dapat menggunakan kendaraan pribadi (tidak dapat menyetir, rusak, dll)', 'Saya lebih memilih angkutan umum, meskipun memiliki kendaraan pribadi']).showOtherOption(true).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Jumlah mobil yang dimiliki rumah tangga').setChoiceValues(['Tidak punya', '1', '2', '3 atau lebih']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Jumlah sepeda motor yang dimiliki rumah tangga').setChoiceValues(['Tidak punya', '1', '2', '3', '4 atau lebih']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Moda utama yang Anda gunakan sehari-hari').setChoiceValues(['Angkutan umum bus/BRT', 'Angkutan umum rel (KRL, LRT, MRT)', 'Mobil', 'Sepeda motor', 'Jalan kaki/sepeda']).showOtherOption(true).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Tujuan perjalanan yang paling sering dengan bus/BRT').setChoiceValues(['Bekerja', 'Sekolah/kuliah', 'Belanja', 'Rekreasi', 'Berobat']).showOtherOption(true).setRequired(true);
  f.addCheckboxItem().setTitle('SIM yang Anda miliki').setChoiceValues(['SIM A', 'SIM B1', 'SIM C', 'Tidak memiliki SIM']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Total waktu tempuh perjalanan sekali jalan, dari asal sampai tujuan').setChoiceValues(['30 menit atau kurang', '31–60 menit', 'Lebih dari 60 menit']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Dalam satu hari, berapa banyak perjalanan menggunakan bus yang biasanya Anda lakukan?').setHelpText('Contoh: \n1 perjalanan = sekali jalan dari satu tempat ke tempat lain.\n2 perjalanan = berangkat ke kantor dan perjalanan pulang dari kantor ke rumah').setChoiceValues(['1–2 perjalanan', '3–4 perjalanan', '5–6 perjalanan', '7–8 perjalanan', '9–10 perjalanan']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Berapa hari dalam seminggu Anda menggunakan bus?').setChoiceValues(['1–2 kali', '3–4 kali', '5–6 kali', '7–8 kali', '9–10 kali', '11–12 kali', 'Lebih dari 12 kali']).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Sudah berapa lama Anda menggunakan layanan bus/BRT ini?').setChoiceValues(['Kurang dari 6 bulan', '6–12 bulan', '1–3 tahun', 'Lebih dari 3 tahun']).setRequired(true);
  var akses = ['Jalan kaki', 'Ojek daring', 'Ojek pangkalan', 'Kendaraan pribadi (diparkir)', 'Diantar/dijemput', 'Angkot', 'Sepeda', 'Skuter'];
  f.addMultipleChoiceItem().setTitle('Cara Anda menuju halte/terminal keberangkatan').setChoiceValues(akses).showOtherOption(true).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Cara Anda dari halte/terminal tujuan ke tempat tujuan akhir').setChoiceValues(akses).showOtherOption(true).setRequired(true);
  f.addTextItem().setTitle('Waktu dari tempat asal ke halte (menit)').setValidation(angka_(0, 300)).setRequired(true);
  f.addTextItem().setTitle('Waktu menunggu bus/BRT di halte (menit)').setValidation(angka_(0, 300)).setRequired(true);
  f.addTextItem().setTitle('Waktu di dalam bus/BRT (menit)').setValidation(angka_(0, 600)).setRequired(true);
  f.addMultipleChoiceItem().setTitle('Dalam satu kali perjalanan, berapa kali Anda berpindah kendaraan?').setChoiceValues(['Tidak berganti', '1 kali', '2 kali', '3 kali', 'Lebih dari 3 kali']).setRequired(true);

  // D. SERVPERF
  SERVPERF.forEach(function (dim, i) {
    var pb = f.addPageBreakItem().setTitle('Bagian D' + (i + 1) + '. Kualitas layanan: ' + dim[0]);
    pb.setHelpText(BANTU_BAGIAN.D[i]);
    dim[1].forEach(function (it) {
      f.addScaleItem().setTitle(it[1]).setBounds(1, 7).setLabels(SKALA7[0], SKALA7[1]).setRequired(true);
    });
  });

  // E. Perasaan selama perjalanan (STS −3…+3)
  STS.forEach(function (dim, i) {
    var pb = f.addPageBreakItem().setTitle('Bagian E' + (i + 1) + '. Perasaan selama perjalanan: ' + dim[0]);
    pb.setHelpText((i === 0 ? BANTU_BAGIAN.E1 : '') + BANTU_BAGIAN.E);
    dim[1].forEach(function (it) {
      f.addGridItem().setTitle(it[1]).setHelpText('−3 = ' + it[2] + '   ·   +3 = ' + it[3])
        .setRows([it[2] + '  ⟷  ' + it[3]]).setColumns(KOLOM_STS).setRequired(true);
    });
  });

  // F. Aksesibilitas yang dirasakan
  var pa = f.addPageBreakItem().setTitle('Bagian F. Kemudahan menjangkau kegiatan');
  pa.setHelpText(BANTU_BAGIAN.F);
  PA.forEach(function (it) { f.addScaleItem().setTitle(it[1]).setBounds(1, 7).setLabels(SKALA7[0], SKALA7[1]).setRequired(true); });

  // G. Kualitas hidup
  var ql = f.addPageBreakItem().setTitle('Bagian G. Kualitas hidup');
  ql.setHelpText(BANTU_BAGIAN.G);
  QOL.forEach(function (it) { f.addScaleItem().setTitle(it[1]).setBounds(1, 7).setLabels(SKALA7[0], SKALA7[1]).setRequired(true); });

  f.addPageBreakItem().setTitle('Penutup').setHelpText(BANTU_BAGIAN.Penutup);
  f.addTextItem().setTitle(JUDUL_HP).setHelpText(BANTU_HP).setValidation(validasiHp_());
  f.addParagraphTextItem().setTitle('Saran atau masukan untuk layanan bus/BRT di Kota ' + kota + ' (opsional)');
  return f;
}

/* ------------------------------------------------------------------ rapikan Drive */

function folderAnak_(induk, nama) { var it = induk.getFoldersByName(nama); return it.hasNext() ? it.next() : induk.createFolder(nama); }
/** Memindahkan seluruh isi folder src ke dst; subfolder bernama sama digabung. */
function gabung_(src, dst) {
  var fs = src.getFolders();
  while (fs.hasNext()) { var f = fs.next(), ada = dst.getFoldersByName(f.getName()); if (ada.hasNext()) { gabung_(f, ada.next()); f.setTrashed(true); } else f.moveTo(dst); }
  var fl = src.getFiles();
  while (fl.hasNext()) fl.next().moveTo(dst);
}

/**
 * Merapikan folder proyek "05 Survey" (aman dijalankan ulang):
 *   01 Panduan Surveyor · 02 Kuesioner Penumpang (4 formulir, spreadsheet jawaban, aset header)
 *   03 Data Observasi (spreadsheet) · 04 Foto Observasi/<kota>/<tanggal>/<ID observasi>
 * Folder foto lama dipindahkan isinya lalu dibuang ke tempat sampah bila kosong.
 */
function rapikanDrive() {
  var root = DriveApp.getFolderById(FOLDER_KUESIONER);
  var fPanduan = folderAnak_(root, '01 Panduan Surveyor'), fKue = folderAnak_(root, '02 Kuesioner Penumpang'),
      fData = folderAnak_(root, '03 Data Observasi'), fFoto = folderAnak_(root, '04 Foto Observasi');
  // folder lama (folder foto awal, sempat dirapikan menjadi 01/02/03)
  [P.getProperty('ROOT_ID'), P.getProperty('FOLDER_ID')].forEach(function (id) {
    if (!id || id === root.getId() || id === fFoto.getId()) return;
    var lama; try { lama = DriveApp.getFolderById(id); } catch (e) { return; }
    if (lama.isTrashed()) return;
    var peta = { '01 Panduan Surveyor': fPanduan, '02 Data Observasi': fData, '03 Foto Observasi': fFoto };
    var sub = lama.getFolders();
    while (sub.hasNext()) {
      var f = sub.next(), tujuan = peta[f.getName()];
      if (tujuan) { gabung_(f, tujuan); f.setTrashed(true); }
      else if (KOTA_NAMA_().indexOf(f.getName()) >= 0) { var ada = fFoto.getFoldersByName(f.getName()); if (ada.hasNext()) { gabung_(f, ada.next()); f.setTrashed(true); } else f.moveTo(fFoto); }
    }
    if (!lama.getFolders().hasNext() && !lama.getFiles().hasNext()) lama.setTrashed(true);
  });
  KOTA_NAMA_().forEach(function (n) { folderAnak_(fFoto, n); });
  P.setProperty('FOLDER_ID', fFoto.getId());
  P.setProperty('ROOT_ID', root.getId());
  // spreadsheet observasi
  DriveApp.getFileById(P.getProperty('SHEET_ID')).moveTo(fData);
  // kuesioner: formulir, spreadsheet jawaban, gambar header
  var forms = JSON.parse(P.getProperty('FORMS') || '{}');
  Object.keys(forms).forEach(function (k) { DriveApp.getFileById(forms[k].id).moveTo(fKue); });
  if (P.getProperty('QSHEET_ID')) DriveApp.getFileById(P.getProperty('QSHEET_ID')).moveTo(fKue);
  var aset = null, gb = root.getFiles();
  while (gb.hasNext()) { var g = gb.next(); if (/^header-[a-z]+\.png$/.test(g.getName())) { aset = aset || folderAnak_(fKue, 'Aset header formulir'); g.moveTo(aset); } }
  // data uji
  var ss = SpreadsheetApp.openById(P.getProperty('SHEET_ID'));
  ss.getSheets().forEach(function (sh) {
    var v = sh.getDataRange().getValues(); if (v.length < 2) return;
    var c = v[0].indexOf('kode_surveyor'); if (c < 0) return;
    for (var r = v.length - 1; r >= 1; r--) if (v[r][c] === 'UJI-00') sh.deleteRow(r + 1);
  });
  var kf = fFoto.getFolders();
  while (kf.hasNext()) {
    var tf = kf.next().getFolders();
    while (tf.hasNext()) {
      var t = tf.next(), of = t.getFolders();
      while (of.hasNext()) { var o = of.next(); if (/^UJI-/.test(o.getName())) o.setTrashed(true); }
      if (!t.getFolders().hasNext() && !t.getFiles().hasNext()) t.setTrashed(true);
    }
  }
  Logger.log(JSON.stringify({ panduan: fPanduan.getId(), kuesioner: fKue.getId(), data: fData.getId(), foto: fFoto.getId() }));
}
function KOTA_NAMA_() { return Object.keys(KOTA).map(function (k) { return KOTA[k].nama; }); }


/* Ekspor struktur keempat formulir kuesioner ke Drive (05 Survey/_struktur_formulir.json) untuk pemeriksaan. */
function eksporStrukturForm() {
  var forms = JSON.parse(P.getProperty('FORMS') || '{}'), out = {};
  Object.keys(forms).forEach(function (k) {
    var f = FormApp.openById(forms[k].id);
    var o = { id: forms[k].id, judul: f.getTitle(), desk: f.getDescription(), konfirmasi: f.getConfirmationMessage(), progres: f.hasProgressBar(), acak: f.getShuffleQuestions(), url: f.getPublishedUrl(), item: [] };
    f.getItems().forEach(function (it, i) {
      var t = it.getType(), x = { i: i, id: it.getId(), tipe: String(t), judul: it.getTitle(), bantuan: it.getHelpText() };
      try {
        if (t == FormApp.ItemType.MULTIPLE_CHOICE) { var q = it.asMultipleChoiceItem(); x.wajib = q.isRequired(); x.lain = q.hasOtherOption(); x.pilihan = q.getChoices().map(function (c) { var n = c.getPageNavigationType(), g = c.getGotoPage(); return [c.getValue(), n ? String(n) : null, g ? g.getTitle() : null]; }); }
        else if (t == FormApp.ItemType.CHECKBOX) { var q = it.asCheckboxItem(); x.wajib = q.isRequired(); x.lain = q.hasOtherOption(); x.pilihan = q.getChoices().map(function (c) { return c.getValue(); }); }
        else if (t == FormApp.ItemType.LIST) { var q = it.asListItem(); x.wajib = q.isRequired(); x.pilihan = q.getChoices().map(function (c) { return c.getValue(); }); }
        else if (t == FormApp.ItemType.SCALE) { var q = it.asScaleItem(); x.wajib = q.isRequired(); x.skala = [q.getLowerBound(), q.getUpperBound(), q.getLeftLabel(), q.getRightLabel()]; }
        else if (t == FormApp.ItemType.GRID) { var q = it.asGridItem(); x.wajib = q.isRequired(); x.baris = q.getRows(); x.kolom = q.getColumns(); }
        else if (t == FormApp.ItemType.CHECKBOX_GRID) { var q = it.asCheckboxGridItem(); x.wajib = q.isRequired(); x.baris = q.getRows(); x.kolom = q.getColumns(); }
        else if (t == FormApp.ItemType.TEXT) { x.wajib = it.asTextItem().isRequired(); }
        else if (t == FormApp.ItemType.PARAGRAPH_TEXT) { x.wajib = it.asParagraphTextItem().isRequired(); }
        else if (t == FormApp.ItemType.DATE) { x.wajib = it.asDateItem().isRequired(); }
        else if (t == FormApp.ItemType.TIME) { x.wajib = it.asTimeItem().isRequired(); }
        else if (t == FormApp.ItemType.PAGE_BREAK) { var g = it.asPageBreakItem(); x.lanjut = String(g.getPageNavigationType()); x.ke = g.getGoToPage() ? g.getGoToPage().getTitle() : null; }
        else if (t == FormApp.ItemType.IMAGE) { x.gambar = true; }
      } catch (e) { x.galat = String(e); }
      o.item.push(x);
    });
    out[k] = o;
  });
  var dir = DriveApp.getFolderById(P.getProperty('ROOT_ID')), nama = '_struktur_formulir.json';
  var it = dir.getFilesByName(nama); while (it.hasNext()) it.next().setTrashed(true);
  var file = dir.createFile(nama, JSON.stringify(out, null, 1), MimeType.PLAIN_TEXT);
  Logger.log(file.getId());
  return file.getId();
}


/* Menyamakan formulir Palembang, Surakarta, dan Makassar dengan versi Jakarta yang sudah disunting.
   Rencana perubahan (_rencana_samakan_formulir.json di folder 05 Survey) memuat suntingan per butir
   berdasarkan ID butir, sehingga kolom jawaban yang sudah ada tetap tersambung. Daftar layanan bus dan
   kecamatan tiap kota tidak diubah. */
var RENCANA_FORM_ID = '1ngRAqXI31L3hHu0CFXaMY4KJRtBcq83V';
function samakanPalembang() { return samakanForm_('palembang'); }
function samakanSurakarta() { return samakanForm_('surakarta'); }
function samakanMakassar() { return samakanForm_('makassar'); }
function samakanForm_(k) {
  var p = JSON.parse(DriveApp.getFileById(RENCANA_FORM_ID).getBlob().getDataAsString())[k];
  var f = FormApp.openById(p.id), baru = {};
  if (p.desk) f.setDescription(p.desk);
  /* aman dijalankan ulang: buang butir kosong sisa percobaan yang gagal, pakai ulang butir baru yang sudah ada */
  f.getItems().forEach(function (x) { if (!x.getTitle() && x.getType() != FormApp.ItemType.PAGE_BREAK && x.getType() != FormApp.ItemType.SECTION_HEADER) f.deleteItem(x); });
  p.ops.forEach(function (o) {
    var ada = o.op === 'baru' ? f.getItems().filter(function (x) { return x.getTitle() === o.set.judul; })[0] : null;
    if (ada) { o = { op: 'ubah', id: ada.getId(), ref: o.ref, tipe: o.tipe, set: o.set }; }
    var it = o.op === 'ubah' ? f.getItemById(+o.id) : itemBaru_(f, o.tipe);
    if (ada) baru[o.ref] = it;
    if (!it) throw new Error('Butir ' + o.id + ' tidak ditemukan di formulir ' + k);
    if (o.op === 'baru') baru[o.ref] = it;
    setelItem_(f, it, o.tipe, o.set, o.op === 'baru');
  });
  p.hapus.forEach(function (id) { var it = f.getItemById(+id); if (it) f.deleteItem(it); });
  p.urutan.forEach(function (ref, i) { var it = baru[ref] || f.getItemById(+ref); var j = it.getIndex(); if (j !== i) f.moveItem(j, i); });
  var n = f.getItems().length;
  Logger.log(k + ': ' + p.ops.length + ' perubahan, ' + n + ' butir');
  return n;
}
function itemBaru_(f, t) {
  switch (t) {
    case 'SCALE': return f.addScaleItem(); case 'MULTIPLE_CHOICE': return f.addMultipleChoiceItem();
    case 'CHECKBOX': return f.addCheckboxItem(); case 'LIST': return f.addListItem();
    case 'TEXT': return f.addTextItem(); case 'PARAGRAPH_TEXT': return f.addParagraphTextItem();
    case 'GRID': return f.addGridItem(); case 'PAGE_BREAK': return f.addPageBreakItem();
  }
  throw new Error('Tipe butir belum didukung: ' + t);
}
function setelItem_(f, it, t, s, sudahBertipe) {
  var q = sudahBertipe ? it : t === 'SCALE' ? it.asScaleItem() : t === 'MULTIPLE_CHOICE' ? it.asMultipleChoiceItem() : t === 'CHECKBOX' ? it.asCheckboxItem() : t === 'LIST' ? it.asListItem()
    : t === 'TEXT' ? it.asTextItem() : t === 'PARAGRAPH_TEXT' ? it.asParagraphTextItem() : t === 'GRID' ? it.asGridItem() : t === 'PAGE_BREAK' ? it.asPageBreakItem() : it;
  if ('judul' in s) q.setTitle(s.judul);
  if ('bantuan' in s) q.setHelpText(s.bantuan || '');
  if ('wajib' in s && t !== 'PAGE_BREAK') q.setRequired(!!s.wajib);
  if ('skala' in s) { q.setBounds(s.skala[0], s.skala[1]); q.setLabels(s.skala[2] || '', s.skala[3] || ''); }
  if ('baris' in s) q.setRows(s.baris);
  if ('kolom' in s) q.setColumns(s.kolom);
  if ('pilihan' in s) {
    if (t === 'MULTIPLE_CHOICE') q.setChoices(s.pilihan.map(function (c) { return pilihan_(f, q, c); }));
    else q.setChoiceValues(s.pilihan.map(function (c) { return Array.isArray(c) ? c[0] : c; }));
  }
  if ('lain' in s && (t === 'MULTIPLE_CHOICE' || t === 'CHECKBOX')) q.showOtherOption(!!s.lain);
  if ('lanjut' in s && t === 'PAGE_BREAK' && s.lanjut && FormApp.PageNavigationType[s.lanjut]) q.setGoToPage(FormApp.PageNavigationType[s.lanjut]);
}
function pilihan_(f, q, c) {
  var v = c[0], n = c[1], g = c[2];
  if (n === 'GO_TO_PAGE' && g) { var pb = f.getItems(FormApp.ItemType.PAGE_BREAK).filter(function (x) { return x.getTitle() === g; })[0]; if (pb) return q.createChoice(v, pb.asPageBreakItem()); }
  if (n && FormApp.PageNavigationType[n]) return q.createChoice(v, FormApp.PageNavigationType[n]);
  return q.createChoice(v);
}

/* Memasang pengantar terbaru pada keempat formulir kuesioner. */
function setelPengantarForm() {
  var forms = JSON.parse(P.getProperty('FORMS') || '{}');
  Object.keys(forms).forEach(function (k) {
    FormApp.openById(forms[k].id).setDescription(pengantarForm_(KOTA[k].nama));
    Logger.log(k + ': pengantar diperbarui');
  });
}


/* Menyamakan judul dan keterangan halaman di keempat formulir dengan suntingan Jakarta (14 Des 2026).
   Butir dicari berdasarkan judul (lama atau baru) dan jenisnya, jadi kolom jawaban tetap tersambung.
   Aman dijalankan ulang. */
function samakanBagianForm() {
  var SP = SERVPERF.map(function (d) { return d[0]; });
  var daftar = [   // [judul lama, judul baru, keterangan]
    ['Bagian A. Profil responden', 'Bagian A. Profil responden', BANTU_BAGIAN.A],
    ['Bagian B. Ekonomi rumah tangga', 'Bagian B. Ekonomi Rumah Tangga', BANTU_BAGIAN.B],
    ['Bagian C. Kebiasaan bepergian', 'Bagian C. Kebiasaan Bepergian', BANTU_BAGIAN.C],
    ['Bagian E1. Perasaan selama perjalanan: ' + STS[0][0], null, BANTU_BAGIAN.E1 + BANTU_BAGIAN.E],
    ['Bagian F. Kemudahan menjangkau kegiatan', null, BANTU_BAGIAN.F],
    ['Bagian G. Kualitas hidup', null, BANTU_BAGIAN.G],
    ['Penutup', null, BANTU_BAGIAN.Penutup]
  ];
  SP.forEach(function (nama, i) {
    var baru = 'Bagian D' + (i + 1) + '. Kualitas layanan: ' + nama;
    daftar.push([baru.replace('Operator Bus', 'operator bus'), baru, BANTU_BAGIAN.D[i]]);
  });
  var forms = JSON.parse(P.getProperty('FORMS') || '{}');
  Object.keys(forms).forEach(function (k) {
    var f = FormApp.openById(forms[k].id), hal = f.getItems(FormApp.ItemType.PAGE_BREAK), n = 0;
    daftar.forEach(function (d) {
      var it = hal.filter(function (x) { var t = x.getTitle(); return t === d[0] || t === d[1]; })[0];
      if (!it) throw new Error(k + ': halaman "' + d[0] + '" tidak ditemukan');
      var pb = it.asPageBreakItem();
      if (d[1]) pb.setTitle(d[1]);
      pb.setHelpText(d[2]); n++;
    });
    var hp = f.getItems(FormApp.ItemType.TEXT).filter(function (x) { return /^Nomor HP\/WhatsApp untuk/.test(x.getTitle()); })[0];
    if (!hp) throw new Error(k + ': butir nomor HP tidak ditemukan');
    hp.setTitle(JUDUL_HP).setHelpText(BANTU_HP); n++;
    Logger.log(k + ': ' + n + ' butir disamakan');
  });
}
