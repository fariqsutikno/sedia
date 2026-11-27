import { MAKS_BYTE_FOTO } from "../../../../../lib/aturanFotoNota";
import { cariNimDiTeks } from "../../../../../lib/mahasiswi/identitas";
import { jenisDariIsi } from "../../../../../server/belanja/fotoNota";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus, json, wajibIzin } from "../../../../../server/http";
import { bacaTeksFoto, ocrTersedia } from "../../../../../server/layananLuar/ocr";

const PESAN_TAK_BISA = "Angka di KTM belum bisa dibaca dari kamera. Ketik NIM.";

/**
 * POST /ktm/baca (badan = satu bingkai JPEG dari kamera): cadangan saat kamera tak menemukan barcode/QR di KTM.
 * OCR di worker, lalu hanya NIM yang dikembalikan (null bila tak ada). Bingkai tidak disimpan; pencarian orangnya tetap lewat /kios/cari yang dibatasi lajunya.
 */
export const POST = bungkus({}, async ({ req, sesi }) => {
  wajibIzin(sesi, "pemeriksaan", "kerjakan");
  if (!ocrTersedia()) throw new GalatSedia("BACA_FOTO_GAGAL", { pesan: PESAN_TAK_BISA });
  const panjang = Number(req.headers.get("content-length"));
  if (!Number.isFinite(panjang) || panjang <= 0 || panjang > MAKS_BYTE_FOTO) throw new GalatSedia("DATA_TIDAK_SAH");
  const isi = new Uint8Array(await req.arrayBuffer());
  if (jenisDariIsi(isi) !== "image/jpeg") throw new GalatSedia("DATA_TIDAK_SAH");
  const baris = await bacaTeksFoto({ isi, jenis: "image/jpeg" }).catch(() => { throw new GalatSedia("BACA_FOTO_GAGAL", { pesan: PESAN_TAK_BISA }); });
  return json({ nim: cariNimDiTeks(baris.join("\n")) });
});
