import { db } from "../../../../../db";
import { bungkus, json, wajibIzin } from "../../../../../server/http";
import { jumlahMenunggu } from "../../../../../server/kios/kios";

export const GET = bungkus({}, async ({ sesi }) => {
  wajibIzin(sesi, "pemeriksaan", "lihat");
  return json({ menunggu: await jumlahMenunggu(db, sesi!.klinikId, new Date()) });
});
