import { simpanFotoNota, MAKS_BYTE_FOTO } from "../../../../../server/belanja/fotoNota";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus, json, wajibIzin } from "../../../../../server/http";

const BYTE_BUNGKUS_FORM = 65_536; // batas kasar bagian multipart selain isi foto

/** POST /nota/foto (multipart, bidang `foto`): menyimpan foto nota dan mengembalikan kuncinya untuk Catat nota. */
export const POST = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "persetujuan_pesanan", "kerjakan");
  const panjang = Number(req.headers.get("content-length"));
  if (!Number.isFinite(panjang) || panjang <= 0 || panjang > MAKS_BYTE_FOTO + BYTE_BUNGKUS_FORM) {
    throw new GalatSedia("BELANJA_TIDAK_SAH", { pesan: "Foto terlalu besar atau tidak terkirim utuh. Ambil ulang dengan ukuran lebih kecil." });
  }
  const form = await req.formData().catch(() => null);
  const foto = form?.get("foto");
  if (!(foto instanceof File)) throw new GalatSedia("DATA_TIDAK_SAH");
  const { kunci } = await simpanFotoNota(sesi!.klinikId, new Uint8Array(await foto.arrayBuffer()));
  return json({ kunci });
});
