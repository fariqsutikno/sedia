import { bungkus, json, wajibIzin } from "../../../../server/http";
import { daftarStok, paramStok, tanpaBatch } from "../../../../server/stok/daftar";

export const GET = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "stok", "lihat");
  const u = new URL(req.url).searchParams;
  const rows = await daftarStok(sesi!.klinikId, paramStok((k) => u.get(k) ?? undefined, true), new Date());
  // Infinity is not JSON: null = "no usage, never runs out".
  return json({ data: rows.map(tanpaBatch).map(({ hariCukup, ...r }) => ({ ...r, hariCukup: Number.isFinite(hariCukup) ? hariCukup : null })), next_cursor: null });
});
