/* Instrumen observasi lapangan: halte, terminal, armada, dan usulan data peta.
   Setiap butir: id, t (judul), h (petunjuk), j (jenis isian), o (pilihan), foto (0 tidak, 1 opsional, 2 wajib), ref (kode indikator). */
window.INSTRUMEN = (function () {
  const ADA3 = ['Ada, kondisi baik', 'Ada, kurang baik/rusak', 'Tidak ada'];
  const INFO = ['Ada, jelas dan terbaru', 'Ada, kurang jelas/usang', 'Tidak ada'];
  const PI = ['Tidak teramati', 'Sedikit', 'Sering/mengganggu'];
  const KEDATANGAN = { id: 'kedatangan', t: 'Catatan kedatangan armada', j: 'kedatangan', ref: 'R1 · R2 · R3 · R4',
    h: 'Catat setiap armada yang berhenti selama pengamatan (disarankan minimal 30 menit). Waktu tunggu antarkedatangan (headway) dan lama berhenti (dwell time) dihitung dari catatan ini.' };
  const PENUMPANG = {
    judul: 'Perilaku penumpang', ket: 'Amati penumpang lain, bukan petugas.',
    butir: [
      { id: 'pi_bising', t: 'Penumpang membuat kebisingan yang mengganggu', j: 'pilih', o: PI, ref: 'PI1' },
      { id: 'pi_bersih', t: 'Penumpang membuang sampah atau makan sembarangan', j: 'pilih', o: PI, ref: 'PI2', foto: 1 },
      { id: 'pi_sopan', t: 'Penumpang bersikap tidak sopan, termasuk tidak memberi kursi prioritas', j: 'pilih', o: PI, ref: 'PI3' },
      { id: 'pi_tertib', t: 'Naik dan turun penumpang', j: 'pilih', o: ['Tertib, mengantre', 'Agak berdesakan', 'Berdesakan dan menghambat keberangkatan'], ref: 'PI4', foto: 1 },
      { id: 'pi_ganggu', t: 'Perundungan, pelecehan, atau perilaku tidak pantas', j: 'pilih', o: ['Tidak teramati', 'Teramati'], ref: 'PI5', catatanWajib: 'Teramati', h: 'Bila teramati, jelaskan singkat di catatan tanpa menyebut identitas orang.' }
    ]
  };
  const LOKASI_AKSES = {
    judul: 'Aksesibilitas', ket: 'Kemudahan bagi lansia, penyandang disabilitas, ibu hamil, dan penumpang yang membawa anak.',
    butir: [
      { id: 'ramp', t: 'Ramp atau jalur landai', j: 'pilih', o: ['Ada, landai dan layak', 'Ada, terlalu curam/rusak', 'Tidak ada'], ref: 'EM3', foto: 1 },
      { id: 'guiding_block', t: 'Ubin pemandu (guiding block)', j: 'pilih', o: ['Ada, utuh dan menerus', 'Ada, terputus/rusak', 'Tidak ada'], ref: 'EM3', foto: 1 },
      { id: 'trotoar', t: 'Akses dari trotoar', j: 'pilih', o: ['Terhubung trotoar yang layak', 'Ada trotoar, tetapi terhalang/rusak', 'Tidak ada trotoar'], ref: 'EM3', foto: 1 },
      { id: 'penyeberangan', t: 'Fasilitas penyeberangan terdekat', j: 'pilih', o: ['Ada, dalam 100 m', 'Ada, lebih dari 100 m', 'Tidak ada'], h: 'Zebra cross, pelikan, JPO, atau terowongan.' },
      { id: 'kursi_prioritas', t: 'Tempat duduk atau area prioritas bertanda', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'E1' },
      { id: 'beda_lantai', t: 'Beda tinggi lantai halte dengan lantai armada', j: 'pilih', o: ['Sejajar', 'Selisih kecil (sekitar 10 cm atau kurang)', 'Selisih besar atau harus naik tangga'], ref: 'R3', foto: 1 }
    ]
  };

  return {
    halte: {
      nama: 'Halte', ikon: 'halte',
      ket: 'Pengamatan fasilitas dan aktivitas di satu halte atau titik henti.',
      identitas: { lokasi: 'Nama halte', lokasiDaftar: 'halte', jenisLokasi: ['Halte BRT (platform tinggi/tertutup)', 'Halte bus (shelter terbuka)', 'Titik henti dengan rambu saja', 'Lainnya'] },
      bagian: [
        { judul: 'Fasilitas fisik', ket: 'Bandingkan dengan kebutuhan penumpang pada saat pengamatan.', butir: [
          { id: 'atap', t: 'Atap atau peneduh', j: 'pilih', o: ['Menaungi seluruh area tunggu', 'Menaungi sebagian', 'Tidak ada'], ref: 'TG5 · T4', foto: 1 },
          { id: 'tempat_duduk', t: 'Tempat duduk', j: 'pilih', o: ['Ada, cukup', 'Ada, kurang', 'Tidak ada'], ref: 'TG5 · T4', foto: 1 },
          { id: 'jumlah_kursi', t: 'Jumlah tempat duduk', j: 'angka', unit: 'kursi', ref: 'T4' },
          { id: 'penerangan', t: 'Penerangan', j: 'pilih', o: ['Ada, berfungsi baik', 'Ada, sebagian mati/redup', 'Tidak ada'], ref: 'TG5' },
          { id: 'kebersihan', t: 'Kebersihan halte', j: 'pilih', o: ['Bersih', 'Cukup bersih', 'Kotor (sampah, coretan, genangan)'], ref: 'T4', foto: 1 },
          { id: 'tempat_sampah', t: 'Tempat sampah', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'T4' },
          { id: 'kondisi_fisik', t: 'Kondisi bangunan halte', j: 'pilih', o: ['Baik', 'Rusak ringan', 'Rusak berat'], ref: 'T4', foto: 1 },
          { id: 'orang_menunggu', t: 'Jumlah orang menunggu saat pengamatan dimulai', j: 'angka', unit: 'orang', ref: 'T4 · PI6' },
          { id: 'daya_tampung', t: 'Daya tampung area tunggu dibanding jumlah penunggu', j: 'pilih', o: ['Lega', 'Pas', 'Melebihi daya tampung'], ref: 'T4', foto: 1 }
        ] },
        { judul: 'Informasi', ket: 'Informasi yang bisa dibaca penumpang di halte.', butir: [
          { id: 'papan_nama', t: 'Papan nama halte', j: 'pilih', o: ['Terlihat jelas', 'Ada, sulit terbaca', 'Tidak ada'], ref: 'RS4' },
          { id: 'peta_rute', t: 'Peta rute', j: 'pilih', o: INFO, ref: 'RS4', foto: 1 },
          { id: 'jadwal', t: 'Jadwal atau perkiraan kedatangan', j: 'pilih', o: INFO, ref: 'RS4 · R1', foto: 1 },
          { id: 'info_digital', t: 'Papan informasi digital', j: 'pilih', o: ['Ada, berfungsi', 'Ada, tidak berfungsi', 'Tidak ada'], ref: 'RS2' }
        ] },
        LOKASI_AKSES,
        { judul: 'Keamanan', butir: [
          { id: 'cctv', t: 'Kamera CCTV', j: 'pilih', o: ['Terlihat', 'Tidak terlihat'], ref: 'AS4 · A2', foto: 1 },
          { id: 'petugas_jaga', t: 'Petugas di halte', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'AS4 · RS1' },
          { id: 'pembatas_jalan', t: 'Pembatas antara area tunggu dan lalu lintas', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'A3' },
          { id: 'kesan_aman', t: 'Kesan keamanan lingkungan halte menurut surveyor', j: 'skala', min: 1, max: 5, label: ['Sangat tidak aman', 'Sangat aman'], ref: 'A2' }
        ] },
        { judul: 'Integrasi dengan moda lain', butir: [
          { id: 'integrasi', t: 'Fasilitas yang tersedia di sekitar halte (radius 50 m)', j: 'cek', o: ['Parkir sepeda', 'Parkir sepeda motor', 'Pangkalan ojek', 'Titik jemput ojek daring', 'Pemberhentian angkot', 'Tidak ada'], foto: 1 }
        ] },
        { judul: 'Aktivitas armada', butir: [KEDATANGAN] },
        PENUMPANG
      ]
    },

    terminal: {
      nama: 'Terminal', ikon: 'terminal',
      ket: 'Pengamatan fasilitas, layanan, dan aktivitas di terminal atau sub-terminal.',
      identitas: { lokasi: 'Nama terminal', lokasiDaftar: 'terminal', jenisLokasi: ['Terminal tipe A', 'Terminal tipe B', 'Terminal tipe C', 'Terminal/depo BRT', 'Sub-terminal', 'Lainnya'] },
      bagian: [
        { judul: 'Ruang tunggu dan fasilitas umum', butir: [
          { id: 'ruang_tunggu', t: 'Ruang tunggu beratap', j: 'pilih', o: ['Ada, nyaman', 'Ada, kurang nyaman', 'Tidak ada'], ref: 'TG5 · T4', foto: 2 },
          { id: 'tempat_duduk', t: 'Tempat duduk di ruang tunggu', j: 'pilih', o: ['Cukup', 'Kurang', 'Tidak ada'], ref: 'T4' },
          { id: 'ventilasi', t: 'Suhu dan sirkulasi udara ruang tunggu', j: 'pilih', o: ['Sejuk (AC/kipas)', 'Cukup', 'Panas/pengap'], ref: 'TG3' },
          { id: 'toilet', t: 'Toilet', j: 'pilih', o: ['Ada, bersih', 'Ada, kotor/rusak', 'Tidak ada'], foto: 1 },
          { id: 'mushola', t: 'Musala', j: 'pilih', o: ADA3 },
          { id: 'loket', t: 'Loket tiket atau gerbang tap kartu', j: 'pilih', o: ['Ada, berfungsi', 'Ada, sebagian tidak berfungsi', 'Tidak ada'], ref: 'R4', foto: 1 },
          { id: 'kios', t: 'Kios makanan dan minuman', j: 'pilih', o: ['Ada, tertata', 'Ada, mengganggu alur penumpang', 'Tidak ada'] },
          { id: 'penerangan', t: 'Penerangan', j: 'pilih', o: ['Ada, berfungsi baik', 'Ada, sebagian mati/redup', 'Tidak ada'], ref: 'TG5' },
          { id: 'kebersihan', t: 'Kebersihan terminal', j: 'pilih', o: ['Bersih', 'Cukup bersih', 'Kotor'], ref: 'T4', foto: 1 },
          { id: 'tempat_sampah', t: 'Tempat sampah', j: 'pilih', o: ['Ada, cukup', 'Ada, kurang', 'Tidak ada'] },
          { id: 'orang_menunggu', t: 'Perkiraan jumlah penumpang menunggu saat pengamatan dimulai', j: 'angka', unit: 'orang', ref: 'PI6' }
        ] },
        { judul: 'Informasi dan layanan petugas', butir: [
          { id: 'peta_rute', t: 'Peta rute dan papan petunjuk arah', j: 'pilih', o: INFO, ref: 'RS4', foto: 1 },
          { id: 'jadwal', t: 'Jadwal atau papan kedatangan', j: 'pilih', o: ['Ada, digital dan berfungsi', 'Ada, cetak', 'Tidak ada'], ref: 'RS4 · R1', foto: 1 },
          { id: 'pengumuman', t: 'Pengumuman suara', j: 'pilih', o: ['Ada, terdengar jelas', 'Ada, kurang jelas', 'Tidak ada'], ref: 'RS2' },
          { id: 'pusat_info', t: 'Petugas atau pos informasi', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'RS1 · RS3' },
          { id: 'petugas_bantu', t: 'Petugas membantu penumpang yang membutuhkan', j: 'pilih', o: ['Terlihat membantu', 'Tidak membantu', 'Tidak ada kejadian yang teramati'], ref: 'RS1 · E1' },
          { id: 'sikap_petugas', t: 'Sikap petugas terhadap penumpang', j: 'pilih', o: ['Sopan dan ramah', 'Biasa saja', 'Kasar', 'Tidak ada interaksi yang teramati'], ref: 'AS3 · E2' },
          { id: 'penampilan_petugas', t: 'Penampilan petugas', j: 'pilih', o: ['Berseragam dan rapi', 'Berseragam, kurang rapi', 'Tidak berseragam'], ref: 'TG6 · T5' }
        ] },
        { judul: 'Aksesibilitas', ket: 'Kemudahan bagi lansia, penyandang disabilitas, ibu hamil, dan penumpang yang membawa anak.', butir: [
          { id: 'ramp', t: 'Ramp, jalur landai, atau lift', j: 'pilih', o: ['Ada, layak', 'Ada, kurang layak', 'Tidak ada'], ref: 'EM3', foto: 1 },
          { id: 'guiding_block', t: 'Ubin pemandu (guiding block)', j: 'pilih', o: ['Ada, utuh dan menerus', 'Ada, terputus/rusak', 'Tidak ada'], ref: 'EM3', foto: 1 },
          { id: 'toilet_difabel', t: 'Toilet untuk penyandang disabilitas', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'EM3' },
          { id: 'ruang_khusus', t: 'Ruang atau kursi prioritas, ruang laktasi', j: 'cek', o: ['Kursi prioritas', 'Ruang laktasi', 'Tidak ada'], ref: 'E1' },
          { id: 'jalur_pejalan', t: 'Jalur pejalan kaki terpisah dari jalur kendaraan', j: 'pilih', o: ['Ada, aman', 'Ada sebagian', 'Tidak ada'], ref: 'A3', foto: 1 },
          { id: 'beda_lantai', t: 'Beda tinggi lantai peron dengan lantai armada', j: 'pilih', o: ['Sejajar', 'Selisih kecil (sekitar 10 cm atau kurang)', 'Selisih besar atau harus naik tangga'], ref: 'R3' }
        ] },
        { judul: 'Keamanan dan keselamatan', butir: [
          { id: 'cctv', t: 'Kamera CCTV', j: 'pilih', o: ['Terlihat', 'Tidak terlihat'], ref: 'AS4 · A2' },
          { id: 'petugas_keamanan', t: 'Petugas keamanan', j: 'pilih', o: ['Ada, berjaga', 'Ada pos, tidak ada petugas', 'Tidak ada'], ref: 'AS4 · A2' },
          { id: 'p3k', t: 'Pos kesehatan atau kotak P3K', j: 'pilih', o: ['Ada', 'Tidak terlihat'] },
          { id: 'apar', t: 'Alat pemadam api ringan (APAR)', j: 'pilih', o: ['Ada', 'Tidak terlihat'] },
          { id: 'kesan_aman', t: 'Kesan keamanan lingkungan terminal menurut surveyor', j: 'skala', min: 1, max: 5, label: ['Sangat tidak aman', 'Sangat aman'], ref: 'A2' }
        ] },
        { judul: 'Integrasi dengan moda lain', butir: [
          { id: 'integrasi', t: 'Moda lain yang terhubung langsung', j: 'cek', o: ['Angkot/feeder', 'Bus antarkota', 'Kereta/LRT/MRT', 'Ojek pangkalan', 'Titik jemput ojek daring', 'Parkir kendaraan pribadi', 'Parkir sepeda'], foto: 1 }
        ] },
        { judul: 'Aktivitas armada', butir: [KEDATANGAN] },
        PENUMPANG
      ]
    },

    armada: {
      nama: 'Armada', ikon: 'armada',
      ket: 'Pengamatan di dalam armada selama satu perjalanan, dari naik sampai turun.',
      identitas: { lokasi: 'Halte naik', lokasiDaftar: 'halte', armada: true },
      bagian: [
        { judul: 'Lintasan', ket: 'Opsional untuk trayek yang sudah ada di peta, sangat dianjurkan untuk trayek yang belum ada. Perekaman berjalan selama Anda mengisi bagian lain, asalkan halaman ini tetap terbuka.', butir: [
          { id: 'lintasan', t: 'Rekam lintasan perjalanan', j: 'lintasan', ref: 'Peta trayek',
            h: 'Tekan Mulai rekam saat armada berangkat dari halte naik dan Selesai saat Anda turun. Tandai setiap titik armada berhenti menaikkan atau menurunkan penumpang.' }
        ] },
        { judul: 'Kondisi armada', butir: [
          { id: 'eksterior', t: 'Tampilan luar armada', j: 'pilih', o: ['Baik dan terawat', 'Kusam', 'Rusak/penyok'], ref: 'T1 · TG4', foto: 2 },
          { id: 'asap', t: 'Asap knalpot', j: 'pilih', o: ['Tidak terlihat', 'Tipis', 'Pekat'], ref: 'TG4' },
          { id: 'mogok', t: 'Gangguan atau mogok selama perjalanan', j: 'pilih', o: ['Tidak ada', 'Ada'], ref: 'T1', catatanWajib: 'Ada' },
          { id: 'kebisingan_mesin', t: 'Kebisingan dan getaran mesin', j: 'pilih', o: ['Rendah', 'Sedang', 'Tinggi'], ref: 'T2' }
        ] },
        { judul: 'Kenyamanan di dalam armada', butir: [
          { id: 'interior', t: 'Kebersihan bagian dalam (kursi, lantai, jendela)', j: 'pilih', o: ['Bersih', 'Cukup bersih', 'Kotor'], ref: 'TG1 · T2', foto: 2 },
          { id: 'kursi', t: 'Kondisi kursi', j: 'pilih', o: ['Baik', 'Sebagian rusak', 'Banyak yang rusak'], ref: 'TG2 · T2', foto: 1 },
          { id: 'ac', t: 'Pendingin udara', j: 'pilih', o: ['Berfungsi, sejuk', 'Berfungsi, kurang sejuk', 'Tidak berfungsi', 'Tidak ada AC'], ref: 'TG3 · T2' },
          { id: 'suhu', t: 'Suhu kabin (bila ada termometer)', j: 'angka', unit: '°C', ref: 'TG3' },
          { id: 'pegangan', t: 'Pegangan tangan untuk penumpang berdiri', j: 'pilih', o: ['Cukup', 'Kurang', 'Tidak ada'], ref: 'T3' }
        ] },
        { judul: 'Kepadatan', ket: 'Hitung saat armada paling padat selama perjalanan.', butir: [
          { id: 'jumlah_kursi', t: 'Jumlah kursi penumpang', j: 'angka', unit: 'kursi', ref: 'T3' },
          { id: 'penumpang_duduk', t: 'Penumpang duduk', j: 'angka', unit: 'orang', ref: 'T3 · PI6' },
          { id: 'penumpang_berdiri', t: 'Penumpang berdiri', j: 'angka', unit: 'orang', ref: 'T3 · PI6' },
          { id: 'kepadatan', t: 'Kepadatan paling tinggi', j: 'pilih', o: ['Lengang', 'Semua kursi terisi', 'Ada yang berdiri, masih longgar', 'Berdesakan'], ref: 'T3 · RS3 · PI6', foto: 1 }
        ] },
        { judul: 'Keandalan perjalanan', butir: [
          { id: 'jam_tiba_halte', t: 'Jam surveyor tiba di halte naik', j: 'waktu', ref: 'R2' },
          { id: 'jam_armada_datang', t: 'Jam armada datang', j: 'waktu', ref: 'R1 · R2' },
          { id: 'jam_jadwal', t: 'Jam kedatangan menurut jadwal (bila ada)', j: 'waktu', ref: 'R1' },
          { id: 'jam_turun', t: 'Jam turun di halte tujuan', j: 'waktu', ref: 'RL3' },
          { id: 'berhenti_halte', t: 'Berhenti di halte yang semestinya', j: 'pilih', o: ['Ya, di semua halte', 'Melewati beberapa halte', 'Berhenti di luar halte'], ref: 'R4 · A3', catatanWajib: 'Melewati beberapa halte' },
          { id: 'lama_berhenti', t: 'Perkiraan rata-rata lama berhenti di halte', j: 'angka', unit: 'detik', ref: 'R3' },
          { id: 'naik_turun', t: 'Kemudahan naik dan turun', j: 'pilih', o: ['Mudah, lantai sejajar', 'Ada tangga, masih mudah', 'Sulit'], ref: 'R3 · EM3', foto: 1 }
        ] },
        { judul: 'Pengemudi dan petugas', ket: 'Hindari memotret wajah pengemudi, petugas, atau penumpang dari dekat.', butir: [
          { id: 'penampilan', t: 'Penampilan pengemudi dan petugas', j: 'pilih', o: ['Berseragam dan rapi', 'Berseragam, kurang rapi', 'Tidak berseragam'], ref: 'TG6 · T5' },
          { id: 'cara_mengemudi', t: 'Cara mengemudi', j: 'pilih', o: ['Halus', 'Beberapa kali mengerem/menyentak mendadak', 'Ugal-ugalan'], ref: 'AS1 · A1' },
          { id: 'kecepatan', t: 'Kecepatan', j: 'pilih', o: ['Wajar', 'Terlalu cepat', 'Terlalu lambat (ngetem)'], ref: 'A1' },
          { id: 'taat_lalin', t: 'Ketaatan pada aturan lalu lintas', j: 'pilih', o: ['Taat', 'Satu–dua pelanggaran', 'Sering melanggar'], ref: 'AS2', h: 'Contoh pelanggaran: menerobos lampu merah, melawan arus, menaikkan penumpang di tengah jalan.' },
          { id: 'ada_petugas', t: 'Petugas/pramudi pendamping di dalam armada', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'RS1' },
          { id: 'bantu_penumpang', t: 'Petugas atau pengemudi membantu penumpang yang membutuhkan', j: 'pilih', o: ['Terlihat membantu', 'Tidak membantu', 'Tidak ada kejadian yang teramati'], ref: 'RS1 · RS2 · E1' },
          { id: 'sikap', t: 'Sikap pengemudi dan petugas terhadap penumpang', j: 'pilih', o: ['Sopan dan ramah', 'Biasa saja', 'Kasar'], ref: 'AS3 · E2' },
          { id: 'tunggu_naik_turun', t: 'Menunggu penumpang selesai naik dan turun', j: 'pilih', o: ['Ya, menunggu', 'Terburu-buru'], ref: 'EM2' },
          { id: 'pengumuman_halte', t: 'Pengumuman halte berikutnya', j: 'pilih', o: ['Suara dan layar', 'Suara saja', 'Layar saja', 'Tidak ada'], ref: 'RS2' },
          { id: 'info_rute', t: 'Peta atau informasi rute di dalam armada', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'RS4' }
        ] },
        { judul: 'Empati dan keselamatan', butir: [
          { id: 'kursi_prioritas', t: 'Kursi prioritas bertanda', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'E1 · EM1' },
          { id: 'prioritas_dipakai', t: 'Kursi prioritas diberikan kepada yang membutuhkan', j: 'pilih', o: ['Ya', 'Tidak', 'Tidak ada kejadian yang teramati'], ref: 'E1 · PI3' },
          { id: 'kursi_roda', t: 'Ramp atau area kursi roda', j: 'pilih', o: ['Ada', 'Tidak ada'], ref: 'EM3' },
          { id: 'alat_keselamatan', t: 'Perlengkapan keselamatan yang terlihat', j: 'cek', o: ['Palu pemecah kaca', 'APAR', 'Pintu darurat bertanda', 'Tombol berhenti/darurat', 'CCTV', 'Tidak ada'], ref: 'AS4', foto: 1 }
        ] },
        PENUMPANG
      ]
    },
    peta: {
      nama: 'Tambah ke peta', ikon: 'peta',
      ket: 'Usulkan trayek, halte, atau terminal yang belum ada di peta. Trayek baru direkam dengan GPS selama Anda ikut perjalanannya.',
      identitas: { usulan: true },
      bagian: [
        { judul: 'Lintasan', khusus: 'trayek', ket: 'Ikuti satu perjalanan penuh bila memungkinkan, dari ujung ke ujung trayek. Bila hanya sebagian, jelaskan di catatan umum.', butir: [
          { id: 'lintasan', t: 'Rekam lintasan perjalanan', j: 'lintasan', ref: 'Peta trayek',
            h: 'Tekan Mulai rekam saat armada berangkat dari halte naik dan Selesai saat Anda turun. Tandai setiap titik armada berhenti menaikkan atau menurunkan penumpang.' },
          { id: 'tarif', t: 'Tarif yang dibayar', j: 'angka', unit: 'rupiah' },
          { id: 'cara_bayar', t: 'Cara pembayaran', j: 'cek', o: ['Tunai', 'Kartu uang elektronik', 'QRIS/dompet digital', 'Gratis'] },
          { id: 'selang_info', t: 'Perkiraan selang kedatangan antararmada', j: 'pilih', o: ['Kurang dari 10 menit', '10–20 menit', '20–40 menit', 'Lebih dari 40 menit', 'Tidak tahu'] }
        ] },
        { judul: 'Keterangan', ket: 'Membantu koordinator memeriksa usulan sebelum dimasukkan ke peta resmi.', butir: [
          { id: 'status_operasi', t: 'Status layanan', j: 'pilih', o: ['Beroperasi rutin', 'Beroperasi tidak tentu', 'Tidak yakin'] },
          { id: 'sumber_info', t: 'Dasar usulan', j: 'cek', o: ['Pengamatan langsung', 'Papan atau rambu di lokasi', 'Keterangan pengemudi/petugas', 'Keterangan penumpang/warga', 'Aplikasi atau media sosial'] }
        ] }
      ]
    }
  };
})();
