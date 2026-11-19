import { db } from "../../../../../../../db";
import { bungkus, json } from "../../../../../../../server/http";
import { bacaIsiLaci } from "../../../../../../../server/katalog/profilLaci";
import { keWire } from "../../../../../../../lib/mahasiswi/wire";

/** GET /katalog/profil/{obat|penyakit|pemasok}/{id}: isi laci profil bersama. Hak stok-lihat, klinik dari sesi. */
export const GET = bungkus({}, async ({ sesi, params }) => json(keWire(await bacaIsiLaci(db, sesi!, params.jenis ?? "", params.id ?? "", new Date()))));
