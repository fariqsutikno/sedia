import { db } from "../../../../../db";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus, json } from "../../../../../server/http";
import { bolehMengubah } from "../../../../../server/pengaturan/simpan";
import { tandaiSetupSelesai } from "../../../../../server/pengaturan/setup";

/** POST /pengaturan/setup: menandai Setup awal selesai (hanya mencatat; status langkah dihitung dari data). */
export const POST = bungkus({}, async ({ sesi }) => {
  if (!bolehMengubah(sesi!.izin, "keuangan") && !bolehMengubah(sesi!.izin, "perawat")) throw new GalatSedia("TIDAK_ADA_IZIN"); // hanya pemilik bagian pengaturan
  await tandaiSetupSelesai(db, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId }, new Date());
  return json({ ok: true });
});
