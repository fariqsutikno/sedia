import { db } from "../../../../../../db";
import { catatAktivitas } from "../../../../../../server/audit/catat";
import { GalatSedia } from "../../../../../../server/galat";
import { bungkus, json, wajibIzin } from "../../../../../../server/http";
import { bacaSurat } from "../../../../../../server/pemeriksaan/surat";
import { UUID } from "../../../../../../server/pemeriksaan/uuid";

/** GET /pemeriksaan/surat/{kunjungan_id}: isi surat yang sudah terbit (cetak ulang). Perawat saja; pembukaan dicatat (data kesehatan, UU PDP). */
export const GET = bungkus({}, async ({ req, sesi, params }) => {
  wajibIzin(sesi, "pemeriksaan", "lihat");
  if (!UUID.test(params.id)) throw new GalatSedia("TIDAK_DITEMUKAN");
  const asal = process.env.SEDIA_ORIGIN ?? new URL(req.url).origin;
  const surat = await db.transaction(async (tx) => {
    const s = await bacaSurat(tx as never, sesi!.klinikId, params.id, asal);
    if (s) await catatAktivitas(tx as never, { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId, jenis: "Kunjungan", objekJenis: "kunjungan", objekId: params.id, apa: `Surat ${s.nomor} dibuka`, isiKlinis: true });
    return s;
  });
  if (!surat) throw new GalatSedia("TIDAK_DITEMUKAN");
  return json({ surat });
});
