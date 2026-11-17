// Data acuan halaman Pemeriksaan (docs/prd-ukk/halaman/pemeriksaan.md §7.2). Daftar penyakit dan paket sekarang ada di basis data (Katalog);
// KODE_PENYAKIT dan PAKET_OBAT di sini hanya isi awal klinik baru (seed, setup awal) dan bahan tes.

export type KodePenyakit = { kode: string; nama: string; medis: string; pemicu: string; perBulan: number };
export const KODE_BELUM_PASTI = "R69";
export type PaketObat = Record<string, readonly { nama: string; jumlah: number }[]>;
/** Penyakit yang dipakai Pemeriksaan, dibaca dari Katalog: `penyakit` aktif untuk ubin, `nama` semua (termasuk arsip) untuk menampilkan kode lama. */
export type AcuanPenyakit = { penyakit: readonly KodePenyakit[]; nama: Readonly<Record<string, string>>; paket: PaketObat };

export const KODE_PENYAKIT: readonly KodePenyakit[] = [
  { kode: "J06.9", nama: "Batuk pilek", medis: "ISPA", pemicu: "batuk pilek flu hidung meler tenggorokan demam", perBulan: 41 },
  { kode: "K30", nama: "Maag", medis: "Dispepsia", pemicu: "maag perih ulu hati mual kembung", perBulan: 27 },
  { kode: "N94.6", nama: "Nyeri haid", medis: "Dismenore", pemicu: "haid menstruasi perut kram nyeri haid", perBulan: 22 },
  { kode: "R51", nama: "Sakit kepala", medis: "Sefalgia", pemicu: "pusing sakit kepala migrain", perBulan: 19 },
  { kode: "R50.9", nama: "Demam", medis: "Demam tanpa sebab jelas", pemicu: "demam panas meriang", perBulan: 17 },
  { kode: "A09", nama: "Diare", medis: "Gastroenteritis", pemicu: "diare mencret buang air mules", perBulan: 11 },
  { kode: "L30.9", nama: "Gatal kulit", medis: "Dermatitis", pemicu: "gatal ruam merah kulit bentol", perBulan: 10 },
  { kode: "B86", nama: "Gudik", medis: "Skabies", pemicu: "gatal malam gudik kudis sela jari", perBulan: 8 },
  { kode: "J02.9", nama: "Radang tenggorokan", medis: "Faringitis", pemicu: "tenggorokan sakit menelan radang", perBulan: 8 },
  { kode: "T14.1", nama: "Luka terbuka", medis: "Luka", pemicu: "luka berdarah tergores jatuh", perBulan: 7 },
  { kode: "H10.9", nama: "Mata merah", medis: "Konjungtivitis", pemicu: "mata merah belekan gatal mata", perBulan: 5 },
  { kode: "K29.7", nama: "Radang lambung", medis: "Gastritis", pemicu: "lambung perih muntah", perBulan: 5 },
  { kode: "M79.1", nama: "Pegal otot", medis: "Mialgia", pemicu: "pegal nyeri otot capek", perBulan: 4 },
  { kode: "R11", nama: "Mual muntah", medis: "Mual dan muntah", pemicu: "mual muntah", perBulan: 4 },
  { kode: "J45.9", nama: "Asma", medis: "Asma", pemicu: "sesak napas mengi asma", perBulan: 3 },
  { kode: "T78.4", nama: "Alergi", medis: "Reaksi alergi", pemicu: "alergi biduran bentol gatal", perBulan: 3 },
  { kode: "S93.4", nama: "Keseleo", medis: "Terkilir pergelangan kaki", pemicu: "keseleo terkilir kaki jatuh", perBulan: 3 },
  { kode: "K59.0", nama: "Sembelit", medis: "Konstipasi", pemicu: "susah bab sembelit", perBulan: 2 },
  { kode: "G47.0", nama: "Susah tidur", medis: "Insomnia", pemicu: "susah tidur begadang", perBulan: 2 },
  { kode: KODE_BELUM_PASTI, nama: "Belum pasti", medis: "Belum diketahui", pemicu: "", perBulan: 1 },
];

export const CHIP_KELUHAN = ["demam", "batuk", "pilek", "pusing", "nyeri haid", "maag", "diare", "gatal", "luka", "mual"] as const;
export const ATURAN_PAKAI = ["3×1 sesudah makan", "2×1 sesudah makan", "1×1 malam", "bila perlu, maks 3×1", "oles 2×sehari"] as const;
export const ATURAN_BAWAAN = ATURAN_PAKAI[0];
export const TINDAKAN_BAKU = ["Kompres", "Rawat luka", "Nebulizer", "Cek gula darah", "Cek tensi ulang", "Istirahat di ruang UKK", "Edukasi"] as const;
export const TUJUAN_RUJUKAN = ["Puskesmas Sumbersari", "Klinik Pratama Al-Huda", "RS Citra Husada", "IGD RSD dr. Soebandi"] as const;
export const ALASAN_BATAL = ["Salah pilih orang", "Mahasiswi pergi sebelum diperiksa", "Tercatat dua kali"] as const;

/** Paket obat tetap per kode penyakit, memakai nama obat di katalog (pemeriksaan.md §7.2). Kode lain: tanpa paket. */
export const PAKET_OBAT: PaketObat = {
  "J06.9": [{ nama: "Parasetamol 500 mg", jumlah: 10 }, { nama: "Ambroksol 30 mg", jumlah: 10 }],
  K30: [{ nama: "Antasida doen", jumlah: 10 }],
  "N94.6": [{ nama: "Ibuprofen 400 mg", jumlah: 6 }],
  R51: [{ nama: "Parasetamol 500 mg", jumlah: 6 }],
  "R50.9": [{ nama: "Parasetamol 500 mg", jumlah: 10 }],
  A09: [{ nama: "Oralit", jumlah: 6 }, { nama: "Zinc 20 mg", jumlah: 10 }],
  "L30.9": [{ nama: "Setirizin 10 mg", jumlah: 5 }, { nama: "Mikonazol krim 2%", jumlah: 1 }],
  "T78.4": [{ nama: "Setirizin 10 mg", jumlah: 5 }],
  "J02.9": [{ nama: "Parasetamol 500 mg", jumlah: 10 }],
  B86: [{ nama: "Permetrin krim 5%", jumlah: 1 }],
};

/** Pengganti fungsi bila isi zat sama tidak ada (pemeriksaan.md §7.2, `PENGGANTI`). */
export const PENGGANTI_FUNGSI: Record<string, readonly string[]> = {
  "Setirizin 10 mg": ["Klorfeniramin (CTM) 4 mg"],
  "Klorfeniramin (CTM) 4 mg": ["Setirizin 10 mg"],
  "Ibuprofen 400 mg": ["Parasetamol 500 mg"],
  "Parasetamol 500 mg": ["Ibuprofen 400 mg"],
  "Ambroksol 30 mg": ["Dekstrometorfan 15 mg"],
  "Dekstrometorfan 15 mg": ["Ambroksol 30 mg"],
  "Omeprazol 20 mg": ["Antasida doen"],
  "Asam mefenamat 500 mg": ["Ibuprofen 400 mg"],
};

export const SATUAN_OLES = "tube";
/** Aturan awal obat yang baru ditambahkan: krim dioles, selain itu tablet sesudah makan. */
/** Aturan awal dari daftar pilihan yang berlaku: krim (tube) → pilihan "oles…" bila ada, selain itu pilihan pertama. */
export const aturanAwal = (satuan: string, aturan: readonly string[]): string => (satuan === SATUAN_OLES ? aturan.find((x) => x.startsWith("oles")) : undefined) ?? aturan[0] ?? ATURAN_BAWAAN;

/** Acuan bawaan untuk tes; klinik sungguhan membacanya dari basis data. */
export const ACUAN_BAWAAN: AcuanPenyakit = { penyakit: KODE_PENYAKIT, nama: Object.fromEntries(KODE_PENYAKIT.map((k) => [k.kode, k.nama])), paket: PAKET_OBAT };
