import type Anthropic from "@anthropic-ai/sdk";
import { normalkanBarcode } from "../../lib/barcode";
import { edDariTeks } from "../../lib/impor/bidang";
import { kunciBacaFoto } from "../konfigurasi";
import { GalatSedia } from "../galat";
import {
  ALASAN_BACA_NONAKTIF, MODEL_BACA_NOTA, buatPemanggil, gagal, gambarBase64, bacaNotaTersedia,
  type FotoUntukBaca, type PanggilModel,
} from "./bacaNota";

/**
 * Batas layanan luar: membaca foto label kemasan obat lewat model visi yang sama dengan nota.
 * Yang dikirim hanya foto dan petunjuk baku; tidak ada id klinik, data pasien, atau pengguna. Foto tidak disimpan.
 */
export const bacaLabelTersedia = bacaNotaTersedia;
export type { FotoUntukBaca, PanggilModel };

export type LabelDibaca = { nama: string; noBatch: string; /** yyyy-mm-dd; null bila tak terbaca */ ed: string | null; barcode: string };

const MAKS_TOKEN_KELUARAN = 1024;
const PESAN_ISI_MANUAL = "Label belum bisa dibaca. Isi manual.";
const PESAN_TIDAK_PAHAM = "Hasil baca label tidak bisa dipahami. Coba foto ulang. Isi manual.";

const SKEMA_LABEL = {
  type: "object",
  properties: {
    nama: { type: "string", description: "Nama obat + kekuatan seperti tercetak; kosong bila tak terbaca" },
    no_batch: { type: "string", description: "Teks setelah Batch/Lot/No. Bets/BN; kosong bila tak ada" },
    ed: { type: "string", description: "Tanggal kedaluwarsa persis seperti tercetak (mis. 12/2027, DEC 27, 2027-12-31); kosong bila tak ada" },
    barcode: { type: "string", description: "Angka di bawah barcode bila terbaca; kosong bila tidak" },
  },
  required: ["nama", "no_batch", "ed", "barcode"],
  additionalProperties: false,
} as const;

const PETUNJUK = [
  "Kamu membaca foto label kemasan obat (strip, dus, botol, atau etiket resep) di Indonesia.",
  "Salin hanya yang tercetak: nama obat dengan kekuatannya, nomor batch, tanggal kedaluwarsa, dan angka barcode.",
  "Jangan menebak dan jangan menghitung tanggal: kosongkan bidang yang tidak terbaca.",
  "Abaikan nama pasien, aturan pakai, nama dokter, dan nama apotek bila label resep; ambil data obatnya saja.",
].join(" ");

const teksAtauKosong = (nilai: unknown) => (typeof nilai === "string" ? nilai.trim() : "");

function bacaJawaban(jawaban: Anthropic.Message): LabelDibaca {
  if (jawaban.stop_reason === "refusal") throw gagal("Foto ini tidak bisa dibaca otomatis. Isi manual.");
  if (jawaban.stop_reason === "max_tokens") throw gagal(PESAN_ISI_MANUAL);
  const teks = jawaban.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text;
  let mentah: unknown;
  try { mentah = JSON.parse(teks ?? ""); } catch { throw gagal(PESAN_TIDAK_PAHAM); }
  if (typeof mentah !== "object" || mentah === null || Array.isArray(mentah)) throw gagal(PESAN_TIDAK_PAHAM);
  const m = mentah as Record<string, unknown>;
  return {
    nama: teksAtauKosong(m.nama),
    noBatch: teksAtauKosong(m.no_batch),
    ed: edDariTeks(teksAtauKosong(m.ed)),
    barcode: normalkanBarcode(teksAtauKosong(m.barcode)) ?? "",
  };
}

/** Membaca satu foto label. `panggil` bisa diganti di tes; bawaannya model sungguhan (butuh ANTHROPIC_API_KEY). */
export async function bacaLabelObat(foto: FotoUntukBaca, panggil?: PanggilModel): Promise<LabelDibaca> {
  if (!panggil && !kunciBacaFoto()) throw gagal(ALASAN_BACA_NONAKTIF);
  const kirim = panggil ?? buatPemanggil();
  try {
    return bacaJawaban(await kirim({
      model: MODEL_BACA_NOTA, max_tokens: MAKS_TOKEN_KELUARAN,
      system: PETUNJUK,
      output_config: { effort: "low", format: { type: "json_schema", schema: SKEMA_LABEL } },
      messages: [{ role: "user", content: [
        { type: "image", source: gambarBase64(foto) },
        { type: "text", text: "Baca label obat ini." },
      ] }],
    }));
  } catch (e) {
    if (e instanceof GalatSedia) throw e;
    throw gagal("Foto belum bisa dibaca. Periksa internet lalu coba lagi. Isi manual.");
  }
}
