// Label riwayat berobat (mahasiswi.md §3.5 F dan §8.6). Tanpa import server.
export type HasilKunjungan = "kembali" | "istirahat" | "rujuk" | "cukup" | "datang";
export type JenisHasil = "kembali" | "surat" | "rujuk";

export function labelHasil(hasil: HasilKunjungan | null, hariSurat: number | null, rujukTujuan: string | null): { teks: string; nada: "ok" | "biru" | "warn" } {
  if (hasil === "istirahat") return { teks: `Istirahat ${hariSurat ?? 1} hari`, nada: "biru" };
  if (hasil === "rujuk") return { teks: `Dirujuk ke ${rujukTujuan ?? "—"}`, nada: "warn" };
  if (hasil === "datang") return { teks: "Diminta datang", nada: "warn" };
  return { teks: "Kembali beraktivitas", nada: "ok" };
}
export const jenisHasil = (hasil: HasilKunjungan | null): JenisHasil => (hasil === "istirahat" ? "surat" : hasil === "rujuk" ? "rujuk" : "kembali");

export const BATAS_HARI_TANGGAL = { "30": 30, "90": 90, "365": 365 } as const;

/** Batas teks koreksi (kolom catatan, bukan data stok). */
export const MAKS_TEKS_OBAT = 300;
export const MAKS_TEKS_HASIL = 120;
/** "Paracetamol 10, Antasida 6": satu rumus untuk daftar riwayat dan untuk nilai "sebelumnya" koreksi. */
export const teksObat = (obat: readonly { nama: string; jumlah: number }[]): string => obat.map((o) => `${o.nama} ${o.jumlah}`).join(", ");
