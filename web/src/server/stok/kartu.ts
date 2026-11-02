import { and, asc, eq, inArray } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { hariIni } from "../../lib/rumus/stok";
import { GalatSedia } from "../galat";
import { BATCH_TERSEDIA, isiObat } from "./baca";

export type BarisKartu = {
  tanggal: string; keterangan: string; masuk: number; keluar: number; sisa: number;
  dokumen: { jenis: string | null; id: string | null };
};
export type KartuStok = {
  obat: { nama: string; isi: string; satuan: string };
  baris: BarisKartu[];
  batches: { id: string; noBatch: string; ed: string; status: string; sisa: number }[];
  /** stok(obat): only batches SIAP_PAKAI / PERLU_DIPAKAI_DULU, the figure the Stok page shows. */
  sisaBisaDipakai: number;
};

const LABEL_JENIS: Record<string, string> = {
  masuk: "Masuk", keluar_resep: "Keluar resep", keluar_ruang: "Keluar ruang periksa", retur_pasien: "Retur pasien",
  retur_pbf: "Retur pemasok", karantina: "Karantina", pemusnahan: "Pemusnahan", penyesuaian: "Penyesuaian stok",
};
const bulat = (n: number) => Math.round(n * 100) / 100;

/**
 * Every mutation of the medicine's batches (all statuses), oldest first, with a running balance from 0.
 * Filters only hide rows after the balance is computed, so `sisa` is never distorted by them.
 */
export async function kartuStok(
  klinikId: string, obatId: string, f: { batchId?: string; dari?: Date; sampai?: Date; sekarang?: Date } = {}, conn: Tx | typeof db = db,
): Promise<KartuStok> {
  const [o] = await conn.select().from(obat).where(and(eq(obat.id, obatId), eq(obat.klinikId, klinikId)));
  if (!o) throw new GalatSedia("TIDAK_DITEMUKAN");
  const bs = await conn.select().from(batch).where(and(eq(batch.obatId, obatId), eq(batch.klinikId, klinikId)));
  const muts = bs.length === 0 ? [] : await conn.select().from(mutasiStok)
    .where(and(eq(mutasiStok.klinikId, klinikId), inArray(mutasiStok.batchId, bs.map((b) => b.id))))
    .orderBy(asc(mutasiStok.waktu), asc(mutasiStok.id));

  const noBatch = new Map(bs.map((b) => [b.id, b.noBatch]));
  const sisaBatch = new Map(bs.map((b) => [b.id, 0]));
  let sisa = 0;
  const baris: BarisKartu[] = [];
  for (const m of muts) {
    const jml = Number(m.jumlah);
    sisa = bulat(sisa + jml);
    sisaBatch.set(m.batchId, bulat(sisaBatch.get(m.batchId)! + jml));
    if (f.batchId && m.batchId !== f.batchId) continue;
    if (f.dari && m.waktu < f.dari) continue;
    if (f.sampai && m.waktu > f.sampai) continue;
    const label = m.dokumenJenis === "data_contoh" ? "Data contoh" : LABEL_JENIS[m.jenis] ?? m.jenis;
    baris.push({
      tanggal: m.waktu.toISOString(), keterangan: `${label} · batch ${noBatch.get(m.batchId)}`,
      masuk: jml > 0 ? jml : 0, keluar: jml < 0 ? -jml : 0,
      sisa: f.batchId ? sisaBatch.get(f.batchId)! : sisa, // a batch filter shows that batch's own balance
      dokumen: { jenis: m.dokumenJenis, id: m.dokumenId },
    });
  }
  const batches = bs.map((b) => ({ id: b.id, noBatch: b.noBatch, ed: b.ed, status: b.status, sisa: sisaBatch.get(b.id)! }))
    .sort((a, b) => a.ed.localeCompare(b.ed));
  const hari = hariIni(f.sekarang ?? new Date());
  const sisaBisaDipakai = bulat(batches.filter((b) => (BATCH_TERSEDIA as readonly string[]).includes(b.status) && b.ed >= hari).reduce((t, b) => t + b.sisa, 0));
  return { obat: { nama: o.nama, isi: isiObat(o), satuan: o.satuanJual }, baris, batches, sisaBisaDipakai };
}
