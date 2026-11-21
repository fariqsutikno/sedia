// Panggilan layar ke API baca label kemasan (foto diperkecil di browser, dibaca ✦ di server). Tidak ada yang disimpan di sini.
import { tokenCsrf } from "./kirim";
import type { Hasil } from "./notaApi";

export const SISI_MAKS_FOTO_LABEL_PX = 1568;
const KUALITAS_JPEG_LABEL = 0.85;
const PESAN_FOTO_TAK_TERBACA = "Foto belum bisa dibuka. Ambil ulang fotonya.";
const PESAN_GAGAL_BACA = "Label belum bisa dibaca. Isi manual.";

export type BacaanLabel = {
  noBatch: string; ed: string | null; namaDiLabel: string;
  obatCocok: { id: string; nama: string } | null; barcode: string | null; catatan: string[];
};

type BacaanLabelWire = { no_batch: string; ed: string | null; nama_di_label: string; obat_cocok: BacaanLabel["obatCocok"]; barcode: string | null; catatan: string[] };

/** Sisi terpanjang foto dibatasi agar unggahan kecil dan ✦ cukup tajam; hasilnya JPEG. */
export async function perkecilFoto(file: File): Promise<Blob> {
  const gambar = await createImageBitmap(file);
  const skala = Math.min(1, SISI_MAKS_FOTO_LABEL_PX / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  kanvas.getContext("2d")!.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  gambar.close();
  return new Promise((selesai, gagal) => kanvas.toBlob((b) => (b ? selesai(b) : gagal(new Error(PESAN_FOTO_TAK_TERBACA))), "image/jpeg", KUALITAS_JPEG_LABEL));
}

export async function bacaFotoLabel(foto: Blob, obatId: string | null): Promise<Hasil<BacaanLabel>> {
  const form = new FormData();
  form.append("foto", foto, "label.jpg");
  if (obatId) form.append("obat_id", obatId);
  try {
    const r = await fetch("/api/v1/stok/label", { method: "POST", headers: { "X-CSRF-Token": tokenCsrf() }, body: form });
    const badan = await r.json().catch(() => null);
    const pesanServer: string | undefined = badan?.error?.pesan;
    if (!r.ok) return { ok: false, pesan: pesanServer ? `${pesanServer} Isi manual.` : PESAN_GAGAL_BACA };
    const w = badan as BacaanLabelWire;
    return { ok: true, isi: { noBatch: w.no_batch, ed: w.ed, namaDiLabel: w.nama_di_label, obatCocok: w.obat_cocok, barcode: w.barcode, catatan: w.catatan } };
  } catch { return { ok: false, pesan: PESAN_GAGAL_BACA }; }
}
