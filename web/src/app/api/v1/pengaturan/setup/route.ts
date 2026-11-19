import { db } from "../../../../../db";
import { bungkus, json } from "../../../../../server/http";
import { tandaiSetupSelesai } from "../../../../../server/pengaturan/setup";

/** POST /pengaturan/setup: menandai Setup awal selesai (hanya mencatat; status langkah dihitung dari data). */
export const POST = bungkus({}, async ({ sesi }) => {
  await tandaiSetupSelesai(db, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId }, new Date());
  return json({ ok: true });
});
