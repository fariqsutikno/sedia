// Aturan Katalog (docs/prd-ukk/halaman/katalog.md): format dan validasi isian, pencarian, kelompok golongan. Tanpa akses data.
export const GOLONGAN_OBAT = ["bebas", "bebas_terbatas", "keras"] as const;
export type GolonganObat = (typeof GOLONGAN_OBAT)[number];
export const NAMA_GOLONGAN: Record<GolonganObat, string> = { bebas: "Obat bebas", bebas_terbatas: "Bebas terbatas", keras: "Obat keras" };
export const SATUAN_UMUM = ["tablet", "kapsul", "sachet", "tube", "botol", "strip"] as const;
export const JENIS_PEMASOK = ["apotek_rekanan", "pbf", "program"] as const;
export type JenisPemasok = (typeof JENIS_PEMASOK)[number];
export const NAMA_JENIS: Record<JenisPemasok, string> = { apotek_rekanan: "Apotek", pbf: "PBF", program: "Program" };
export const HP_AWAL = "08";
const HP_MIN = 10;
const HP_MAKS = 13;
const KELOMPOK_HP = 4;
export const PER_TAMPIL = 8;

/** Hanya angka; awalan 62 jadi 0 (§5.1). */
export const angkaHp = (teks: string): string => teks.replace(/\D/g, "").replace(/^62/, "0");
/** Sah bila diawali 08 dan 10–13 angka; kosong boleh. */
export const hpSah = (angka: string): boolean => angka === "" || (angka.startsWith(HP_AWAL) && angka.length >= HP_MIN && angka.length <= HP_MAKS);
/** 0812-3456-7890: kelompok 4-4-sisa. */
export const formatHp = (angka: string): string => angka.replace(new RegExp(`^(\\d{${KELOMPOK_HP}})(\\d{${KELOMPOK_HP}})(\\d+)$`), "$1-$2-$3");
/** wa.me memakai 62 tanpa nol depan. */
export const tautanWa = (angka: string): string => `https://wa.me/62${angka.replace(/^0/, "")}`;

const hurufKecil = (s: string) => s.toLowerCase();
/** Cocok bila salah satu teks memuat kata cari (huruf besar/kecil diabaikan); kata kosong cocok semua. */
export const cocokKata = (kata: string, ...teks: (string | null | undefined)[]): boolean => {
  const k = hurufKecil(kata.trim());
  return !k || teks.some((t) => hurufKecil(t ?? "").includes(k));
};
/** Nama dipotong dari angka pertama: "Parasetamol 500 mg" → "Parasetamol". */
export const namaTanpaKekuatan = (nama: string): string => nama.replace(/\s*\d.*$/, "").trim() || nama;
/** "2026-12-31" → "12/26". */
export const edBulanTahun = (ed: string): string => ed.replace(/^\d{2}(\d{2})-(\d{2}).*$/, "$2/$1");
export const bersihTeks = (teks: string): string => teks.trim().replace(/\s+/g, " ");
