import { normalkanBarcode } from "../../lib/barcode";
import { edDariTeks } from "../../lib/impor/bidang";
import { GalatSedia } from "../galat";
import { ALASAN_BACA_NONAKTIF, bacaNotaTersedia, gagal, type DependensiBaca, type FotoUntukBaca } from "./bacaNota";
import { jawabJson } from "./modelTeks";
import { bacaTeksFoto } from "./ocr";

/**
 * Batas layanan luar: membaca foto label kemasan obat = OCR di worker lalu model teks memilah nama, batch, ED, barcode.
 * Yang dikirim hanya teks hasil OCR dan petunjuk baku; tidak ada id klinik, data pasien, atau pengguna. Foto tidak disimpan.
 */
export const bacaLabelTersedia = bacaNotaTersedia;
export type { FotoUntukBaca };

export type LabelDibaca = { nama: string; noBatch: string; /** yyyy-mm-dd; null bila tak terbaca */ ed: string | null; barcode: string };

const MAKS_TOKEN_KELUARAN = 2500; // termasuk token berpikir model
const PESAN_ISI_MANUAL = "Label belum bisa dibaca. Isi manual.";
const PESAN_TIDAK_PAHAM = "Hasil baca label tidak bisa dipahami. Coba foto ulang. Isi manual.";

const PETUNJUK = [
  "Kamu menyusun teks hasil OCR foto label kemasan obat (strip, dus, botol, atau etiket resep) di Indonesia.",
  "Tiap baris teks adalah satu baris di label; kolom dipisah ' | '. Spasi antar kata bisa hilang dan huruf bisa salah baca.",
  'Jawab hanya JSON {"nama": string, "no_batch": string, "ed": string, "barcode": string}.',
  "nama = nama obat dengan kekuatannya; no_batch = teks setelah Batch/Lot/No. Bets/BN; ed = tanggal kedaluwarsa persis seperti tercetak (mis. 12/2027, DEC 27, 2027-12-31); barcode = angka di bawah barcode.",
  "Jangan menebak dan jangan menghitung tanggal: isi string kosong untuk bidang yang tidak ada di teks.",
  "Abaikan nama pasien, aturan pakai, nama dokter, dan nama apotek bila label resep; ambil data obatnya saja.",
].join(" ");

const teksAtauKosong = (nilai: unknown) => (typeof nilai === "string" ? nilai.trim() : "");

function susunLabel(mentah: unknown): LabelDibaca {
  if (typeof mentah !== "object" || mentah === null || Array.isArray(mentah)) throw gagal(PESAN_TIDAK_PAHAM);
  const m = mentah as Record<string, unknown>;
  return {
    nama: teksAtauKosong(m.nama),
    noBatch: teksAtauKosong(m.no_batch),
    ed: edDariTeks(teksAtauKosong(m.ed)),
    barcode: normalkanBarcode(teksAtauKosong(m.barcode)) ?? "",
  };
}

/** Membaca satu foto label. `dep` bisa diganti di tes; bawaannya OCR worker dan model teks sungguhan. */
export async function bacaLabelObat(foto: FotoUntukBaca, dep: DependensiBaca = {}): Promise<LabelDibaca> {
  if (!dep.ocr && !dep.model && !bacaNotaTersedia().siap) throw gagal(ALASAN_BACA_NONAKTIF);
  try {
    const baris = await (dep.ocr ?? bacaTeksFoto)(foto);
    if (!baris.length) throw gagal("Tidak ada tulisan yang terbaca di label. Foto ulang lebih dekat dan terang. Isi manual.");
    return susunLabel(await jawabJson({ petunjuk: PETUNJUK, teks: `Teks OCR label:\n${baris.join("\n")}`, maksToken: MAKS_TOKEN_KELUARAN }, dep.model));
  } catch (e) {
    throw e instanceof GalatSedia ? e : gagal(PESAN_ISI_MANUAL);
  }
}
