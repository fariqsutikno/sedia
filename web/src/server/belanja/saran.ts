import { and, eq, inArray, ne } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { barisBelanja, berkasBelanja } from "../../db/schema/belanja";
import { batasAjukanHari, jumlahSaran, lamaTungguAwal } from "../../lib/rumus/pesan";
import { angka } from "../../lib/format";
import { bacaStokObat } from "../stok/baca";
import { hargaTerakhirPerObat } from "./harga";

type Conn = Tx | typeof db;
export type KelompokSaran = "mendesak" | "rutin" | "tahan";
export type SaranObat = {
  obatId: string; nama: string; satuan: string; stok: number; harian: number; hariCukup: number; lamaTunggu: number;
  jumlah: number; kelompok: KelompokSaran; batasAjukanHari: number | null; harga: number; rinci: string;
  /** Sudah ada di berkas belanja yang belum selesai: tidak disarankan lagi (lihat `saranBaru`). */
  sudahAda: boolean;
};

export const saranBaru = (saran: SaranObat[]): SaranObat[] => saran.filter((s) => !s.sudahAda);

const TAHAP_TERBUKA = ["draf", "diajukan", "menunggu_pimpinan", "disetujui", "dibelanjakan"] as const;

/** Obat yang sudah ada di berkas belanja yang belum selesai (selain talangan): tidak disarankan dua kali. */
async function obatSudahAda(conn: Conn, klinikId: string): Promise<Set<string>> {
  const rows = await conn.select({ obatId: barisBelanja.obatId }).from(barisBelanja)
    .innerJoin(berkasBelanja, eq(berkasBelanja.id, barisBelanja.berkasId))
    .where(and(eq(barisBelanja.klinikId, klinikId), eq(barisBelanja.dihapus, false),
      inArray(berkasBelanja.tahap, [...TAHAP_TERBUKA]), ne(berkasBelanja.jenis, "talangan")));
  return new Set(rows.map((r) => r.obatId));
}

/**
 * Saran SEDIA ✦ per obat. Jumlah dan kelompok memakai rantai pesan di lib/rumus/pesan.ts lewat bacaStokObat; tidak dihitung ulang di sini.
 * Mendesak = status Hampir habis (stok <= titik pesan); rutin = stok <= isi-sampai dan jumlah > 0; selain itu tahan.
 * [ASUMSI] kelas ABC/EOQ belum ada di data: jumlah tanpa kenaikan EOQ.
 */
export async function saranBelanja(conn: Conn, klinikId: string, sekarang: Date): Promise<SaranObat[]> {
  const [stok, harga, sudahAda] = await Promise.all([bacaStokObat(klinikId, sekarang, conn), hargaTerakhirPerObat(conn, klinikId), obatSudahAda(conn, klinikId)]);
  return stok.map((s) => {
    const jumlah = jumlahSaran({ isiSampai: s.isiSampai, titikPesan: s.titikPesan, stokTersedia: s.stok, d: s.harian });
    const kelompok: KelompokSaran = s.status === "Hampir habis" ? "mendesak" : s.stok <= s.isiSampai && jumlah > 0 ? "rutin" : "tahan";
    const batas = batasAjukanHari(s.stok, s.titikPesan, s.harian);
    return {
      obatId: s.obatId, nama: s.nama, satuan: s.satuan, stok: s.stok, harian: s.harian, hariCukup: s.hariCukup, lamaTunggu: lamaTungguAwal(s.lamaKirim),
      jumlah, kelompok, sudahAda: sudahAda.has(s.obatId), batasAjukanHari: Number.isFinite(batas) ? batas : null, harga: harga.get(s.obatId) ?? 0,
      rinci: `Stok ${angka(s.stok)} ${s.satuan}; titik pesan ${angka(s.titikPesan)}; isi sampai ${angka(s.isiSampai)}. Saran beli ${jumlah} ${s.satuan}.`,
    };
  });
}
