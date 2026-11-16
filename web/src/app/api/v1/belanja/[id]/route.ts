import { db } from "../../../../../db";
import { detailBerkas } from "../../../../../server/belanja/baca";
import { wajibLihatBelanja } from "../../../../../server/belanja/giliran";
import { keWire } from "../../../../../server/belanja/wire";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus, json } from "../../../../../server/http";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const GET = bungkus({}, async ({ sesi, params }) => {
  wajibLihatBelanja(sesi);
  const id = params.id ?? "";
  if (!UUID.test(id)) throw new GalatSedia("TIDAK_DITEMUKAN");
  const d = await detailBerkas(db, sesi.klinikId, id);
  if (!d) throw new GalatSedia("TIDAK_DITEMUKAN");
  return json(keWire(d));
});
