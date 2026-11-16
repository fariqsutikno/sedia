import { db } from "../../../../../../db";
import { kerjakanAksi } from "../../../../../../server/belanja/aksi";
import { keWire } from "../../../../../../server/belanja/wire";
import { bacaJson, bungkus, json } from "../../../../../../server/http";

const MAKS_BADAN_BYTE = 65_536;

/** POST /belanja/{id|baru}/{aksi}: semua langkah berkas lewat satu pintu (hak, PIN, transaksi ada di kerjakanAksi). */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const hasil = await kerjakanAksi(db, sesi!, params.aksi ?? "", params.id ?? "", badan, new Date());
  return json(keWire({ berkasId: hasil.id, tahap: hasil.tahap, sudahAda: hasil.sudahAda }));
});
