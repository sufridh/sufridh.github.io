# Survey Riset Transportasi dan Wellbeing

Portal kerja tim survei: observasi lapangan (halte, terminal, armada), usulan data peta (trayek, halte, terminal baru), dan tautan kuesioner penumpang (Google Form) di Jakarta, Palembang, Surakarta, dan Makassar.

## Halaman
| Halaman | Kegunaan |
|---|---|
| `index.html` | Beranda: pilih kota, tautan dan kode QR kuesioner, panduan surveyor |
| `jakarta.html`, `palembang.html`, `surakarta.html`, `makassar.html` | Formulir observasi dan usulan peta per kota (bisa dipakai luring, terkirim otomatis saat ada sinyal), peta progres tim dengan trayek |
| `admin.html` | Dasbor pemantauan langsung, peta titik dan lintasan, kinerja surveyor, unduh Excel/CSV/GeoJSON (perlu kunci admin) |

## Alur data
- Situs mengirim data ke aplikasi web Google Apps Script (`assets/config.js` → `api`).
- Semua berkas proyek ada di folder Drive **05 Survey**:
  - `01 Panduan Surveyor`: slide pembekalan surveyor (Google Slides).
  - `02 Kuesioner Penumpang`: 4 Google Form, spreadsheet **"… — Jawaban Kuesioner"**, dan gambar header formulir. Kode butir ada di `docs/kodebuku_kuesioner.csv`.
  - `03 Data Observasi`: Google Sheets **"… — Data Observasi"** (satu tab per kota × jenis: Halte, Terminal, Armada, Usulan peta).
  - `04 Foto Observasi` / kota / tanggal / ID observasi. Setiap foto diberi cap kota, waktu, koordinat GPS, dan kode surveyor.
- Fungsi `rapikanDrive` di Apps Script menyusun ulang struktur ini bila ada berkas yang berpindah.

## Peta progres tim dan usulan peta
- Data Makassar diperbarui dengan halte Trans Sulsel K1, K2, K4, K5 (Des 2026); titik ber-`q: "C"` adalah lokasi perkiraan dari urutan halte.
- Peta di halaman kota menampilkan trayek aktif (`data/<kota>-jalur.json`, garis abu-abu), halte yang belum diamati, titik observasi tim, serta usulan baru (garis putus-putus dan belah ketupat merah muda).
- **Tambah ke peta**: surveyor mengusulkan trayek baru dengan merekam lintasan GPS selama perjalanan (beserta titik henti), atau mengusulkan halte/terminal baru (GPS + foto). Observasi armada juga dapat merekam lintasan.
- Lintasan disimpan sebagai *encoded polyline* (presisi 5) di kolom `lintasan_polyline`; titik henti di `lintasan_henti` (JSON). Tombol **Unduh usulan peta (GeoJSON)** di halaman admin mengubahnya menjadi garis dan titik untuk QGIS.
- Perekaman hanya berjalan selama layar menyala dan halaman terbuka. Titik dengan akurasi lebih buruk dari 50 m dilewati.

## Akses
- **Kode akses surveyor** dibagikan ke semua surveyor (terlihat di halaman admin).
- **Kunci admin** hanya untuk koordinator. Kunci tidak disimpan di repositori ini; lihat di Apps Script (fungsi `info`, menu Log eksekusi) atau di Setelan project → Properti skrip `ADMIN_KEY`.
- Mengganti kode/kunci: ubah Properti skrip `KODE_SURVEYOR` atau `ADMIN_KEY` di project Apps Script. Tidak perlu menerapkan ulang.

## Mengubah instrumen
- Butir observasi ada di `assets/instrumen.js`. Kolom baru di Sheets bertambah otomatis.
- Butir halte dan armada mengikuti *Lembar Observasi Bus & Halte* (kode HLT-S/T dan BUS-S/T; jawaban Ya, Tidak, atau TT). Daftar lengkap kolom ada di `docs/kodebuku_observasi.csv`.
- Setelah mengubah CSS/JS, naikkan versi `?v=` pada tautan aset di keenam halaman HTML agar browser surveyor memuat berkas terbaru.
- Setelah memperbarui `data/*.json`, naikkan `VDATA` di `assets/observasi.js` dan `?v=` pada tautan `preload` data di halaman kota.
- `sw.js` menyimpan halaman, aset, dan data di ponsel surveyor agar portal cepat dibuka ulang dan tetap terbuka saat sinyal lemah. Halaman HTML selalu diambil dari jaringan lebih dulu; bila mengubah `sw.js`, naikkan `VER` di dalamnya.

## Kuesioner (Google Form)
- Keempat formulir kini sama butirnya (118 butir); yang berbeda hanya nama kota, daftar layanan bus, dan daftar kecamatan. Kode setiap butir skala ada di `docs/kodebuku_kuesioner.csv`.
- Bila satu formulir disunting langsung di Google Forms, jalankan `eksporStrukturForm` di Apps Script untuk membandingkan keempatnya, lalu samakan formulir lain dengan `samakanPalembang`, `samakanSurakarta`, atau `samakanMakassar` berdasarkan rencana `_rencana_samakan_formulir.json` di folder 05 Survey. Penyuntingan dilakukan per butir (ID butir tetap) sehingga kolom jawaban yang sudah ada tidak terputus.
- `buatForm_` di `apps-script/Code.gs` sudah mengikuti susunan terbaru, untuk membuat formulir kota baru.
- Bila `apps-script/Code.gs` diubah, terapkan ulang lewat **Terapkan → Kelola deployment → Edit → Versi baru** agar URL tetap sama.
