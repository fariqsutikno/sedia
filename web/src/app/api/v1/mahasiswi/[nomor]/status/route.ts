import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { GalatSedia } from "../../../../../../server/galat";
import { ubahStatus, type StatusPasien } from "../../../../../../server/mahasiswi/ubah";
import { galatIsianBody } from "../../../../../../lib/mahasiswi/wire";

const BODY_MAKS_BYTE = 8_000;

export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const b = (await bacaJson(req, BODY_MAKS_BYTE)) as { status?: unknown; alasan?: unknown };
  if (typeof b?.status !== "string" || typeof b.alasan !== "string") throw new GalatSedia("DATA_TIDAK_SAH");
  const hasil = await ubahStatus(sesi!, params.nomor ?? "", b.status as StatusPasien, b.alasan, new Date());
  return "galat" in hasil ? json(galatIsianBody(hasil.galat), { status: 422 }) : json(hasil);
});
