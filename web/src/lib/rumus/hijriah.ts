import { tambahHari } from "../tanggal";

/** Penyesuaian hitungan terhadap awal bulan yang ditetapkan kampus. */
export const GESER_HIJRIAH = [-1, 0, 1] as const;
export type GeserHijriah = (typeof GESER_HIJRIAH)[number];

const NAMA_BULAN_HIJRIAH = ["Muharam", "Safar", "Rabiul Awal", "Rabiul Akhir", "Jumadil Awal", "Jumadil Akhir", "Rajab", "Syakban", "Ramadan", "Syawal", "Zulkaidah", "Zulhijah"];
const PENGUKUR = new Intl.DateTimeFormat("id-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
const JAM_TENGAH_HARI = "T12:00:00Z";

/**
 * Tanggal Hijriah dari tanggal kalender YYYY-MM-DD, mis. "18 Jumadil Awal 1448 H".
 * Dasarnya kalender Umm al-Qura bawaan peramban/Node; `geser` menggeser hasil sehari bila kampus mengikuti ketetapan lain.
 */
export function teksHijriah(iso: string, geser: GeserHijriah = 0): string {
  const bagian = PENGUKUR.formatToParts(new Date(tambahHari(iso, geser) + JAM_TENGAH_HARI));
  const ambil = (jenis: string) => Number(bagian.find((b) => b.type === jenis)?.value);
  return `${ambil("day")} ${NAMA_BULAN_HIJRIAH[ambil("month") - 1]} ${ambil("year")} H`;
}
