import { and, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { barisBelanja, berkasBelanja, nota } from "../../db/schema/belanja";
import { ringkasUang, type RingkasUang } from "../../lib/rumus/belanja";
import { hariIni } from "../../lib/rumus/stok";
import { hargaTerakhirPerObat } from "../belanja/harga";
import { anggaranBerlaku } from "./anggaran";

type Conn = Tx | typeof db;
export type AnggaranTahun = RingkasUang & { tahun: number; adaAnggaran: boolean };

/**
 * Terpakai, komitmen, sisa: satu-satunya hitungan (02-rumus.md §4), dipakai Belanja, Anggaran, Beranda.
 * Terpakai = semua nota tahun itu (dana belanja, talangan sejak dibayar, selisih koreksi).
 * Komitmen = disetujui, belum dibeli, tidak ditunda, di berkas tahap Disetujui. Anggaran belum ditetapkan dihitung 0.
 */
export async function ringkasanAnggaran(conn: Conn, klinikId: string, sekarang: Date): Promise<AnggaranTahun> {
  const [tahunTeks, bulanTeks] = hariIni(sekarang).split("-");
  const tahun = Number(tahunTeks);
  const [versi, [{ jumlah }], baris, harga] = await Promise.all([
    anggaranBerlaku(klinikId, tahun, conn),
    conn.select({ jumlah: sql<string>`coalesce(sum(${nota.nilai}), 0)` }).from(nota)
      .where(and(eq(nota.klinikId, klinikId), gte(nota.tanggal, `${tahun}-01-01`), lt(nota.tanggal, `${tahun + 1}-01-01`))),
    conn.select({ obatId: barisBelanja.obatId, qty: barisBelanja.qtyDisetujui }).from(barisBelanja)
      .innerJoin(berkasBelanja, eq(berkasBelanja.id, barisBelanja.berkasId))
      .where(and(
        eq(barisBelanja.klinikId, klinikId), eq(berkasBelanja.tahap, "disetujui"), eq(barisBelanja.dihapus, false),
        ne(barisBelanja.putusan, "tunda"), inArray(barisBelanja.status, ["belum", "dipesan"]),
      )),
    hargaTerakhirPerObat(conn, klinikId),
  ]);
  const komitmen = baris.reduce((s, b) => s + b.qty * (harga.get(b.obatId) ?? 0), 0);
  const hitung = ringkasUang({ anggaran: versi?.nilai ?? 0, terpakai: Number(jumlah), komitmen, bulanBerjalan: Number(bulanTeks) });
  return { ...hitung, tahun, adaAnggaran: versi !== null };
}
