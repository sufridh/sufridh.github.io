/* Konfigurasi situs survei. Diisi setelah Apps Script diterapkan. */
window.SURVEI_CONFIG = {
  /* URL aplikasi web Apps Script (…/exec) */
  api: 'https://script.google.com/macros/s/AKfycbxNcogNnP2b3GKlhldVl-GUrIsDfxpfr-Xlqsf4Y5xREAbVTUSVqzslnq-z3SNVEE_-Xw/exec',
  /* Tautan Google Form kuesioner per kota */
  kuesioner: {
    jakarta: 'https://docs.google.com/forms/d/e/1FAIpQLSfS7EmLnXTZBr_1hRb_KaFJO-N_1UTFCiTSvTtC-MElKbe1zA/viewform',
    palembang: 'https://docs.google.com/forms/d/e/1FAIpQLSfczDd0SSamkqTtSxKo8ckm5N_i6K46IgTvXqBv8JSe62wCIg/viewform',
    surakarta: 'https://docs.google.com/forms/d/e/1FAIpQLSex7CR-VfOYTrc0BJ8F_Os1GH80qpIWmkfeGICA3LgyGb-QIg/viewform',
    makassar: 'https://docs.google.com/forms/d/e/1FAIpQLSezA1FPP7v-5TFY8A47q3-X7kSU9QduX4z1z3fm8oEdSbgyBg/viewform'
  }
};
window.KOTA_SURVEI = {
  jakarta:   { nama: 'Jakarta',   warna: '#b83f1a', ket: 'Transjakarta, Mikrotrans, KRL, MRT, LRT' },
  palembang: { nama: 'Palembang', warna: '#8a5c0c', ket: 'Teman Bus Trans Musi, Feeder LRT, LRT Sumsel' },
  surakarta: { nama: 'Surakarta', warna: '#7b4a2a', ket: 'Batik Solo Trans, Trans Jateng, KRL, KA BIAS' },
  makassar:  { nama: 'Makassar',  warna: '#0f6b78', ket: 'Trans Sulsel, pete-pete' }
};
