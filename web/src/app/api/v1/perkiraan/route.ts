import { GalatSedia } from "../../../../server/galat";
import { bungkus, json, wajibIzin } from "../../../../server/http";
import { bacaPerkiraan } from "../../../../server/perkiraan/baca";
import { perkiraanKeWire } from "../../../../server/perkiraan/wire";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const GET = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "stok", "lihat");
  const id = new URL(req.url).searchParams.get("kelompok_id");
  if (id !== null && !UUID.test(id)) throw new GalatSedia("TIDAK_DITEMUKAN");
  return json(perkiraanKeWire(await bacaPerkiraan(sesi!.klinikId, id ?? undefined)));
});
