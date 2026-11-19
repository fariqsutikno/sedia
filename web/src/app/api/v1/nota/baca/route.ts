import { db } from "../../../../../db";
import { bacaFotoUntukNota } from "../../../../../server/belanja/bacaFotoNota";
import { Masukan } from "../../../../../server/belanja/masukan";
import { GalatSedia } from "../../../../../server/galat";
import { bacaJson, bungkus, json, wajibIzin } from "../../../../../server/http";
import { bacaNotaTersedia } from "../../../../../server/layananLuar/bacaNota";
import { keWire } from "../../../../../server/belanja/wire";

const MAKS_BADAN_BYTE = 4096;

/** POST /nota/baca {berkas_id, foto_kunci}: ✦ baca foto yang sudah diunggah, mengembalikan usulan isian (manusia yang memeriksa). */
export const POST = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "persetujuan_pesanan", "kerjakan");
  const m = Masukan.dari(await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined));
  const status = bacaNotaTersedia();
  if (!status.siap) throw new GalatSedia("BACA_FOTO_GAGAL", { pesan: status.alasan });
  return json(keWire(await bacaFotoUntukNota(db, sesi!.klinikId, m.uuid("berkas_id"), m.teks("foto_kunci"))));
});
