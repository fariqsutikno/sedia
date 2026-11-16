import { desc, eq } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { hargaBeli } from "../../db/schema/belanja";

type Conn = Tx | typeof db;

/**
 * Harga terakhir per obat: nota terbaru, bila belum ada harga acuan obat, bila belum ada 0.
 * Satu sumber untuk komitmen anggaran, nilai usulan, dan saran.
 * ponytail: memuat semua obat klinik; cukup sampai beberapa ribu obat, batasi per daftar id sesudahnya.
 */
export async function hargaTerakhirPerObat(conn: Conn, klinikId: string): Promise<Map<string, number>> {
  const acuan = await conn.select({ id: obat.id, harga: obat.hargaBeliAcuan }).from(obat).where(eq(obat.klinikId, klinikId));
  const riwayat = await conn.selectDistinctOn([hargaBeli.obatId], { obatId: hargaBeli.obatId, harga: hargaBeli.harga })
    .from(hargaBeli).where(eq(hargaBeli.klinikId, klinikId))
    .orderBy(hargaBeli.obatId, desc(hargaBeli.mulai), desc(hargaBeli.createdAt));
  const peta = new Map(acuan.map((o) => [o.id, o.harga ?? 0]));
  for (const r of riwayat) peta.set(r.obatId, r.harga);
  return peta;
}
