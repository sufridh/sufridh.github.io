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
- Isian masuk ke Google Sheets **"Survey Riset Transportasi dan Wellbeing — Data Observasi"** (satu tab per kota × jenis objek).
- Foto masuk ke Google Drive **"Survey Riset Transportasi dan Wellbeing — Foto Observasi"** / kota / tanggal / ID observasi. Setiap foto diberi cap kota, waktu, koordinat GPS, dan kode surveyor.
- Kuesioner: 4 Google Form di folder Drive "05 Survey", jawabannya di spreadsheet **"… — Jawaban Kuesioner"**. Kode butir ada di `docs/kodebuku_kuesioner.csv`.

## Peta progres tim dan usulan peta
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
- Setelah mengubah CSS/JS, naikkan versi `?v=` pada tautan aset di keenam halaman HTML agar browser surveyor memuat berkas terbaru.
- Bila `apps-script/Code.gs` diubah, terapkan ulang lewat **Terapkan → Kelola deployment → Edit → Versi baru** agar URL tetap sama.
