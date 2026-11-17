import { db } from "../../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { kerjakanKatalog } from "../../../../../../server/katalog/ubah";

const MAKS_BADAN_BYTE = 8_192;

/** POST /katalog/{obat|pemasok}/{tambah|ubah|arsip|pulihkan}: hak stok-kerjakan; mengembalikan id item. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const { id } = await kerjakanKatalog(db, sesi!, params.jenis ?? "", params.aksi ?? "", badan);
  return json({ id });
});
