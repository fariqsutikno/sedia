import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { seed } from "../../db/seed";
import { bacaStokObat, BATCH_TERSEDIA } from "./baca";
import { kartuStok } from "./kartu";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-02T03:00:00Z");
class Rollback extends Error {}
async function dalamSeed(fn: (tx: Tx, k: string) => Promise<void>) {
  await tdb.transaction(async (tx) => {
    const { klinikId } = await seed(tx as unknown as Tx, SEKARANG);
    await fn(tx as unknown as Tx, klinikId);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const tersedia = (s: string) => (BATCH_TERSEDIA as readonly string[]).includes(s);

describe("kartuStok", () => {
  it("kartu_rekonsiliasi (AC-ST-2)", () => dalamSeed(async (tx, k) => {
    for (const s of await bacaStokObat(k, SEKARANG, tx)) {
      const kartu = await kartuStok(k, s.obatId, { sekarang: SEKARANG }, tx);
      let prev = 0;
      for (const r of kartu.baris) {
        expect(r.sisa, s.nama).toBeCloseTo(prev + r.masuk - r.keluar, 2);
        prev = r.sisa;
      }
      // The card shows ALL batches; stok(obat) counts only available ones.
      const tidakTersedia = kartu.batches.filter((b) => !tersedia(b.status)).reduce((t, b) => t + b.sisa, 0);
      expect(prev - tidakTersedia, s.nama).toBeCloseTo(s.stok, 2);
      expect(kartu.sisaBisaDipakai, s.nama).toBeCloseTo(s.stok, 2);
    }
  }));

  it("keterangan_filter_batch_dan_tak_ditemukan", () => dalamSeed(async (tx, k) => {
    const amx = (await bacaStokObat(k, SEKARANG, tx)).find((s) => s.nama === "Amoksisilin 500 mg")!;
    const semua = await kartuStok(k, amx.obatId, {}, tx);
    expect(semua.baris.some((r) => r.keterangan === "Data contoh · batch RIW-amx")).toBe(true);
    expect(semua.baris.at(-1)!.tanggal >= semua.baris[0].tanggal).toBe(true);
    const riw = semua.batches.find((b) => b.noBatch === "RIW-amx")!;
    const satu = await kartuStok(k, amx.obatId, { batchId: riw.id }, tx);
    expect(satu.baris.length).toBeLessThan(semua.baris.length);
    expect(satu.baris.every((r) => r.keterangan.endsWith("RIW-amx"))).toBe(true);
    expect(satu.baris.at(-1)!.sisa).toBeCloseTo(riw.sisa, 2);
    await expect(kartuStok(k, crypto.randomUUID(), {}, tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN", status: 404 });
  }));
});
