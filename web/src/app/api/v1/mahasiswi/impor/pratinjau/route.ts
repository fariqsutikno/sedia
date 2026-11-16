import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { GalatSedia } from "../../../../../../server/galat";
import { IMPOR_BODY_MAKS_BYTE } from "../../../../../../lib/mahasiswi/impor";
import { pratinjauImpor } from "../../../../../../server/mahasiswi/impor";
import { keWire } from "../../../../../../lib/mahasiswi/wire";

export const POST = bungkus({}, async ({ req, sesi }) => {
  const b = (await bacaJson(req, IMPOR_BODY_MAKS_BYTE)) as { csv?: unknown; pemetaan?: unknown };
  if (typeof b?.csv !== "string" || !Array.isArray(b.pemetaan) || b.pemetaan.some((x) => typeof x !== "string")) throw new GalatSedia("DATA_TIDAK_SAH");
  return json(keWire(await pratinjauImpor(sesi!, b.csv, b.pemetaan as string[], new Date())));
});
