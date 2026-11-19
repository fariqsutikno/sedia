import { db } from "../../../../../../db";
import { IMPOR_BODY_MAKS_BYTE } from "../../../../../../lib/mahasiswi/impor";
import { keWire } from "../../../../../../lib/mahasiswi/wire";
import { GalatSedia } from "../../../../../../server/galat";
import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { JENIS_IMPOR_BARU, pratinjauImporBaru, terapkanImporBaru, type KeputusanImpor } from "../../../../../../server/impor/impor";

/** POST /impor/{stok|katalog|pemasok}/{pratinjau|terapkan}. Impor pasien tetap di /mahasiswi/impor (hak data pasien). */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const jenis = JENIS_IMPOR_BARU.find((j) => j === params.jenis);
  if (!jenis || (params.aksi !== "pratinjau" && params.aksi !== "terapkan")) throw new GalatSedia("TIDAK_DITEMUKAN");
  const b = (await bacaJson(req, IMPOR_BODY_MAKS_BYTE)) as { csv?: unknown; pemetaan?: unknown; keputusan?: unknown };
  const k = b?.keputusan && typeof b.keputusan === "object" ? (b.keputusan as Record<string, unknown>) : {};
  if (typeof b?.csv !== "string" || !Array.isArray(b.pemetaan) || b.pemetaan.some((x) => typeof x !== "string")
    || Object.values(k).some((v) => v !== "file" && v !== "sedia")) throw new GalatSedia("DATA_TIDAK_SAH");
  const s = { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId, izin: sesi!.izin };
  return json(keWire(params.aksi === "pratinjau"
    ? await pratinjauImporBaru(db, s, jenis, b.csv, b.pemetaan as string[], new Date())
    : await terapkanImporBaru(db, s, jenis, b.csv, b.pemetaan as string[], k as KeputusanImpor, new Date())));
});
