import { db } from "../../../../../db";
import { buatCadangan } from "../../../../../server/ekspor/cadangan";
import { bungkus } from "../../../../../server/http";
import { bolehLihatRupiah } from "../../../../../server/redaksi";

/** GET /ekspor/cadangan: satu ZIP berisi CSV semua data yang boleh dilihat pembuatnya (data kesehatan dan rupiah mengikuti hak). Tercatat atas nama pembuat. */
export const GET = bungkus({}, async ({ sesi }) => {
  const h = await buatCadangan(db, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId, izin: sesi!.izin, bolehLihatRupiah: bolehLihatRupiah(sesi!) }, new Date());
  return new Response(new Uint8Array(h.zip), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${h.nama}"`, "Cache-Control": "no-store" } });
});
