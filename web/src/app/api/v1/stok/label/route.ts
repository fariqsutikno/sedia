import { db } from "../../../../../db";
import { MAKS_BYTE_FOTO } from "../../../../../lib/aturanFotoNota";
import { keWire } from "../../../../../server/belanja/wire";
import { jenisDariIsi } from "../../../../../server/belanja/fotoNota";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus, json, wajibIzin } from "../../../../../server/http";
import { bacaLabelTersedia } from "../../../../../server/layananLuar/bacaLabelObat";
import { bacaLabelUntukTerima } from "../../../../../server/stok/bacaLabel";

const BYTE_BUNGKUS_FORM = 65_536; // batas kasar bagian multipart selain isi foto

/** POST /stok/label (multipart `foto`, opsional `obat_id`): ✦ baca foto label kemasan, mengembalikan usulan isian Terima. Foto tidak disimpan. */
export const POST = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "terima", "kerjakan");
  const status = bacaLabelTersedia();
  if (!status.siap) throw new GalatSedia("BACA_FOTO_GAGAL", { pesan: status.alasan });
  const panjang = Number(req.headers.get("content-length"));
  if (!Number.isFinite(panjang) || panjang <= 0 || panjang > MAKS_BYTE_FOTO + BYTE_BUNGKUS_FORM) {
    throw new GalatSedia("BELANJA_TIDAK_SAH", { pesan: "Foto terlalu besar atau tidak terkirim utuh. Ambil ulang dengan ukuran lebih kecil." });
  }
  const form = await req.formData().catch(() => null);
  const berkas = form?.get("foto");
  if (!(berkas instanceof File)) throw new GalatSedia("DATA_TIDAK_SAH");
  const isi = new Uint8Array(await berkas.arrayBuffer());
  const jenis = jenisDariIsi(isi);
  if (!jenis || isi.length > MAKS_BYTE_FOTO) {
    throw new GalatSedia("BELANJA_TIDAK_SAH", { pesan: "Berkas ini bukan foto JPEG, PNG, atau WebP yang cukup kecil. Ambil ulang foto label." });
  }
  const obatId = form?.get("obat_id");
  return json(keWire(await bacaLabelUntukTerima(db, sesi!.klinikId, { isi, jenis }, typeof obatId === "string" && obatId ? obatId : null)));
});
