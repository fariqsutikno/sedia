import { GalatSedia } from "../../../../../../../../server/galat";
import { bacaJson, bungkus, json } from "../../../../../../../../server/http";
import { simpanKoreksi } from "../../../../../../../../server/mahasiswi/koreksi";
import { UUID } from "../../../../../../../../server/pemeriksaan/uuid";
import { galatIsianBody } from "../../../../../../../../lib/mahasiswi/wire";

const BODY_MAKS_BYTE = 8_000;

/** POST /mahasiswi/{nomor}/kunjungan/{id}/koreksi `{kode_penyakit, obat, hasil, alasan}`: perawat saja. Hanya catatan klinis; stok dan biaya tidak berubah. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const b = (await bacaJson(req, BODY_MAKS_BYTE)) as { kode_penyakit?: unknown; obat?: unknown; hasil?: unknown; alasan?: unknown } | null;
  if (typeof b?.kode_penyakit !== "string" || typeof b.obat !== "string" || typeof b.hasil !== "string" || typeof b.alasan !== "string" || !UUID.test(params.id)) throw new GalatSedia("DATA_TIDAK_SAH");
  const r = await simpanKoreksi(sesi!, params.nomor ?? "", params.id, { kodePenyakit: b.kode_penyakit, obat: b.obat, hasil: b.hasil, alasan: b.alasan });
  return "galat" in r ? json(galatIsianBody(r.galat), { status: 422 }) : json(r);
});
