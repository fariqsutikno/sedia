import { db } from "../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../server/http";
import { kerjakanAksiUang } from "../../../../../server/uang/aksi";

const MAKS_BADAN_BYTE = 16_384;

/** POST /anggaran/{atur|cair|lpj}: hak, PIN, dan transaksi ada di kerjakanAksiUang. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  await kerjakanAksiUang(db, sesi!, params.aksi ?? "", badan, new Date());
  return json({ ok: true });
});
