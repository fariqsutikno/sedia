import { db } from "../../../../../../db";
import { GalatSedia } from "../../../../../../server/galat";
import { bungkus, json, wajibIzin } from "../../../../../../server/http";
import { tautanKabariWali } from "../../../../../../server/pemeriksaan/kabari";
import { UUID } from "../../../../../../server/pemeriksaan/uuid";

/** POST /pemeriksaan/kabari/{kunjungan_id}: tautan WhatsApp ke wali. POST karena mencatat aktivitas. */
export const POST = bungkus({}, async ({ sesi, params }) => {
  wajibIzin(sesi, "pemeriksaan", "kerjakan");
  if (!UUID.test(params.id)) throw new GalatSedia("TIDAK_DITEMUKAN");
  const h = await db.transaction((tx) => tautanKabariWali(tx as never, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId }, params.id));
  return json({ tautan: h.tautan, wali: h.wali });
});
