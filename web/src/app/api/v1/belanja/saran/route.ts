import { db } from "../../../../../db";
import { levelCukup } from "../../../../../server/auth/izin";
import { saranBelanja } from "../../../../../server/belanja/saran";
import { keWire } from "../../../../../server/belanja/wire";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus, json } from "../../../../../server/http";

export const GET = bungkus({}, async ({ sesi }) => {
  if (!sesi || !levelCukup(sesi.izin.pesanan, "kerjakan")) throw new GalatSedia("TIDAK_ADA_IZIN");
  return json(keWire({ saran: await saranBelanja(db, sesi.klinikId, new Date()) }));
});
