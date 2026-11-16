import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { GalatSedia } from "../../../../../../server/galat";
import { IMPOR_BODY_MAKS_BYTE } from "../../../../../../lib/mahasiswi/impor";
import { terapkanImpor, type Keputusan } from "../../../../../../server/mahasiswi/impor";
import { keWire } from "../../../../../../lib/mahasiswi/wire";

export const POST = bungkus({}, async ({ req, sesi }) => {
  const b = (await bacaJson(req, IMPOR_BODY_MAKS_BYTE)) as { csv?: unknown; pemetaan?: unknown; keputusan?: unknown };
  const k = b?.keputusan && typeof b.keputusan === "object" ? (b.keputusan as Record<string, unknown>) : {};
  if (typeof b?.csv !== "string" || !Array.isArray(b.pemetaan) || b.pemetaan.some((x) => typeof x !== "string")
    || Object.values(k).some((v) => v !== "file" && v !== "sedia")) throw new GalatSedia("DATA_TIDAK_SAH");
  return json(keWire(await terapkanImpor(sesi!, b.csv, b.pemetaan as string[], k as Keputusan, new Date())));
});
