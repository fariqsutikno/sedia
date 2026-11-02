import { bungkus, json, wajibIzin } from "../../../../server/http";
import { redaksiRupiah } from "../../../../server/redaksi";
import { daftarStok, paramStok, tanpaBatch } from "../../../../server/stok/daftar";
import { stokKeWire } from "../../../../server/stok/wire";

export const GET = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "stok", "lihat");
  const u = new URL(req.url).searchParams;
  const rows = await daftarStok(sesi!.klinikId, paramStok((k) => u.get(k) ?? undefined, true), new Date());
  return json({ data: rows.map((r) => redaksiRupiah(sesi!, stokKeWire(tanpaBatch(r)), ["nilai_berisiko"])), next_cursor: null });
});
