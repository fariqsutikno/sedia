import { batasiPendaftaran } from "../../../../../server/landing/batasLaju";
import { catatPendaftar, periksaPendaftar } from "../../../../../server/landing/daftarTunggu";
import { bacaJson, bungkus, json } from "../../../../../server/http";

const MAKS_BYTE = 4096;

/** Publik: daftar tunggu dari landing. Tidak mengembalikan data pendaftar lain. */
export const POST = bungkus({ publik: true }, async ({ req, ip }) => {
  batasiPendaftaran(ip);
  const { baru } = await catatPendaftar(periksaPendaftar(await bacaJson(req, MAKS_BYTE)));
  return json({ ok: true, baru }, { status: baru ? 201 : 200 });
});
