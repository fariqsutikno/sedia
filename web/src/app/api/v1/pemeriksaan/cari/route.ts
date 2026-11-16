import { db } from "../../../../../db";
import { bungkus, json, wajibIzin } from "../../../../../server/http";
import { cariOrang } from "../../../../../server/pemeriksaan/halaman";

const MAKS_KATA_CARI = 60;

export const GET = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "pemeriksaan", "lihat");
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, MAKS_KATA_CARI);
  return json({ hasil: await cariOrang(db, sesi!.klinikId, q, new Date()) });
});
