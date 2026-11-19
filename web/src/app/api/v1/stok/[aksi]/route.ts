import { db } from "../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../server/http";
import { kerjakanAksiStok } from "../../../../../server/stok/aksiStok";

const MAKS_BADAN_BYTE = 4096;

/** POST /stok/{ajukan|putuskan|karantina|kembalikan}: hak dan transaksi ada di kerjakanAksiStok. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const h = await kerjakanAksiStok(db, sesi!, params.aksi ?? "", badan, new Date());
  return json({ id: h.id, status: h.status });
});
