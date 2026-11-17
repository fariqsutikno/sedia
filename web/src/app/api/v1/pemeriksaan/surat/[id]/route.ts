import { db } from "../../../../../../db";
import { GalatSedia } from "../../../../../../server/galat";
import { bungkus, json, wajibIzin } from "../../../../../../server/http";
import { bacaSurat } from "../../../../../../server/pemeriksaan/surat";

/** GET /pemeriksaan/surat/{kunjungan_id}: isi surat yang sudah terbit (cetak ulang). Perawat saja. */
export const GET = bungkus({}, async ({ req, sesi, params }) => {
  wajibIzin(sesi, "pemeriksaan", "lihat");
  const asal = process.env.SEDIA_ORIGIN ?? new URL(req.url).origin;
  const surat = await bacaSurat(db, sesi!.klinikId, params.id, asal);
  if (!surat) throw new GalatSedia("TIDAK_DITEMUKAN");
  return json({ surat });
});
