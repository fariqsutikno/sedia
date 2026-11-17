import { db } from "../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../server/http";
import { simpanBagian } from "../../../../../server/pengaturan/simpan";

const MAKS_BADAN_BYTE = 32_768;

/** POST /pengaturan/{bagian}: pemilik bagian saja; nilai sama tidak menulis (berubah=false). */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const berubah = await simpanBagian(db, sesi!, params.bagian ?? "", badan, new Date());
  return json({ berubah });
});
