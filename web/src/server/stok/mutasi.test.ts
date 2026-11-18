import { drizzle } from "drizzle-orm/postgres-js";
import { eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { batch, obat } from "../../db/schema/obat";
import { catatanAktivitas } from "../../db/schema/audit";
import { GalatSedia } from "../galat";
import { bacaStokObat } from "./baca";
import { catatMutasi, perbaruiStatusBatch } from "./mutasi";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-02T03:00:00Z");
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, klinikId: string) => Promise<void>) {
  const klinikId = crypto.randomUUID();
  await tdb.transaction(async (tx) => {
    await fn(tx as unknown as Tx, klinikId);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
async function siapkan(tx: Tx, klinikId: string, ed: string) {
  const [o] = await tx.insert(obat).values({ klinikId, nama: "Paracetamol", golonganObat: "bebas", satuanJual: "tablet" }).returning();
  const [b] = await tx.insert(batch).values({ klinikId, obatId: o.id, noBatch: "B1", ed, hargaBeli: 500 }).returning();
  return { o, b };
}
const mut = (klinikId: string, batchId: string, jenis: "masuk" | "keluar_resep", jumlah: number) =>
  ({ klinikId, batchId, jenis, jumlah, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });

describe("mutasi stok", () => {
  it("stok_adalah_jumlah_mutasi", () => dalamTx(async (tx, k) => {
    const { b } = await siapkan(tx, k, "2027-06-01");
    await catatMutasi(tx, mut(k, b.id, "masuk", 100));
    await catatMutasi(tx, mut(k, b.id, "keluar_resep", -30));
    const [s] = await bacaStokObat(k, SEKARANG, tx);
    expect(s.stok).toBe(70);
    expect(s.harian).toBeCloseTo(30 / 90);
  }));

  it("stok_mengabaikan_batch_kedaluwarsa", () => dalamTx(async (tx, k) => {
    const { b } = await siapkan(tx, k, "2026-11-01");
    await catatMutasi(tx, mut(k, b.id, "masuk", 50));
    await perbaruiStatusBatch(tx, k, SEKARANG);
    const [{ status }] = await tx.select().from(batch).where(eq(batch.id, b.id));
    expect(status).toBe("KEDALUWARSA");
    const [s] = await bacaStokObat(k, SEKARANG, tx);
    expect(s.stok).toBe(0);
    expect(s.edTerdekatHari).toBeNull();
  }));

  it("batch_lewat_ed_tercatat_terpisah_dan_bisa_dicari_lewat_nomor", () => dalamTx(async (tx, k) => {
    const { b } = await siapkan(tx, k, "2026-11-01");
    await catatMutasi(tx, mut(k, b.id, "masuk", 50));
    const [sebelumSapu] = await bacaStokObat(k, SEKARANG, tx); // sapuan harian belum jalan: status masih SIAP_PAKAI
    await perbaruiStatusBatch(tx, k, SEKARANG);
    const [sesudahSapu] = await bacaStokObat(k, SEKARANG, tx);
    for (const s of [sebelumSapu, sesudahSapu]) expect(s).toMatchObject({ stok: 0, lewatEd: 50, noBatches: ["B1"] });
  }));

  it("keluar_melebihi_stok_ditolak", () => dalamTx(async (tx, k) => {
    const { b } = await siapkan(tx, k, "2027-06-01");
    await catatMutasi(tx, mut(k, b.id, "masuk", 70));
    const n = async () => Number((await tx.execute(sql`select count(*) c from mutasi_stok where batch_id = ${b.id}`))[0].c);
    await expect(catatMutasi(tx, mut(k, b.id, "keluar_resep", -80))).rejects.toMatchObject({ kode: "STOK_TIDAK_CUKUP", status: 422 });
    await expect(catatMutasi(tx, mut(k, b.id, "keluar_resep", -80))).rejects.toBeInstanceOf(GalatSedia);
    expect(await n()).toBe(1);
  }));

  it("mutasi_menulis_catatan", () => dalamTx(async (tx, k) => {
    const { b } = await siapkan(tx, k, "2027-06-01");
    await catatMutasi(tx, mut(k, b.id, "masuk", 10));
    const rows = await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k));
    expect(rows).toHaveLength(1);
    expect(rows[0].jenis).toBe("Penerimaan");
  }));

  it("habis_pada_nol", () => dalamTx(async (tx, k) => {
    const { b } = await siapkan(tx, k, "2027-06-01");
    await catatMutasi(tx, mut(k, b.id, "masuk", 5));
    await catatMutasi(tx, mut(k, b.id, "keluar_resep", -5));
    const [{ status }] = await tx.select().from(batch).where(eq(batch.id, b.id));
    expect(status).toBe("HABIS");
  }));

  it("sweep_mencatat_perubahan_status_saja", () => dalamTx(async (tx, k) => {
    const { o, b } = await siapkan(tx, k, "2026-11-01");
    const [b2] = await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "B2", ed: "2026-10-01" }).returning();
    await catatMutasi(tx, mut(k, b.id, "masuk", 5));
    await catatMutasi(tx, mut(k, b2.id, "masuk", 5));
    const hitung = async () => (await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k))).length;
    const awal = await hitung();
    await perbaruiStatusBatch(tx, k, SEKARANG);
    expect(await hitung()).toBe(awal + 2);
    const [row] = await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.jenis, "Status batch")).limit(1);
    expect(row.penggunaId).toBeNull();
    await perbaruiStatusBatch(tx, k, SEKARANG);
    expect(await hitung()).toBe(awal + 2);
    const [{ version }] = await tx.select().from(batch).where(eq(batch.id, b.id));
    expect(version).toBe(2);
  }));

  it.each([
    ["nol", "masuk", 0], ["masuk_negatif", "masuk", -1], ["keluar_positif", "keluar_resep", 1],
  ] as const)("jumlah_tidak_sah_%s", (_n, jenis, jumlah) => dalamTx(async (tx, k) => {
    const { b } = await siapkan(tx, k, "2027-06-01");
    await expect(catatMutasi(tx, mut(k, b.id, jenis, jumlah))).rejects.toMatchObject({ kode: "JUMLAH_TIDAK_SAH", status: 422 });
  }));
});

describe("batch yang tidak bisa dipakai", () => {
  const setStatus = (tx: Tx, id: string, status: "KARANTINA" | "DITAHAN" | "KEDALUWARSA") =>
    tx.update(batch).set({ status }).where(eq(batch.id, id));

  it("ed_kemarin_dengan_status_tersimpan_siap_pakai_tidak_dihitung", () => dalamTx(async (tx, k) => {
    const { o, b } = await siapkan(tx, k, "2026-11-01"); // yesterday (Jakarta) vs SEKARANG = 2 Nov
    await catatMutasi(tx, mut(k, b.id, "masuk", 50));
    const [b2] = await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "B2", ed: "2026-12-01" }).returning();
    await catatMutasi(tx, mut(k, b2.id, "masuk", 7));
    const [{ status }] = await tx.select().from(batch).where(eq(batch.id, b.id));
    expect(status).toBe("SIAP_PAKAI"); // sweep has not run
    const [s] = await bacaStokObat(k, SEKARANG, tx);
    expect(s.stok).toBe(7);
    expect(s.edTerdekatHari).toBe(29);
    expect(s.batches.map((x) => x.id)).toEqual([b2.id]);
  }));

  it.each([["KARANTINA", "Karantina"], ["DITAHAN", "Ditahan"], ["KEDALUWARSA", "Kedaluwarsa"]] as const)(
    "keluar_dari_batch_%s_ditolak", (status, kata) => dalamTx(async (tx, k) => {
      const { b } = await siapkan(tx, k, "2027-06-01");
      await catatMutasi(tx, mut(k, b.id, "masuk", 10));
      await setStatus(tx, b.id, status);
      await expect(catatMutasi(tx, mut(k, b.id, "keluar_resep", -1)))
        .rejects.toMatchObject({ kode: "BATCH_TIDAK_BISA_DIPAKAI", status: 422, message: `Batch ini tidak bisa dipakai karena ${kata}.` });
      await expect(catatMutasi(tx, { ...mut(k, b.id, "keluar_resep", -1), jenis: "keluar_ruang" })).rejects.toMatchObject({ kode: "BATCH_TIDAK_BISA_DIPAKAI" });
    }));

  it("jenis_yang_sah_pada_batch_tertahan_lolos_dan_status_tetap", () => dalamTx(async (tx, k) => {
    const { b } = await siapkan(tx, k, "2027-06-01");
    await catatMutasi(tx, mut(k, b.id, "masuk", 10));
    await setStatus(tx, b.id, "KARANTINA");
    for (const jenis of ["karantina", "retur_pbf", "penyesuaian", "pemusnahan"] as const) {
      await catatMutasi(tx, { ...mut(k, b.id, "keluar_resep", -2), jenis });
    }
    await catatMutasi(tx, mut(k, b.id, "masuk", 1)); // increases are never blocked
    await catatMutasi(tx, { ...mut(k, b.id, "keluar_resep", -3), jenis: "pemusnahan" }); // down to 0
    const [{ status }] = await tx.select().from(batch).where(eq(batch.id, b.id));
    expect(status).toBe("KARANTINA"); // reaching 0 does not turn it HABIS
  }));

  it("nol_menjadi_habis_hanya_dari_status_tersedia", () => dalamTx(async (tx, k) => {
    const { o, b } = await siapkan(tx, k, "2027-06-01");
    await catatMutasi(tx, mut(k, b.id, "masuk", 4));
    await tx.update(batch).set({ status: "PERLU_DIPAKAI_DULU" }).where(eq(batch.id, b.id));
    await catatMutasi(tx, mut(k, b.id, "keluar_resep", -4));
    expect((await tx.select().from(batch).where(eq(batch.id, b.id)))[0].status).toBe("HABIS");
    await catatMutasi(tx, mut(k, b.id, "masuk", 3)); // new stock revives it
    expect((await tx.select().from(batch).where(eq(batch.id, b.id)))[0].status).toBe("SIAP_PAKAI");
    void o;
  }));
});
