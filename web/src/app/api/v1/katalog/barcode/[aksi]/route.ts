import { db } from "../../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { kerjakanBarcode } from "../../../../../../server/katalog/barcode";

const MAKS_BADAN_BYTE = 1_024;

/** POST /katalog/barcode/{tambah|hapus}: hak stok-kerjakan; badan {obat_id, kode}; mengembalikan kode bentuk simpan. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const { kode } = await kerjakanBarcode(db, sesi!, params.aksi ?? "", badan);
  return json({ kode });
});
