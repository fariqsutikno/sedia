import { drizzle } from "drizzle-orm/postgres-js";
import { eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { batch, obat } from "../../db/schema/obat";
import { catatMutasi } from "./mutasi";

// Two real pooled connections, so this test cannot run inside one rolled-back transaction. mutasi_stok and
// catatan_aktivitas are append-only (trigger), so its rows are NOT cleaned up: they stay in sedia_test, scoped to a
// unique klinik_id created here, and never collide with other tests.
const a = postgres(DATABASE_URL_TEST, { max: 1, onnotice: () => {} });
const b = postgres(DATABASE_URL_TEST, { max: 1, onnotice: () => {} });
afterAll(async () => { await a.end(); await b.end(); });

it("dua_keluar_serentak_dari_batch_100: satu berhasil, satu STOK_TIDAK_CUKUP, sisa 40", async () => {
  const k = crypto.randomUUID();
  const da = drizzle(a), db2 = drizzle(b);
  await da.insert(klinik).values({ id: k, klinikId: k, nama: `uji-konkuren-${k}`, profilFasilitas: "klinik_pratama", modeData: "asli" });
  const [o] = await da.insert(obat).values({ klinikId: k, nama: "Paracetamol", golonganObat: "bebas", satuanJual: "tablet" }).returning();
  const [bt] = await da.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "B1", ed: "2099-01-01" }).returning();
  const m = (jenis: "masuk" | "keluar_resep", jumlah: number) =>
    ({ klinikId: k, batchId: bt.id, jenis, jumlah, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
  await da.transaction((tx) => catatMutasi(tx as unknown as Tx, m("masuk", 100)));

  const [r1, r2] = await Promise.allSettled([
    da.transaction((tx) => catatMutasi(tx as unknown as Tx, m("keluar_resep", -60))),
    db2.transaction((tx) => catatMutasi(tx as unknown as Tx, m("keluar_resep", -60))),
  ]);
  const hasil = [r1, r2];
  expect(hasil.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const gagal = hasil.filter((r): r is PromiseRejectedResult => r.status === "rejected");
  expect(gagal).toHaveLength(1);
  expect(gagal[0].reason).toMatchObject({ kode: "STOK_TIDAK_CUKUP" });
  const [{ s }] = await da.execute<{ s: string }>(sql`select sum(jumlah) as s from mutasi_stok where batch_id = ${bt.id}`);
  expect(Number(s)).toBe(40);
  expect((await da.select().from(batch).where(eq(batch.id, bt.id)))[0].status).toBe("SIAP_PAKAI");
});
