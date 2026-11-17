import { db } from "../../../../../db";
import { bungkus, json, wajibIzin } from "../../../../../server/http";
import { bacaLayar } from "../../../../../server/kios/layar";

/** GET /antrean/layar: isi Layar TV (hanya nomor). */
export const GET = bungkus({}, async ({ sesi }) => {
  wajibIzin(sesi, "pemeriksaan", "lihat");
  return json({ layar: await bacaLayar(db, sesi!.klinikId, new Date()) });
});
