import { and, eq, inArray, sql } from "drizzle-orm";
import type { Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { hariKeEd, risikoEd } from "../../lib/rumus/stok";
import { catatAktivitas, type JenisAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { BATCH_TERSEDIA, harianPerObat } from "./baca";

type JenisMutasi = typeof mutasiStok.$inferInsert["jenis"];

// [ASUMSI] Q32: pemusnahan and keluar_ruang have no §7.6 jenis; two are added.
const JENIS_AKTIVITAS: Record<JenisMutasi, JenisAktivitas> = {
  masuk: "Penerimaan", keluar_resep: "Penyerahan obat", keluar_ruang: "Keluar ruang periksa",
  retur_pasien: "Retur", retur_pbf: "Retur", karantina: "Karantina", pemusnahan: "Pemusnahan",
  penyesuaian: "Stok opname",
};

/** Batches that may not be drawn down (status words as the UI shows them)... */
const STATUS_TERTAHAN: Record<string, string> = { KARANTINA: "Karantina", DITAHAN: "Ditahan", KEDALUWARSA: "Kedaluwarsa" };
/** ...except by the movements that legitimately act on them. */
const JENIS_PADA_TERTAHAN: JenisMutasi[] = ["karantina", "pemusnahan", "retur_pbf", "penyesuaian"];

const LABEL: Record<string, string> = { SIAP_PAKAI: "Siap pakai", PERLU_DIPAKAI_DULU: "Perlu dipakai dulu", KEDALUWARSA: "Kedaluwarsa" };

/** `jumlah` is signed (keluar = negative). Writes one mutasi_stok row and one catatan_aktivitas row. */
export async function catatMutasi(tx: Tx, m: {
  klinikId: string; batchId: string; jenis: JenisMutasi; jumlah: number;
  dokumenJenis: string; dokumenId: string; olehId: string | null;
}): Promise<void> {
  const ok = m.jenis === "penyesuaian" ? m.jumlah !== 0
    : ["masuk", "retur_pasien"].includes(m.jenis) ? m.jumlah > 0 : m.jumlah < 0;
  if (!ok) throw new GalatSedia("JUMLAH_TIDAK_SAH");
  const [b] = await tx
    .select({ status: batch.status, noBatch: batch.noBatch, nama: obat.nama, satuan: obat.satuanJual })
    .from(batch).innerJoin(obat, eq(obat.id, batch.obatId))
    .where(and(eq(batch.id, m.batchId), eq(batch.klinikId, m.klinikId)))
    .for("update", { of: batch });
  if (!b) throw new Error(`batch ${m.batchId} tidak ditemukan`);
  if (m.jumlah < 0 && STATUS_TERTAHAN[b.status] && !JENIS_PADA_TERTAHAN.includes(m.jenis)) {
    throw new GalatSedia("BATCH_TIDAK_BISA_DIPAKAI", { status: STATUS_TERTAHAN[b.status] });
  }
  const [{ s }] = await tx.select({ s: sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)` })
    .from(mutasiStok).where(eq(mutasiStok.batchId, m.batchId));
  const sebelum = Number(s);
  const sesudah = Math.round((sebelum + m.jumlah) * 100) / 100;
  if (sesudah < 0) throw new GalatSedia("STOK_TIDAK_CUKUP", { obat: b.nama, n: sebelum, satuan: b.satuan });

  await tx.insert(mutasiStok).values({
    klinikId: m.klinikId, batchId: m.batchId, jenis: m.jenis, jumlah: String(m.jumlah),
    dokumenJenis: m.dokumenJenis, dokumenId: m.dokumenId, createdBy: m.olehId,
  });
  // Reaching 0 empties only a usable batch; KARANTINA / DITAHAN / KEDALUWARSA keep their status. New stock revives a HABIS batch.
  const tersedia = (BATCH_TERSEDIA as readonly string[]).includes(b.status);
  if ((sesudah === 0 && tersedia) || (b.status === "HABIS" && sesudah > 0)) {
    await tx.update(batch).set({ status: sesudah === 0 ? "HABIS" : "SIAP_PAKAI", updatedBy: m.olehId, updatedAt: sql`now()`, version: sql`${batch.version} + 1` })
      .where(eq(batch.id, m.batchId));
  }
  await catatAktivitas(tx, {
    klinikId: m.klinikId, penggunaId: m.olehId, jenis: JENIS_AKTIVITAS[m.jenis], objekJenis: "batch", objekId: m.batchId,
    apa: `${b.nama} batch ${b.noBatch}: ${m.jumlah > 0 ? "+" : ""}${m.jumlah} ${b.satuan} (${m.jenis})`,
    sebelum: { stok: sebelum }, sesudah: { stok: sesudah },
  });
}

/** KEDALUWARSA when past ED; else PERLU_DIPAKAI_DULU / SIAP_PAKAI from risikoEd. Other statuses untouched. */
export async function perbaruiStatusBatch(tx: Tx, klinikId: string, sekarang: Date): Promise<void> {
  const rows = await tx.select({
    id: batch.id, obatId: batch.obatId, ed: batch.ed, status: batch.status, hargaBeli: batch.hargaBeli,
    noBatch: batch.noBatch, nama: obat.nama,
    jumlah: sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)`,
  }).from(batch).innerJoin(obat, eq(obat.id, batch.obatId))
    .leftJoin(mutasiStok, eq(mutasiStok.batchId, batch.id))
    .where(and(eq(batch.klinikId, klinikId), inArray(batch.status, [...BATCH_TERSEDIA])))
    .groupBy(batch.id, obat.nama);
  const harian = await harianPerObat(tx, klinikId, sekarang);
  const baru = new Map<string, typeof rows[number]["status"]>();
  const hidup = new Map<string, { id: string; ed: string; jumlah: number; hargaBeli: number }[]>();
  for (const r of rows) {
    if (hariKeEd(r.ed, sekarang) < 0) { baru.set(r.id, "KEDALUWARSA"); continue; }
    const l = hidup.get(r.obatId) ?? [];
    l.push({ id: r.id, ed: r.ed, jumlah: Number(r.jumlah), hargaBeli: r.hargaBeli ?? 0 });
    hidup.set(r.obatId, l);
  }
  for (const [obatId, bs] of hidup) {
    const h = harian.get(obatId) ?? 0;
    const r = risikoEd(bs, h, sekarang);
    // jarang: no usage worth planning around, so nothing is "perlu dipakai dulu"
    for (const b of bs) baru.set(b.id, !r.jarang && r.perBatch[b.id] > 0 ? "PERLU_DIPAKAI_DULU" : "SIAP_PAKAI");
  }
  for (const r of rows) {
    const s = baru.get(r.id);
    if (s && s !== r.status) {
      await tx.update(batch).set({ status: s, updatedAt: sql`now()`, version: sql`${batch.version} + 1` }).where(eq(batch.id, r.id));
      await catatAktivitas(tx, {
        klinikId, penggunaId: null, jenis: "Status batch", objekJenis: "batch", objekId: r.id,
        apa: `Batch ${r.noBatch} ${r.nama}: ${LABEL[r.status]} → ${LABEL[s]}`,
        sebelum: { status: r.status }, sesudah: { status: s },
      });
    }
  }
}
