import { db } from "../../../../../db";
import { aturPinPertama } from "../../../../../server/auth/pin";
import { Masukan } from "../../../../../server/belanja/masukan";
import { bacaJson, bungkus, json } from "../../../../../server/http";

const MAKS_BADAN_BYTE = 1024;

/** POST /me/pin: pengguna yang belum punya PIN menetapkannya sendiri (kata sandi akun sebagai bukti). */
export const POST = bungkus({}, async ({ req, sesi }) => {
  const m = Masukan.dari(await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined));
  await aturPinPertama(db, sesi!.klinikId, sesi!.penggunaId, m.mentah("sandi"), m.mentah("pin"), new Date());
  return json({ ok: true });
});
