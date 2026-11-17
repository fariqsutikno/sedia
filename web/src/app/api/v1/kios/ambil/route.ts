import { db } from "../../../../../db";
import { Masukan } from "../../../../../server/belanja/masukan";
import { bacaJson, bungkus, json, wajibIzin } from "../../../../../server/http";
import { ambilDiKios } from "../../../../../server/kios/kios";

const MAKS_BADAN_BYTE = 1_024;

/** POST /kios/ambil {pasien_id, keperluan, pengambil_id?}: nomor antrean (nomor lama bila sudah punya). */
export const POST = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "pemeriksaan", "kerjakan");
  const m = Masukan.dari(await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined));
  const nomor = await db.transaction((tx) => ambilDiKios(tx as never, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId }, {
    pasienId: m.uuid("pasien_id"), keperluan: m.teks("keperluan", { kosong: true }), pengambilId: m.uuidOpsional("pengambil_id"),
  }, new Date()));
  return json({ nomor });
});
