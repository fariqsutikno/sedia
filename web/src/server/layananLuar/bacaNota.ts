import Anthropic from "@anthropic-ai/sdk";
import { kunciBacaFoto } from "../konfigurasi";
import { GalatSedia } from "../galat";

/**
 * Batas layanan luar: membaca foto nota lewat model visi Claude. Di luar modul ini tidak ada yang tahu SDK atau modelnya.
 * Yang dikirim hanya foto nota dan nama obat katalog pengajuan; tidak ada data pasien atau pengguna.
 */
export const MODEL_BACA_NOTA = "claude-opus-5-5";
const MAKS_TOKEN_KELUARAN = 4096;
const BATAS_WAKTU_MS = 60_000;
const ULANG_MAKS = 1;

export const ALASAN_BACA_NONAKTIF = "Butuh internet dan kunci layanan baca foto belum diisi. Isi nota manual.";

export type NotaDibaca = { tempat: string; baris: { nama: string; jumlah: number; harga: number }[] };
export type FotoUntukBaca = { isi: Uint8Array; jenis: "image/jpeg" | "image/png" | "image/webp" };
export type PanggilModel = (permintaan: Anthropic.MessageCreateParamsNonStreaming) => Promise<Anthropic.Message>;

export const bacaNotaTersedia = (): { siap: true } | { siap: false; alasan: string } =>
  kunciBacaFoto() ? { siap: true } : { siap: false, alasan: ALASAN_BACA_NONAKTIF };

const SKEMA_NOTA = {
  type: "object",
  properties: {
    tempat: { type: "string", description: "Nama toko/apotek/PBF di kop nota; kosong bila tidak terbaca" },
    baris: {
      type: "array",
      items: {
        type: "object",
        properties: {
          nama: { type: "string", description: "Nama obat persis seperti tercetak di nota" },
          jumlah: { type: "integer", description: "Jumlah yang dibeli; 0 bila tidak terbaca" },
          harga: { type: "integer", description: "Harga satuan dalam rupiah tanpa pemisah; 0 bila tidak terbaca" },
        },
        required: ["nama", "jumlah", "harga"],
        additionalProperties: false,
      },
    },
  },
  required: ["tempat", "baris"],
  additionalProperties: false,
} as const;

const PETUNJUK = [
  "Kamu membaca foto nota pembelian obat dari apotek atau PBF di Indonesia.",
  "Salin apa yang tercetak: nama tempat, lalu tiap baris obat dengan nama, jumlah, dan harga satuan (rupiah, bilangan bulat).",
  "Bila nota hanya memuat total baris, bagi dengan jumlah untuk harga satuan. Jangan menebak: isi 0 untuk angka yang tidak terbaca dan kosongkan nama tempat bila tidak ada.",
  "Abaikan data selain itu (alamat, nama pembeli, pajak, total keseluruhan).",
].join(" ");

export const buatPemanggil = (): PanggilModel => {
  const klien = new Anthropic({ apiKey: kunciBacaFoto() ?? undefined, timeout: BATAS_WAKTU_MS, maxRetries: ULANG_MAKS });
  return (permintaan) => klien.messages.create(permintaan);
};

export const gambarBase64 = (foto: FotoUntukBaca): Anthropic.Base64ImageSource => ({
  type: "base64", media_type: foto.jenis,
  // eslint-disable-next-line id-denylist -- nama bidang dari API Anthropic
  data: Buffer.from(foto.isi).toString("base64"),
});

export const gagal = (pesan: string) => new GalatSedia("BACA_FOTO_GAGAL", { pesan });
const bulatPositif = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);

function bacaJawaban(jawaban: Anthropic.Message): NotaDibaca {
  if (jawaban.stop_reason === "refusal") throw gagal("Foto ini tidak bisa dibaca otomatis. Isi nota manual.");
  if (jawaban.stop_reason === "max_tokens") throw gagal("Nota terlalu panjang untuk dibaca sekaligus. Isi nota manual.");
  const teks = jawaban.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text;
  let mentah: unknown;
  try { mentah = JSON.parse(teks ?? ""); } catch { throw gagal("Hasil baca tidak bisa dipahami. Coba foto ulang atau isi manual."); }
  const m = mentah as { tempat?: unknown; baris?: unknown };
  if (!Array.isArray(m.baris)) throw gagal("Hasil baca tidak bisa dipahami. Coba foto ulang atau isi manual.");
  return {
    tempat: typeof m.tempat === "string" ? m.tempat.trim() : "",
    baris: m.baris.flatMap((b: { nama?: unknown; jumlah?: unknown; harga?: unknown }) =>
      typeof b?.nama === "string" && b.nama.trim() ? [{ nama: b.nama.trim(), jumlah: bulatPositif(b.jumlah), harga: bulatPositif(b.harga) }] : []),
  };
}

/** Membaca satu foto nota. `panggil` bisa diganti di tes; bawaannya model sungguhan (butuh ANTHROPIC_API_KEY). */
export async function bacaNota(foto: FotoUntukBaca, namaObatKatalog: string[], panggil?: PanggilModel): Promise<NotaDibaca> {
  if (!panggil && !kunciBacaFoto()) throw gagal(ALASAN_BACA_NONAKTIF);
  const kirim = panggil ?? buatPemanggil();
  const petunjukObat = namaObatKatalog.length ? `Obat di pengajuan ini (hanya petunjuk ejaan, tetap tulis seperti di nota): ${namaObatKatalog.join("; ")}.` : "";
  try {
    return bacaJawaban(await kirim({
      model: MODEL_BACA_NOTA, max_tokens: MAKS_TOKEN_KELUARAN,
      system: PETUNJUK,
      output_config: { effort: "low", format: { type: "json_schema", schema: SKEMA_NOTA } },
      messages: [{ role: "user", content: [
        { type: "image", source: gambarBase64(foto) },
        { type: "text", text: `Baca nota ini. ${petunjukObat}` },
      ] }],
    }));
  } catch (e) {
    if (e instanceof GalatSedia) throw e;
    throw gagal("Foto belum bisa dibaca. Periksa internet lalu coba lagi, atau isi nota manual.");
  }
}
