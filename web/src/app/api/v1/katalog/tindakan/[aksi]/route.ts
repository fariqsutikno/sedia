import { db } from "../../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { kerjakanTindakan } from "../../../../../../server/katalog/ubahTindakan";

const MAKS_BADAN_BYTE = 2_048;

/** POST /katalog/tindakan/{tambah|ubah|arsip|pulihkan|geser}: hak stok-kerjakan; mengembalikan id tindakan. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const { id } = await kerjakanTindakan(db, sesi!, params.aksi ?? "", badan);
  return json({ id });
});
