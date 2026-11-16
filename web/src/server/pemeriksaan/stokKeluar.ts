import { and, eq, gte, inArray, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { hariIni } from "../../lib/rumus/stok";
import { GalatSedia } from "../galat";
import { BATCH_TERSEDIA } from "../stok/baca";
import { catatMutasi } from "../stok/mutasi";

type Conn = Tx | typeof db;
export type BatchPakai = { batchId: string; obatId: string; ed: string; jumlah: number };

/** Batch yang boleh dipakai (belum lewat ED, ada isinya), ED terdekat dulu. */
export async function batchTersedia(conn: Conn, klinikId: string, sekarang: Date, obatId?: string): Promise<BatchPakai[]> {
  const isi = sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)`;
  const rows = await conn.select({ batchId: batch.id, obatId: batch.obatId, ed: batch.ed, jumlah: isi })
    .from(batch).leftJoin(mutasiStok, eq(mutasiStok.batchId, batch.id))
    .where(and(eq(batch.klinikId, klinikId), inArray(batch.status, [...BATCH_TERSEDIA]), gte(batch.ed, hariIni(sekarang)), obatId ? eq(batch.obatId, obatId) : undefined))
    .groupBy(batch.id).having(sql`${isi} > 0`).orderBy(batch.ed, batch.noBatch);
  return rows.map((r) => ({ ...r, jumlah: Number(r.jumlah) }));
}

export async function stokPerObat(conn: Conn, klinikId: string, sekarang: Date): Promise<Map<string, number>> {
  const peta = new Map<string, number>();
  for (const b of await batchTersedia(conn, klinikId, sekarang)) peta.set(b.obatId, (peta.get(b.obatId) ?? 0) + b.jumlah);
  return peta;
}

/** Mengambil `jumlah` dari batch ED terdekat dulu, satu mutasi keluar per batch. Stok kurang → STOK_TIDAK_CUKUP. */
export async function keluarkanFefo(tx: Tx, p: { klinikId: string; penggunaId: string }, kunjunganId: string, obatId: string, jumlah: number, sekarang: Date): Promise<void> {
  const batches = await batchTersedia(tx, p.klinikId, sekarang, obatId);
  const ada = batches.reduce((s, b) => s + b.jumlah, 0);
  if (ada < jumlah) {
    const [o] = await tx.select({ nama: obat.nama, satuan: obat.satuanJual }).from(obat).where(eq(obat.id, obatId));
    throw new GalatSedia("STOK_TIDAK_CUKUP", { obat: o?.nama ?? "obat", n: ada, satuan: o?.satuan ?? "" });
  }
  let sisa = jumlah;
  for (const b of batches) {
    if (sisa <= 0) break;
    const ambil = Math.min(b.jumlah, sisa);
    await catatMutasi(tx, { klinikId: p.klinikId, batchId: b.batchId, jenis: "keluar_resep", jumlah: -ambil, dokumenJenis: "kunjungan", dokumenId: kunjunganId, olehId: p.penggunaId });
    sisa -= ambil;
  }
}
