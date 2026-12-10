# Survey Riset Transportasi dan Wellbeing

Portal kerja tim survei: observasi lapangan (halte, terminal, armada) di Jakarta, Palembang, Surakarta, dan Makassar, serta tautan kuesioner penumpang (Google Form).

## Halaman
| Halaman | Kegunaan |
|---|---|
| `index.html` | Beranda: pilih kota, tautan dan kode QR kuesioner, panduan surveyor |
| `jakarta.html`, `palembang.html`, `surakarta.html`, `makassar.html` | Formulir observasi per kota (bisa dipakai luring, terkirim otomatis saat ada sinyal) |
| `admin.html` | Dasbor pemantauan langsung, peta titik, kinerja surveyor, unduh Excel/CSV (perlu kunci admin) |

## Alur data
- Situs mengirim data ke aplikasi web Google Apps Script (`assets/config.js` → `api`).
- Isian masuk ke Google Sheets **"Survey Riset Transportasi dan Wellbeing — Data Observasi"** (satu tab per kota × jenis objek).
- Foto masuk ke Google Drive **"Survey Riset Transportasi dan Wellbeing — Foto Observasi"** / kota / tanggal / ID observasi. Setiap foto diberi cap kota, waktu, koordinat GPS, dan kode surveyor.
- Kuesioner: 4 Google Form di folder Drive "05 Survey", jawabannya di spreadsheet **"… — Jawaban Kuesioner"**. Kode butir ada di `docs/kodebuku_kuesioner.csv`.

## Akses
- **Kode akses surveyor** dibagikan ke semua surveyor (terlihat di halaman admin).
- **Kunci admin** hanya untuk koordinator. Kunci tidak disimpan di repositori ini; lihat di Apps Script (fungsi `info`, menu Log eksekusi) atau di Setelan project → Properti skrip `ADMIN_KEY`.
- Mengganti kode/kunci: ubah Properti skrip `KODE_SURVEYOR` atau `ADMIN_KEY` di project Apps Script. Tidak perlu menerapkan ulang.

## Mengubah instrumen
- Butir observasi ada di `assets/instrumen.js`. Kolom baru di Sheets bertambah otomatis.
- Bila `apps-script/Code.gs` diubah, terapkan ulang lewat **Terapkan → Kelola deployment → Edit → Versi baru** agar URL tetap sama.
