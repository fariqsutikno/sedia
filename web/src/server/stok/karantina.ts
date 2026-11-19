import { and, eq, sql } from "drizzle-orm";
import type { Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { MAKS_CATATAN, NAMA_ALASAN, type AlasanSelisih } from "../../lib/opname";
import { catatAktivitas } from "../audit/catat";
import type { Pelaku } from "../belanja/dasar";
import { GalatSedia } from "../galat";
import { BATCH_TERSEDIA } from "./baca";
import { perbaruiStatusBatch } from "./mutasi";

const tidakSah = (pesan: string) => new GalatSedia("PENGAJUAN_STOK_TIDAK_SAH", { pesan });

async function kunciBatch(tx: Tx, klinikId: string, batchId: string) {
  const [b] = await tx.select({ id: batch.id, status: batch.status, noBatch: batch.noBatch, nama: obat.nama, satuan: obat.satuanJual })
    .from(batch).innerJoin(obat, eq(obat.id, batch.obatId))
    .where(and(eq(batch.id, batchId), eq(batch.klinikId, klinikId))).for("update", { of: batch });
  if (!b) throw new GalatSedia("TIDAK_DITEMUKAN");
  const [{ s }] = await tx.select({ s: sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)` }).from(mutasiStok).where(eq(mutasiStok.batchId, batchId));
  return { ...b, sisa: Number(s) };
}

const setStatus = (tx: Tx, p: Pelaku, batchId: string, status: typeof batch.$inferSelect["status"]) =>
  tx.update(batch).set({ status, updatedBy: p.penggunaId, updatedAt: sql`now()`, version: sql`${batch.version} + 1` }).where(eq(batch.id, batchId));

/** Batch keluar dari stok tersedia dan daftar opname; isinya tetap tercatat dan bisa dikembalikan. Tidak menulis mutasi (stok fisik tidak berubah). */
export async function pindahKarantina(tx: Tx, p: Pelaku, m: { batchId: string; alasan: AlasanSelisih; catatan: string | null }): Promise<void> {
  if (m.catatan && m.catatan.length > MAKS_CATATAN) throw new GalatSedia("DATA_TIDAK_SAH");
  const b = await kunciBatch(tx, p.klinikId, m.batchId);
  if (b.status === "KARANTINA") throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  if (b.sisa <= 0) throw tidakSah("Batch ini sudah kosong, tidak perlu dikarantina.");
  await setStatus(tx, p, b.id, "KARANTINA");
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Karantina", objekJenis: "batch", objekId: b.id,
    apa: `${b.nama} batch ${b.noBatch} dipindah ke karantina (${b.sisa} ${b.satuan})`,
    alasan: m.catatan ? `${NAMA_ALASAN[m.alasan]}: ${m.catatan}` : NAMA_ALASAN[m.alasan], sebelum: { status: b.status }, sesudah: { status: "KARANTINA" },
  });
}

/** Mengembalikan batch ke stok. Status akhir dihitung ulang (kosong → HABIS; lewat ED → KEDALUWARSA). */
export async function kembalikanKarantina(tx: Tx, p: Pelaku, batchId: string, sekarang: Date): Promise<void> {
  const b = await kunciBatch(tx, p.klinikId, batchId);
  if (b.status !== "KARANTINA") throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  await setStatus(tx, p, b.id, b.sisa > 0 ? BATCH_TERSEDIA[0] : "HABIS");
  await perbaruiStatusBatch(tx, p.klinikId, sekarang);
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Karantina", objekJenis: "batch", objekId: b.id,
    apa: `${b.nama} batch ${b.noBatch} dikembalikan dari karantina`, sebelum: { status: "KARANTINA" }, sesudah: { status: b.sisa > 0 ? "dihitung ulang" : "HABIS" },
  });
}
