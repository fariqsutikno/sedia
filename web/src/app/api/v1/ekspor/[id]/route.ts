import { db } from "../../../../../db";
import { keCsv } from "../../../../../lib/rumus/laporan";
import { levelCukup } from "../../../../../server/auth/izin";
import { bangunEkspor, cariDataset, catatEksporData, namaBerkas } from "../../../../../server/ekspor/ekspor";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus } from "../../../../../server/http";
import { bolehLihatRupiah } from "../../../../../server/redaksi";

/**
 * GET /ekspor/{id}: CSV dibuat di server. Data kesehatan hanya untuk pemegang hak mengerjakan data pasien; belanja hanya untuk yang boleh
 * melihat rupiah; kolom harga dibuang bagi yang tidak boleh. Setiap unduhan tercatat atas nama pengguna.
 */
export const GET = bungkus({}, async ({ sesi, params }) => {
  const d = cariDataset(params.id ?? "");
  if (!d) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(sesi!.izin.laporan, "lihat")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const rupiah = bolehLihatRupiah(sesi!);
  if ((d.kesehatan && !levelCukup(sesi!.izin.pasien, "kerjakan")) || (d.uang && !rupiah)) throw new GalatSedia("TIDAK_ADA_IZIN");
  const sekarang = new Date();
  const berkas = await db.transaction(async (tx) => {
    const b = await bangunEkspor(tx as never, sesi!.klinikId, d.id, rupiah);
    await catatEksporData(tx as never, sesi!.klinikId, sesi!.penggunaId, d, b.baris.length);
    return b;
  });
  return new Response(keCsv(berkas.kepala, berkas.baris), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${namaBerkas(d, sekarang)}"`, "Cache-Control": "no-store" } });
});
