import { GalatSedia } from "../galat";
import { bacaTeksFoto, ocrTersedia, type BacaTeksFoto, type FotoUntukBaca } from "./ocr";
import { jawabJson, modelTeksTersedia, type PanggilTeks } from "./modelTeks";

/**
 * Batas layanan luar: membaca foto nota = OCR di worker (ocr.ts) lalu model teks menyusun barisnya (modelTeks.ts).
 * Yang dikirim ke model teks hanya teks hasil OCR dan nama obat katalog pengajuan; tidak ada data pasien atau pengguna.
 */
const MAKS_TOKEN_KELUARAN = 4000; // termasuk token berpikir model

export const ALASAN_BACA_NONAKTIF = "Butuh layanan baca foto (worker OCR) dan model teks yang belum diisi. Isi nota manual.";
const PESAN_ISI_MANUAL = "Nota belum bisa dibaca. Periksa layanan baca foto lalu coba lagi, atau isi nota manual.";
const PESAN_TIDAK_PAHAM = "Hasil baca tidak bisa dipahami. Coba foto ulang atau isi manual.";

export type NotaDibaca = { tempat: string; baris: { nama: string; jumlah: number; harga: number }[] };
export type { FotoUntukBaca };
export type DependensiBaca = { ocr?: BacaTeksFoto; model?: PanggilTeks };

export const bacaNotaTersedia = (): { siap: true } | { siap: false; alasan: string } =>
  ocrTersedia() && modelTeksTersedia() ? { siap: true } : { siap: false, alasan: ALASAN_BACA_NONAKTIF };

const PETUNJUK = [
  "Kamu menyusun teks hasil OCR foto nota pembelian obat dari apotek atau PBF di Indonesia.",
  "Tiap baris teks adalah satu baris di nota; kolom dalam satu baris dipisah ' | '. Spasi antar kata bisa hilang dan huruf bisa salah baca (0/O, 1/l).",
  'Jawab hanya JSON {"tempat": string, "baris": [{"nama": string, "jumlah": integer, "harga": integer}]}.',
  "tempat = nama toko/apotek/PBF di kop, kosong bila tidak ada. Tiap baris obat: nama obat dengan kekuatannya, jumlah, harga satuan (rupiah, bilangan bulat tanpa pemisah).",
  "Bila nota hanya memuat total baris, bagi dengan jumlah untuk harga satuan. Jangan menebak: isi 0 untuk angka yang tidak terbaca.",
  "Abaikan alamat, nama pembeli, pajak, total keseluruhan, dan baris yang bukan obat.",
].join(" ");

export const gagal = (pesan: string) => new GalatSedia("BACA_FOTO_GAGAL", { pesan });
const bulatPositif = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);

function susunNota(mentah: unknown): NotaDibaca {
  const m = mentah as { tempat?: unknown; baris?: unknown };
  if (!Array.isArray(m?.baris)) throw gagal(PESAN_TIDAK_PAHAM);
  return {
    tempat: typeof m.tempat === "string" ? m.tempat.trim() : "",
    baris: m.baris.flatMap((b: { nama?: unknown; jumlah?: unknown; harga?: unknown }) =>
      typeof b?.nama === "string" && b.nama.trim() ? [{ nama: b.nama.trim(), jumlah: bulatPositif(b.jumlah), harga: bulatPositif(b.harga) }] : []),
  };
}

/** Membaca satu foto nota. `dep` bisa diganti di tes; bawaannya OCR worker dan model teks sungguhan. */
export async function bacaNota(foto: FotoUntukBaca, namaObatKatalog: string[], dep: DependensiBaca = {}): Promise<NotaDibaca> {
  if (!dep.ocr && !dep.model && !bacaNotaTersedia().siap) throw gagal(ALASAN_BACA_NONAKTIF);
  try {
    const baris = await (dep.ocr ?? bacaTeksFoto)(foto);
    if (!baris.length) throw gagal("Tidak ada tulisan yang terbaca di foto. Foto ulang lebih dekat dan terang, atau isi nota manual.");
    const petunjukObat = namaObatKatalog.length ? `Obat di pengajuan ini (hanya petunjuk ejaan, tetap tulis seperti di nota): ${namaObatKatalog.join("; ")}.\n` : "";
    return susunNota(await jawabJson({ petunjuk: PETUNJUK, teks: `${petunjukObat}Teks OCR nota:\n${baris.join("\n")}`, maksToken: MAKS_TOKEN_KELUARAN }, dep.model));
  } catch (e) {
    throw e instanceof GalatSedia ? e : gagal(PESAN_ISI_MANUAL);
  }
}
