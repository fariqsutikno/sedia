// Batas gambar kop surat: dipakai server (menolak) dan layar (memberi tahu sebelum mengunggah).
const BYTE_PER_MB = 1_048_576;
export const MAKS_MB_KOP = 2;
export const MAKS_BYTE_KOP = MAKS_MB_KOP * BYTE_PER_MB;
/** Kop dipasang sebagai latar satu halaman surat, jadi gambarnya harus satu halaman utuh (rasio kop-stdi.png). */
export const LEBAR_KOP_CONTOH_PX = 1414;
export const TINGGI_KOP_CONTOH_PX = 2000;
export const MIN_LEBAR_KOP_PX = 700;
const TOLERANSI_RASIO = 0.03;

/** Lebar ÷ tinggi mendekati rasio halaman surat. */
export const rasioKopSah = (lebar: number, tinggi: number): boolean =>
  tinggi > 0 && Math.abs(lebar / tinggi - LEBAR_KOP_CONTOH_PX / TINGGI_KOP_CONTOH_PX) <= TOLERANSI_RASIO;
