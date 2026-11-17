import { db } from "../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../server/http";
import { kerjakanAksiOpname } from "../../../../../server/stok/aksiOpname";

const MAKS_BADAN_BYTE = 262_144; // ratusan batch dengan catatan

/** POST /opname/{ajukan|putuskan}: hak dan transaksi ada di kerjakanAksiOpname. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const h = await kerjakanAksiOpname(db, sesi!, params.aksi ?? "", badan, new Date());
  return json({ opname_id: h.id, status: h.status, selisih: h.selisih });
});
