import { db } from "../../../../../db";
import { gantiSandiSendiri } from "../../../../../server/auth/gantiSandi";
import { Masukan } from "../../../../../server/belanja/masukan";
import { bacaJson, bungkus, json } from "../../../../../server/http";

const MAKS_BADAN_BYTE = 2048;

/** POST /me/sandi: pemilik akun mengganti kata sandinya sendiri. Satu-satunya aksi yang boleh dipakai akun bersandi sementara selain keluar. */
export const POST = bungkus({ tanpaGantiSandi: true }, async ({ req, sesi }) => {
  const m = Masukan.dari(await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined));
  await gantiSandiSendiri(db, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId, sesiId: sesi!.sesiId }, m.mentah("sandi_lama"), m.mentah("sandi_baru"));
  return json({ ok: true });
});
