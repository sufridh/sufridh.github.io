/* Instrumen observasi lapangan: halte, terminal, armada, dan usulan data peta.
   Halte dan armada mengikuti Lembar Observasi Bus & Halte (kode HLT-/BUS-, S = standar SNI, T = tambahan SERVPERF & passenger interaction); jawaban Ya, Tidak, atau TT (tidak teramati).
   Setiap butir: id, t (judul), h (petunjuk), j (jenis isian), o (pilihan), foto (0 tidak, 1 opsional, 2 wajib), ref (kode indikator). */
window.INSTRUMEN = (function () {
  const LINTASAN = { id: 'lintasan', t: 'Rekam lintasan perjalanan', j: 'lintasan', ref: 'Peta trayek',
            h: 'Tekan Mulai rekam saat armada berangkat dari halte naik dan Selesai saat Anda turun. Tandai setiap titik armada berhenti menaikkan atau menurunkan penumpang.' };
  const YT = ['Ya', 'Tidak', 'TT'];
  const JENIS_HALTE = ['Halte BRT (platform tinggi/tertutup)', 'Halte bus (shelter terbuka)', 'Tempat perhentian bus (TPB), rambu saja', 'Lainnya'];
  const ADA3 = ['Ada, kondisi baik', 'Ada, kurang baik/rusak', 'Tidak ada'];
  const INFO = ['Ada, jelas dan terbaru', 'Ada, kurang jelas/usang', 'Tidak ada'];
  const PI = ['Tidak teramati', 'Sedikit', 'Sering/mengganggu'];
  const KEDATANGAN = { id: 'kedatangan', t: 'Catatan kedatangan armada', j: 'kedatangan', ref: 'R1 · R2 · R3 · R4',
    h: 'Catat setiap armada yang berhenti selama pengamatan (disarankan minimal 30 menit). Dari catatan ini sistem menghitung jarak waktu antarbus (berapa menit sekali bus datang) dan lama bus berhenti di halte.' };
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
      ket: 'Ketersediaan dan kondisi fasilitas halte atau tempat perhentian bus (TPB) menurut standar SNI, SERVPERF, dan interaksi penumpang.',
      identitas: { lokasi: 'Nama halte', lokasiDaftar: 'halte', jenisLokasi: JENIS_HALTE },
      bagian: [
        { judul: 'Fasilitas utama halte', lokasi: 'halte', ket: 'Standar pelayanan (SNI). Pilih TT bila tidak dapat diamati.', butir: [
          { id: 'hlt_s01', t: 'Identitas halte berupa nama dan/atau nomor', j: 'pilih', o: YT, ref: 'HLT-S01', foto: 1 },
          { id: 'hlt_s02', t: 'Rambu petunjuk', j: 'pilih', o: YT, ref: 'HLT-S02', foto: 1 },
          { id: 'hlt_s03', t: 'Papan informasi trayek', j: 'pilih', o: YT, ref: 'HLT-S03', foto: 1 },
          { id: 'hlt_s04', t: 'Lampu penerangan', j: 'pilih', o: YT, ref: 'HLT-S04' },
          { id: 'hlt_s05', t: 'Tempat duduk', j: 'pilih', o: YT, ref: 'HLT-S05', foto: 1 }
        ] },
        { judul: 'Fasilitas utama TPB', lokasi: 'tpb', ket: 'Standar pelayanan (SNI) untuk tempat perhentian bus tanpa bangunan halte.', butir: [
          { id: 'hlt_s06', t: 'Rambu petunjuk', j: 'pilih', o: YT, ref: 'HLT-S06', foto: 1 },
          { id: 'hlt_s07', t: 'Papan informasi trayek', j: 'pilih', o: YT, ref: 'HLT-S07', foto: 1 },
          { id: 'hlt_s08', t: 'Identifikasi TPB berupa nama dan/atau nomor', j: 'pilih', o: YT, ref: 'HLT-S08', foto: 1 }
        ] },
        { judul: 'Fasilitas tambahan', ket: 'Standar pelayanan (SNI).', butir: [
          { id: 'hlt_s09', t: 'Telepon umum', j: 'pilih', o: YT, ref: 'HLT-S09' },
          { id: 'hlt_s10', t: 'Tempat sampah', j: 'pilih', o: YT, ref: 'HLT-S10' },
          { id: 'hlt_s11', t: 'Pagar', j: 'pilih', o: YT, ref: 'HLT-S11' },
          { id: 'hlt_s12', t: 'Papan iklan/pengumuman', j: 'pilih', o: YT, ref: 'HLT-S12' }
        ] },
        { judul: 'SERVPERF dan interaksi penumpang', ket: 'Pertanyaan tambahan. Ikuti petunjuk cara mengamati pada setiap butir.', butir: [
          { id: 'hlt_t01', t: 'Apakah halte memiliki atap yang utuh dan melindungi dari panas serta hujan?', h: 'Cek kebocoran dan luas atap dibanding jumlah penunggu.', j: 'pilih', o: YT, ref: 'HLT-T01', foto: 1 },
          { id: 'hlt_t02', t: 'Apakah jadwal atau perkiraan waktu kedatangan bus tersedia dan terbaru?', h: 'Papan, layar, atau aplikasi resmi.', j: 'pilih', o: YT, ref: 'HLT-T02', foto: 1 },
          { id: 'hlt_t03', t: 'Apakah jam operasional layanan diinformasikan di halte?', h: 'Salin jam yang tertera ke catatan.', j: 'pilih', o: YT, ref: 'HLT-T03', catatanWajib: 'Ya' },
          { id: 'hlt_t04', t: 'Apakah halte dapat dicapai pengguna kursi roda atau lansia (ramp, pegangan, jalur tidak terhalang)?', h: 'Telusuri jalur dari trotoar sampai titik naik.', j: 'pilih', o: YT, ref: 'HLT-T04', foto: 1 },
          { id: 'hlt_t05', t: 'Apakah lantai halte sejajar atau hampir sejajar dengan lantai bus?', h: 'Ukur atau perkirakan selisih tinggi dan celah.', j: 'pilih', o: YT, ref: 'HLT-T05', n: { t: 'Selisih tinggi', unit: 'cm' }, foto: 1 },
          { id: 'hlt_t06', t: 'Apakah terlihat CCTV di halte?', h: 'Terlihat terpasang; fungsi tidak bisa dipastikan dari pengamatan.', j: 'pilih', o: YT, ref: 'HLT-T06' },
          { id: 'hlt_t07', t: 'Apakah ada petugas yang berjaga di halte?', h: 'Catat jumlah petugas.', j: 'pilih', o: YT, ref: 'HLT-T07', n: { t: 'Jumlah petugas', unit: 'orang' } },
          { id: 'hlt_t08', t: 'Apakah seluruh calon penumpang terangkut oleh bus pertama yang datang?', h: 'Hitung orang yang tertinggal pada setiap kedatangan di Log waktu; ulangi pada jam sibuk.', j: 'pilih', o: YT, ref: 'HLT-T08' },
          { id: 'hlt_t09', t: 'Apakah penumpang antre dan mendahulukan yang turun sebelum naik?', h: 'Amati tiap kedatangan bus.', j: 'pilih', o: YT, ref: 'HLT-T09' }
        ] },
        { judul: 'Log waktu', butir: [KEDATANGAN] }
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
        { judul: 'Log waktu', butir: [KEDATANGAN] },
        PENUMPANG
      ]
    },

    armada: {
      nama: 'Armada', ikon: 'armada',
      ket: 'Pengamatan di dalam bus selama satu perjalanan, dari naik sampai turun, menurut standar SNI, SERVPERF, dan interaksi penumpang.',
      identitas: { lokasi: 'Halte naik', lokasiDaftar: 'halte', armada: true },
      bagian: [
        { judul: 'Lintasan', ket: 'Opsional untuk trayek yang sudah ada di peta, sangat dianjurkan untuk trayek yang belum ada. Perekaman berjalan selama Anda mengisi bagian lain, asalkan halaman ini tetap terbuka.', butir: [LINTASAN] },
        { judul: 'Log waktu', ket: 'Dipakai untuk menjawab BUS-T13 sampai BUS-T15. Batas waktu tunggu dan waktu tempuh ditetapkan koordinator.', butir: [
          { id: 'jam_tiba_halte', t: 'Jam surveyor tiba di halte naik', j: 'waktu' },
          { id: 'jam_bus_datang', t: 'Jam bus datang', j: 'waktu' },
          { id: 'jam_jadwal', t: 'Jam kedatangan menurut jadwal (bila ada)', j: 'waktu' },
          { id: 'jam_berangkat', t: 'Jam bus berangkat dari halte naik', j: 'waktu' },
          { id: 'jam_turun', t: 'Jam tiba di halte turun', j: 'waktu' }
        ] },
        { judul: 'Standar pelayanan bus', ket: 'Standar pelayanan (SNI). Pilih TT bila tidak dapat diamati.', butir: [
          { id: 'bus_s01', t: 'Peralatan keselamatan', h: 'Alat pemecah kaca, alat pemadam api ringan, dan alat penerangan, dipasang di tempat yang mudah dicapai dan dilengkapi stiker tata cara penggunaan. Pilih Ya hanya bila ketiganya ada; sebutkan yang tidak ada di catatan.', j: 'pilih', o: YT, ref: 'BUS-S01', foto: 1 },
          { id: 'bus_s02', t: 'Fasilitas kesehatan berupa perlengkapan P3K', j: 'pilih', o: YT, ref: 'BUS-S02' },
          { id: 'bus_s03', t: 'Informasi tanggap darurat', h: 'Stiker berisi nomor telepon dan/atau SMS pengaduan, ditempel di tempat strategis dan mudah terlihat.', j: 'pilih', o: YT, ref: 'BUS-S03', foto: 1 },
          { id: 'bus_s04', t: 'Fasilitas pegangan penumpang berdiri', j: 'pilih', o: YT, ref: 'BUS-S04' },
          { id: 'bus_s05', t: 'Pintu keluar dan/atau masuk penumpang', j: 'pilih', o: YT, ref: 'BUS-S05' },
          { id: 'bus_s06', t: 'Ban depan tidak menggunakan ban vulkanisir', j: 'pilih', o: YT, ref: 'BUS-S06' },
          { id: 'bus_s07', t: 'Rel gorden jendela tidak mengganggu evakuasi', h: 'Posisinya tidak menghalangi saat kaca harus dipecahkan dalam keadaan darurat.', j: 'pilih', o: YT, ref: 'BUS-S07' },
          { id: 'bus_s08', t: 'Alat pembatas kecepatan', j: 'pilih', o: YT, ref: 'BUS-S08' },
          { id: 'bus_s09', t: 'Pintu keluar masuk pengemudi', h: 'Sekurang-kurangnya untuk bus sedang.', j: 'pilih', o: YT, ref: 'BUS-S09' },
          { id: 'bus_s10', t: 'Kelistrikan untuk audio visual yang memenuhi SNI', j: 'pilih', o: YT, ref: 'BUS-S10' },
          { id: 'bus_s11', t: 'Sabuk keselamatan minimal dua titik pada semua tempat duduk', j: 'pilih', o: YT, ref: 'BUS-S11' }
        ] },
        { judul: 'Kondisi bus', ket: 'Pertanyaan tambahan SERVPERF.', butir: [
          { id: 'bus_t01', t: 'Apakah lantai bus bebas dari sampah, genangan, dan kotoran?', h: 'Periksa bagian depan, tengah, dan belakang.', j: 'pilih', o: YT, ref: 'BUS-T01', foto: 1 },
          { id: 'bus_t02', t: 'Apakah kursi dan jendela bersih?', h: 'Noda, coretan, debu tebal.', j: 'pilih', o: YT, ref: 'BUS-T02', foto: 2 },
          { id: 'bus_t03', t: 'Apakah semua kursi utuh dan terpasang kuat (tidak sobek, patah, atau goyang)?', h: 'Catat jumlah kursi rusak.', j: 'pilih', o: YT, ref: 'BUS-T03', n: { t: 'Kursi rusak', unit: 'kursi' }, foto: 1 },
          { id: 'bus_t04', t: 'Apakah AC atau ventilasi berfungsi dan udara tidak pengap atau berbau?', h: 'Catat suhu bila membawa termometer, dan tingkat kepadatan di catatan.', j: 'pilih', o: YT, ref: 'BUS-T04', n: { t: 'Suhu kabin', unit: '°C' } },
          { id: 'bus_t05', t: 'Apakah badan bus dan jendela utuh (tidak penyok besar atau retak)?', h: 'Pintu sudah dicek di BUS-S05.', j: 'pilih', o: YT, ref: 'BUS-T05', foto: 2 },
          { id: 'bus_t06', t: 'Apakah bus bebas dari tanda gangguan mesin (asap pekat, bunyi atau getaran tidak wajar)?', h: 'Pengamatan indrawi, bukan pemeriksaan teknis.', j: 'pilih', o: YT, ref: 'BUS-T06' },
          { id: 'bus_t07', t: 'Apakah pengemudi dan petugas berpakaian rapi atau berseragam beridentitas?', h: 'Seragam, tanda pengenal.', j: 'pilih', o: YT, ref: 'BUS-T07' },
          { id: 'bus_t08', t: 'Apakah informasi rute di dalam dan di luar bus jelas (nomor/koridor, tujuan, daftar halte)?', h: 'Stiker, layar, papan rute.', j: 'pilih', o: YT, ref: 'BUS-T08', foto: 1 },
          { id: 'bus_t09', t: 'Apakah terlihat CCTV di dalam bus?', h: 'Terlihat terpasang; fungsi tidak dipastikan.', j: 'pilih', o: YT, ref: 'BUS-T09' },
          { id: 'bus_t10', t: 'Apakah tersedia kursi prioritas yang ditandai jelas?', h: 'Hitung jumlahnya.', j: 'pilih', o: YT, ref: 'BUS-T10', n: { t: 'Kursi prioritas', unit: 'kursi' } },
          { id: 'bus_t11', t: 'Apakah tersedia ruang kursi roda dan akses naik yang mudah (lantai rendah, ramp, pegangan)?', h: 'Cek pintu yang dipakai untuk naik.', j: 'pilih', o: YT, ref: 'BUS-T11', foto: 1 }
        ] },
        { judul: 'Operasi dan pengemudi', ket: 'Selama perjalanan. Pertanyaan tambahan SERVPERF dan interaksi penumpang.', butir: [
          { id: 'bus_t12', t: 'Apakah bus berhenti di setiap halte yang semestinya?', h: 'Berhenti bila ada penumpang naik/turun, sesuai prosedur operator. Catat halte yang dilewati.', j: 'pilih', o: YT, ref: 'BUS-T12', catatanWajib: 'Tidak' },
          { id: 'bus_t13', t: 'Apakah bus berangkat dan tiba sesuai jadwal?', h: 'Bandingkan dengan jadwal di Log waktu. Tanpa jadwal, pilih TT.', j: 'pilih', o: YT, ref: 'BUS-T13' },
          { id: 'bus_t14', t: 'Apakah waktu tunggu di halte tidak melebihi batas yang ditetapkan tim?', h: 'Hitung dari Log waktu: jam bus datang dikurangi jam tiba di halte.', j: 'pilih', o: YT, ref: 'BUS-T14' },
          { id: 'bus_t15', t: 'Apakah waktu tempuh tidak melebihi batas yang ditetapkan tim?', h: 'Hitung dari Log waktu: jam tiba di halte turun dikurangi jam berangkat.', j: 'pilih', o: YT, ref: 'BUS-T15' },
          { id: 'bus_t16', t: 'Apakah bus melaju tanpa pengereman, akselerasi, atau belokan yang menyentak?', h: 'Hitung jumlah sentakan.', j: 'pilih', o: YT, ref: 'BUS-T16', n: { t: 'Jumlah sentakan', unit: 'kali' } },
          { id: 'bus_t17', t: 'Apakah pintu selalu tertutup selama bus berjalan?', h: 'Catat kejadian pintu terbuka.', j: 'pilih', o: YT, ref: 'BUS-T17', n: { t: 'Pintu terbuka saat berjalan', unit: 'kali' } },
          { id: 'bus_t18', t: 'Apakah pengemudi mematuhi lampu lalu lintas, marka, dan jalur?', h: 'Catat jenis dan jumlah pelanggaran yang terlihat.', j: 'pilih', o: YT, ref: 'BUS-T18', n: { t: 'Jumlah pelanggaran', unit: 'kali' }, catatanWajib: 'Tidak' },
          { id: 'bus_t19', t: 'Apakah pengemudi tidak memakai ponsel saat mengemudi?', h: 'Hanya bila posisi pengemudi terlihat; bila tidak terlihat, pilih TT.', j: 'pilih', o: YT, ref: 'BUS-T19' }
        ] },
        { judul: 'Pelayanan petugas', ket: 'Selama perjalanan. Pilih TT bila tidak ada kejadian.', butir: [
          { id: 'bus_t20', t: 'Apakah pengemudi dan petugas berbicara serta bersikap sopan kepada penumpang?', h: 'Nada bicara, sapaan, bentakan.', j: 'pilih', o: YT, ref: 'BUS-T20' },
          { id: 'bus_t21', t: 'Apakah petugas memberi penjelasan rute, transit, atau pembayaran dengan benar dan tanpa ragu?', h: 'Dari pertanyaan penumpang atau surveyor; cocokkan dengan peta rute.', j: 'pilih', o: YT, ref: 'BUS-T21' },
          { id: 'bus_t22', t: 'Apakah petugas segera menanggapi permintaan atau keluhan penumpang?', h: 'Catat jeda tanggapan.', j: 'pilih', o: YT, ref: 'BUS-T22', n: { t: 'Jeda tanggapan', unit: 'detik' } },
          { id: 'bus_t23', t: 'Apakah petugas membantu penumpang yang kesulitan (naik, turun, barang, tempat duduk)?', h: 'TT bila tidak ada penumpang yang butuh bantuan.', j: 'pilih', o: YT, ref: 'BUS-T23' },
          { id: 'bus_t24', t: 'Apakah halte berikutnya atau tujuan diumumkan, atau dijawab petugas saat ditanya?', h: 'Pengumuman suara, layar, atau petugas.', j: 'pilih', o: YT, ref: 'BUS-T24' },
          { id: 'bus_t25', t: 'Apakah petugas mendahulukan lansia, penyandang disabilitas, ibu hamil, atau pembawa anak?', h: 'Misalnya mencarikan kursi. TT bila tidak ada penumpang tersebut.', j: 'pilih', o: YT, ref: 'BUS-T25' },
          { id: 'bus_t26', t: 'Apakah bus menunggu sampai penumpang selesai naik/turun dan stabil sebelum bergerak?', h: 'Perhatikan terutama penumpang lansia.', j: 'pilih', o: YT, ref: 'BUS-T26' }
        ] },
        { judul: 'Perilaku penumpang', ket: 'Selama perjalanan. Amati penumpang lain dan catat kejadian tanpa identitas orang.', butir: [
          { id: 'bus_t27', t: 'Apakah suasana bebas dari kebisingan penumpang lain (suara keras, musik, telepon)?', h: 'Ya bila tidak ada gangguan selama segmen yang diamati. Catat jumlah kejadian.', j: 'pilih', o: YT, ref: 'BUS-T27', n: { t: 'Jumlah kejadian', unit: 'kali' } },
          { id: 'bus_t28', t: 'Apakah penumpang tidak membuang sampah di dalam bus?', h: 'Catat jumlah kejadian.', j: 'pilih', o: YT, ref: 'BUS-T28', n: { t: 'Jumlah kejadian', unit: 'kali' } },
          { id: 'bus_t29', t: 'Apakah penumpang tidak makan atau minum sembarangan?', h: 'Sesuaikan dengan aturan operator.', j: 'pilih', o: YT, ref: 'BUS-T29' },
          { id: 'bus_t30', t: 'Apakah kursi prioritas diberikan kepada yang membutuhkan?', h: 'TT bila tidak ada yang membutuhkan.', j: 'pilih', o: YT, ref: 'BUS-T30' },
          { id: 'bus_t31', t: 'Apakah penumpang bersikap sopan satu sama lain (tidak mendorong, cekcok, atau mengganggu)?', h: 'Catat jenis kejadian tanpa identitas orang.', j: 'pilih', o: YT, ref: 'BUS-T31', catatanWajib: 'Tidak' },
          { id: 'bus_t32', t: 'Apakah naik dan turun berlangsung tertib tanpa berdesakan?', h: 'Amati di beberapa halte.', j: 'pilih', o: YT, ref: 'BUS-T32' },
          { id: 'bus_t33', t: 'Apakah keberangkatan bus tidak tertunda karena ulah penumpang?', h: 'Misalnya lambat naik atau menahan pintu. Catat lama tertunda.', j: 'pilih', o: YT, ref: 'BUS-T33', n: { t: 'Lama tertunda', unit: 'detik' } }
        ] }
      ]
    },
    peta: {
      nama: 'Tambah ke peta', ikon: 'peta',
      ket: 'Usulkan trayek, halte, atau terminal yang belum ada di peta. Trayek baru direkam dengan GPS selama Anda ikut perjalanannya.',
      identitas: { usulan: true },
      bagian: [
        { judul: 'Lintasan', khusus: 'trayek', ket: 'Ikuti satu perjalanan penuh bila memungkinkan, dari ujung ke ujung trayek. Bila hanya sebagian, jelaskan di catatan umum.', butir: [
          LINTASAN,
          { id: 'tarif', t: 'Tarif yang dibayar', j: 'angka', unit: 'rupiah' },
          { id: 'cara_bayar', t: 'Cara pembayaran', j: 'cek', o: ['Tunai', 'Kartu uang elektronik', 'QRIS/dompet digital', 'Gratis'] },
          { id: 'selang_info', t: 'Perkiraan jarak waktu antarbus (berapa menit sekali bus datang)', j: 'pilih', o: ['Kurang dari 10 menit', '10–20 menit', '20–40 menit', 'Lebih dari 40 menit', 'Tidak tahu'] }
        ] },
        { judul: 'Keterangan', ket: 'Membantu koordinator memeriksa usulan sebelum dimasukkan ke peta resmi.', butir: [
          { id: 'status_operasi', t: 'Status layanan', j: 'pilih', o: ['Beroperasi rutin', 'Beroperasi tidak tentu', 'Tidak yakin'] },
          { id: 'sumber_info', t: 'Dasar usulan', j: 'cek', o: ['Pengamatan langsung', 'Papan atau rambu di lokasi', 'Keterangan pengemudi/petugas', 'Keterangan penumpang/warga', 'Aplikasi atau media sosial'] }
        ] }
      ]
    }
  };
})();
