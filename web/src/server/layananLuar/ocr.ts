import { konfigurasiOcr } from "../konfigurasi";

/**
 * Batas layanan luar: OCR foto di worker Python (RapidOCR, gratis). Yang dikirim hanya byte foto; yang kembali baris teks mentah,
 * kolom dipisah " | ". Foto tidak disimpan worker. Menyusun baris jadi isian dikerjakan pemanggil.
 */
const BATAS_WAKTU_MS = 30_000; // CPU kecil + model dimuat pada panggilan pertama

export type FotoUntukBaca = { isi: Uint8Array; jenis: "image/jpeg" | "image/png" | "image/webp" };
export type BacaTeksFoto = (foto: FotoUntukBaca) => Promise<string[]>;

export const ocrTersedia = (): boolean => konfigurasiOcr() !== null;

export const bacaTeksFoto: BacaTeksFoto = async (foto) => {
  const k = konfigurasiOcr();
  if (!k) throw new Error("OCR belum dikonfigurasi.");
  const res = await fetch(`${k.url}/ocr`, {
    method: "POST", signal: AbortSignal.timeout(BATAS_WAKTU_MS), body: Buffer.from(foto.isi),
    headers: { "content-type": foto.jenis, "x-sedia-token": k.token },
  });
  if (!res.ok) throw new Error(`OCR menjawab ${res.status}`);
  const { baris } = (await res.json()) as { baris?: unknown };
  if (!Array.isArray(baris) || !baris.every((b) => typeof b === "string")) throw new Error("Jawaban OCR tidak dikenal");
  return baris;
};
