import { db } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { perbaruiStatusBatch } from "./mutasi";

/** Runs the batch status sweep (KEDALUWARSA / PERLU_DIPAKAI_DULU) for every clinic, one transaction per clinic. */
export async function sapuSemuaKlinik(sekarang: Date, conn: typeof db = db): Promise<void> {
  const semua = await conn.select({ id: klinik.id }).from(klinik);
  for (const { id } of semua) await conn.transaction((tx) => perbaruiStatusBatch(tx, id, sekarang));
}
