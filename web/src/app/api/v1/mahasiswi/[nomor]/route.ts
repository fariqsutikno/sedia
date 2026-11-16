import { bacaJson, bungkus, json } from "../../../../../server/http";
import { GalatSedia } from "../../../../../server/galat";
import { masukanBlok } from "../../../../../server/mahasiswi/masukan";
import { bacaProfil } from "../../../../../server/mahasiswi/profil";
import { ubahBlok } from "../../../../../server/mahasiswi/ubah";
import { dariWire, galatIsianBody, keWire } from "../../../../../lib/mahasiswi/wire";
import type { Blok } from "../../../../../lib/mahasiswi/validasi";

const BODY_MAKS_BYTE = 64_000;
const BLOK: readonly string[] = ["diri", "kesehatan", "wali"];

/** Profil menurut hak sesi: tanpa izin `pasien`, bagian `klinis` tidak ada sama sekali. */
export const GET = bungkus({}, async ({ sesi, params }) => json(keWire(await bacaProfil(sesi!, params.nomor ?? ""))));

export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const b = dariWire(await bacaJson(req, BODY_MAKS_BYTE)) as { blok?: string; nilai?: unknown };
  if (!b.blok || !BLOK.includes(b.blok)) throw new GalatSedia("DATA_TIDAK_SAH");
  const hasil = await ubahBlok(sesi!, params.nomor ?? "", b.blok as Blok, masukanBlok(b.blok as Blok, b.nilai), new Date());
  return "galat" in hasil ? json(galatIsianBody(hasil.galat), { status: 422 }) : json(hasil);
});
