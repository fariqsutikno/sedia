import { and, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { barisBelanja, berkasBelanja, nota } from "../../db/schema/belanja";
import { ringkasUang, type RingkasUang } from "../../lib/rumus/belanja";
import { urutBulan, type TahunAnggaran } from "../../lib/rumus/periode";
import { hariIni } from "../../lib/rumus/stok";
import { hargaTerakhirPerObat } from "../belanja/harga";
import { bacaTahunAnggaran } from "../pengaturan/periode";
import { anggaranBerlaku } from "./anggaran";

type Conn = Tx | typeof db;
/** `tahun` = tahun kalender bulan pertama tahun anggaran (tetap ada untuk pembaca API); namanya ada di `periode.nama`. */
export type AnggaranTahun = RingkasUang & { tahun: number; periode: TahunAnggaran; adaAnggaran: boolean };

/**
 * Terpakai, komitmen, sisa: satu-satunya hitungan (02-rumus.md §4), dipakai Belanja, Anggaran, Beranda.
 * Terpakai = semua nota tahun anggaran itu (dana belanja, talangan sejak dibayar, selisih koreksi).
 * Komitmen = disetujui, belum dibeli, tidak ditunda, di berkas tahap Disetujui. Anggaran belum ditetapkan dihitung 0.
 */
export async function ringkasanAnggaran(conn: Conn, klinikId: string, sekarang: Date): Promise<AnggaranTahun> {
  const hari = hariIni(sekarang);
  const periode = await bacaTahunAnggaran(conn, klinikId, hari);
  const [versi, [{ jumlah }], baris, harga] = await Promise.all([
    anggaranBerlaku(klinikId, periode.mulai, conn),
    conn.select({ jumlah: sql<string>`coalesce(sum(${nota.nilai}), 0)` }).from(nota)
      .where(and(eq(nota.klinikId, klinikId), gte(nota.tanggal, periode.mulai), lt(nota.tanggal, periode.sampai))),
    conn.select({ obatId: barisBelanja.obatId, qty: barisBelanja.qtyDisetujui }).from(barisBelanja)
      .innerJoin(berkasBelanja, eq(berkasBelanja.id, barisBelanja.berkasId))
      .where(and(
        eq(barisBelanja.klinikId, klinikId), eq(berkasBelanja.tahap, "disetujui"), eq(barisBelanja.dihapus, false),
        ne(barisBelanja.putusan, "tunda"), inArray(barisBelanja.status, ["belum", "dipesan"]),
      )),
    hargaTerakhirPerObat(conn, klinikId),
  ]);
  const komitmen = baris.reduce((s, b) => s + b.qty * (harga.get(b.obatId) ?? 0), 0);
  const hitung = ringkasUang({ anggaran: versi?.nilai ?? 0, terpakai: Number(jumlah), komitmen, bulanBerjalan: urutBulan(periode, hari) });
  return { ...hitung, tahun: periode.tahun, periode, adaAnggaran: versi !== null };
}
