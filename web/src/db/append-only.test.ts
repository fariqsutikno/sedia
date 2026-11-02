import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "./env";
import type { Tx } from ".";
import { batch, mutasiStok, obat } from "./schema/obat";
import { catatanAktivitas } from "./schema/audit";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

class Rollback extends Error {}
/** Each assertion gets its own rolled-back transaction: a failed statement aborts the one it runs in. */
async function dalamTx(fn: (tx: Tx, k: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (tx) => {
    const t = tx as unknown as Tx;
    const [o] = await t.insert(obat).values({ klinikId: k, nama: "X", golonganObat: "bebas", satuanJual: "tablet" }).returning();
    const [b] = await t.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "B", ed: "2027-01-01" }).returning();
    await t.insert(mutasiStok).values({ klinikId: k, batchId: b.id, jenis: "masuk", jumlah: "1" });
    await t.insert(catatanAktivitas).values({ klinikId: k, jenis: "Penerimaan", objekJenis: "batch", apa: "x" });
    await fn(t, k);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

describe("append-only (trigger)", () => {
  const kasus = [["mutasi_stok", "jumlah = 2"], ["catatan_aktivitas", "apa = 'ubah'"]] as const;
  for (const [tabel, set] of kasus) {
    it(`${tabel}_update_ditolak`, () => dalamTx(async (tx, k) => {
      await expect(tx.execute(sql.raw(`update ${tabel} set ${set} where klinik_id = '${k}'`))).rejects.toMatchObject({ cause: { message: expect.stringMatching(/append-only/) } });
    }));
    it(`${tabel}_delete_ditolak`, () => dalamTx(async (tx, k) => {
      await expect(tx.execute(sql.raw(`delete from ${tabel} where klinik_id = '${k}'`))).rejects.toMatchObject({ cause: { message: expect.stringMatching(/append-only/) } });
    }));
  }
});
