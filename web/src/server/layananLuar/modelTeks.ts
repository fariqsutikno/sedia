import { konfigurasiModelTeks } from "../konfigurasi";

/**
 * Batas layanan luar: pertanyaan teks pendek ke model lewat endpoint kompatibel OpenAI, dipakai Tanya laporan (AI-7) dan narasi Usulan (AI-8).
 * Penyedia diganti lewat env (SEDIA_LLM_URL/KEY/MODEL), mis. 9router yang mengarahkan ke model gratis. Mode JSON tidak diandalkan:
 * jawaban diminta JSON lewat petunjuk lalu diambil dari teks, dan pemanggil memvalidasi serta punya cadangan.
 * Yang dikirim hanya petunjuk baku dan teks dari pemanggil; pemanggil menjaga agar tak ada data pasien atau pengguna.
 */
const BATAS_WAKTU_MS = 20_000; // model gratis lambat; cadangan pemanggil menanggung bila lewat
// ponytail: satu percobaan tanpa ulang; router sudah berpindah model sendiri saat gagal.

export type PermintaanModel = { model: string; system: string; user: string; maxTokens: number };
export type PanggilTeks = (permintaan: PermintaanModel) => Promise<string>;

export const modelTeksTersedia = (): boolean => konfigurasiModelTeks() !== null;

const panggilEndpoint = (k: NonNullable<ReturnType<typeof konfigurasiModelTeks>>): PanggilTeks => async (p) => {
  const res = await fetch(`${k.url}/chat/completions`, {
    method: "POST", signal: AbortSignal.timeout(BATAS_WAKTU_MS),
    headers: { "content-type": "application/json", ...(k.kunci ? { authorization: `Bearer ${k.kunci}` } : {}) },
    body: JSON.stringify({ model: p.model, max_tokens: p.maxTokens, temperature: 0, messages: [{ role: "system", content: p.system }, { role: "user", content: p.user }] }),
  });
  if (!res.ok) throw new Error(`Model menjawab ${res.status}`);
  const isi = ((await res.json()) as { choices?: { message?: { content?: unknown } }[] }).choices?.[0]?.message?.content;
  if (typeof isi !== "string") throw new Error("Jawaban model kosong");
  return isi;
};

/** Objek JSON pertama di teks (model sering membungkusnya dengan pagar kode atau kalimat pembuka). */
export function ambilJson(teks: string): unknown {
  const mulai = teks.indexOf("{");
  const akhir = teks.lastIndexOf("}");
  if (mulai < 0 || akhir < mulai) throw new Error("Tidak ada JSON di jawaban");
  return JSON.parse(teks.slice(mulai, akhir + 1));
}

/** Melempar bila model mati, gagal, atau jawabannya bukan JSON. Pemanggil wajib punya cadangan. */
export async function jawabJson(p: { petunjuk: string; teks: string; maksToken: number }, panggil?: PanggilTeks): Promise<unknown> {
  const k = konfigurasiModelTeks();
  if (!panggil && !k) throw new Error("Model teks belum dikonfigurasi.");
  const kirim = panggil ?? panggilEndpoint(k!);
  return ambilJson(await kirim({ model: k?.model ?? "model-uji", system: p.petunjuk, user: p.teks, maxTokens: p.maksToken }));
}
