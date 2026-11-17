import { db } from "../../../../../db";
import type { Tx } from "../../../../../db";
import { Masukan } from "../../../../../server/belanja/masukan";
import { levelCukup } from "../../../../../server/auth/izin";
import { GalatSedia } from "../../../../../server/galat";
import { bacaJson, bungkus, json } from "../../../../../server/http";
import { adaPola, HASIL_TANDA, tandaiPola } from "../../../../../server/aktivitas/pola";

const MAKS_BADAN_BYTE = 4096;
const MAKS_KUNCI = 100;

/** POST /aktivitas/tandai: Keuangan (hak setujui selisih stok) menandai pola Wajar atau Sudah ditindak atas namanya. */
export const POST = bungkus({}, async ({ req, sesi }) => {
  if (!levelCukup(sesi!.izin.selisih_stok, "setujui")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined));
  const pola = m.teks("pola");
  const kunci = m.teks("kunci");
  if (!adaPola(pola) || kunci.length > MAKS_KUNCI) throw new GalatSedia("DATA_TIDAK_SAH");
  await db.transaction((trx) => tandaiPola(trx as unknown as Tx, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId }, { pola, kunci, hasil: m.pilihan("hasil", HASIL_TANDA) }, new Date()));
  return json({ ok: true });
});
