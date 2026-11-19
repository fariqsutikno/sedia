import { GalatSedia } from "../../../../../../../../server/galat";
import { bacaJson, bungkus, json } from "../../../../../../../../server/http";
import { ubahSurat } from "../../../../../../../../server/mahasiswi/suratRiwayat";
import { UUID } from "../../../../../../../../server/pemeriksaan/uuid";
import { galatIsianBody, keWire } from "../../../../../../../../lib/mahasiswi/wire";

const BODY_MAKS_BYTE = 8_000;

/** POST /mahasiswi/{nomor}/kunjungan/{id}/surat `{aksi: "batal"|"revisi", alasan}`: perawat saja (izin pasien: kerjakan). */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const b = (await bacaJson(req, BODY_MAKS_BYTE)) as { aksi?: unknown; alasan?: unknown };
  if ((b?.aksi !== "batal" && b?.aksi !== "revisi") || typeof b.alasan !== "string" || !UUID.test(params.id)) throw new GalatSedia("DATA_TIDAK_SAH");
  const hasil = await ubahSurat(sesi!, params.nomor ?? "", params.id, b.aksi, b.alasan);
  return "galat" in hasil ? json(galatIsianBody(hasil.galat), { status: 422 }) : json(keWire(hasil));
});
