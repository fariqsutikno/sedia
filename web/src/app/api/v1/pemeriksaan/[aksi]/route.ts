import { db } from "../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../server/http";
import { kerjakanAksiPemeriksaan } from "../../../../../server/pemeriksaan/aksi";

const MAKS_BADAN_BYTE = 65_536;

/** POST /pemeriksaan/{daftar|panggil|lewati|jeda|batal|selesai}: hak dan transaksi ada di kerjakanAksiPemeriksaan. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const h = await kerjakanAksiPemeriksaan(db, sesi!, params.aksi ?? "", badan, new Date());
  return json({ antrean_id: h.antreanId, nomor: h.nomor });
});
