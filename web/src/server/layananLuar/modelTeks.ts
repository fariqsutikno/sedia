import Anthropic from "@anthropic-ai/sdk";
import { kunciBacaFoto } from "../konfigurasi";
import type { PanggilModel } from "./bacaNota";

/**
 * Batas layanan luar: pertanyaan teks pendek ke model Claude dengan jawaban JSON berskema (Tanya laporan AI-7, narasi Usulan AI-8).
 * Spek §14.8.1: model kecil, batas 8 detik, satu ulang. Yang dikirim hanya petunjuk baku dan teks yang diberikan pemanggil;
 * pemanggil bertanggung jawab tidak memasukkan data pasien atau pengguna.
 */
export const MODEL_TEKS = "claude-haiku-5-5";
const BATAS_WAKTU_MS = 8_000;
const ULANG_MAKS = 1;

export const modelTeksTersedia = (): boolean => kunciBacaFoto() !== null;

const buatPemanggil = (): PanggilModel => {
  const klien = new Anthropic({ apiKey: kunciBacaFoto() ?? undefined, timeout: BATAS_WAKTU_MS, maxRetries: ULANG_MAKS });
  return (permintaan) => klien.messages.create(permintaan);
};

export type PermintaanJson = { petunjuk: string; teks: string; skema: Record<string, unknown>; maksToken: number };

/** Mengembalikan JSON hasil parse; melempar pada penolakan, kehabisan token, JSON rusak, atau jaringan. Pemanggil wajib punya cadangan. */
export async function jawabJson(p: PermintaanJson, panggil?: PanggilModel): Promise<unknown> {
  if (!panggil && !modelTeksTersedia()) throw new Error("Kunci layanan belum diisi.");
  const jawaban = await (panggil ?? buatPemanggil())({
    model: MODEL_TEKS, max_tokens: p.maksToken, system: p.petunjuk,
    output_config: { format: { type: "json_schema", schema: p.skema } },
    messages: [{ role: "user", content: p.teks }],
  });
  if (jawaban.stop_reason !== "end_turn") throw new Error(`Model berhenti: ${jawaban.stop_reason}`);
  const teks = jawaban.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text;
  return JSON.parse(teks ?? "");
}
