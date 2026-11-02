import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { seed } from "../../db/seed";
import { batch } from "../../db/schema/obat";
import { sapuBilaHariBerganti } from "./sapu";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
class Rollback extends Error {}

it("sapu_harian: menandai KEDALUWARSA sekali per hari Jakarta", async () => {
  const sekarang = new Date("2026-11-02T03:00:00Z");
  await tdb.transaction(async (tx) => {
    const { klinikId } = await seed(tx as unknown as Tx, sekarang);
    const [b] = await tx.select().from(batch).where(eq(batch.klinikId, klinikId)).limit(1);
    await tx.update(batch).set({ ed: "2026-11-01", status: "SIAP_PAKAI" }).where(eq(batch.id, b.id));
    expect(await sapuBilaHariBerganti(sekarang, tx as unknown as typeof tdb)).toBe(true);
    expect((await tx.select().from(batch).where(eq(batch.id, b.id)))[0].status).toBe("KEDALUWARSA");
    expect(await sapuBilaHariBerganti(new Date("2026-11-02T10:00:00Z"), tx as unknown as typeof tdb)).toBe(false); // same Jakarta day
    expect(await sapuBilaHariBerganti(new Date("2026-11-02T18:00:00Z"), tx as unknown as typeof tdb)).toBe(true); // 3 Nov 01:00 WIB
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
});
