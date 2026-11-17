import { db } from "../../../../../db";
import { bungkus, json, wajibIzin } from "../../../../../server/http";
import { putarStatusUkk } from "../../../../../server/beranda/status";

/** POST /beranda/status: memutar status UKK. Hak yang sama dengan mengerjakan pemeriksaan. */
export const POST = bungkus({}, async ({ sesi }) => {
  wajibIzin(sesi, "pemeriksaan", "kerjakan");
  const status = await db.transaction((tx) => putarStatusUkk(tx as never, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId }));
  return json({ status });
});
