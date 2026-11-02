import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { seed } from "../../db/seed";
import { batch } from "../../db/schema/obat";
import { sapuSemuaKlinik } from "./sapu";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
class Rollback extends Error {}

it("sapu_semua_klinik: menandai KEDALUWARSA", async () => {
  const sekarang = new Date("2026-11-02T03:00:00Z");
  await tdb.transaction(async (tx) => {
    const { klinikId } = await seed(tx as unknown as Tx, sekarang);
    const [b] = await tx.select().from(batch).where(eq(batch.klinikId, klinikId)).limit(1);
    await tx.update(batch).set({ ed: "2026-11-01", status: "SIAP_PAKAI" }).where(eq(batch.id, b.id));
    await sapuSemuaKlinik(sekarang, tx as unknown as typeof tdb);
    expect((await tx.select().from(batch).where(eq(batch.id, b.id)))[0].status).toBe("KEDALUWARSA");
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
});
