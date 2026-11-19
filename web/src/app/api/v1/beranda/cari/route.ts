import { db } from "../../../../../db";
import { cariKeuangan } from "../../../../../server/beranda/cari";
import { bungkus, json } from "../../../../../server/http";

/** GET /beranda/cari?q=: pengajuan/nota dan tempat beli untuk kotak cari Beranda Keuangan. Hak dicek per jenis hasil. */
export const GET = bungkus({}, async ({ req, sesi }) => {
  const kata = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (!sesi || kata.length < 2) return json({ nota: [], pemasok: [] });
  return json(await cariKeuangan(db, sesi, kata));
});
