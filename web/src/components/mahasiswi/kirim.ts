// Panggilan tulis ke /api/v1: Origin dikirim browser, token CSRF dibaca dari kuki dan diulang di header (http.ts `bungkus`).
export type Jawaban<T> = { ok: true; isi: T } | { ok: false; status: number; pesan: string; isian?: Record<string, string> };

const tokenCsrf = () => document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";
export const PESAN_GAGAL_JARINGAN = "Terjadi masalah di sistem. Coba lagi sebentar lagi.";

export async function kirim<T = unknown>(metode: "GET" | "POST", url: string, body?: unknown): Promise<Jawaban<T>> {
  try {
    const r = await fetch(url, {
      method: metode, headers: metode === "GET" ? undefined : { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const isi = await r.json().catch(() => null);
    if (r.ok) return { ok: true, isi: isi as T };
    return { ok: false, status: r.status, pesan: isi?.error?.pesan ?? PESAN_GAGAL_JARINGAN, isian: isi?.error?.detail?.isian };
  } catch {
    return { ok: false, status: 0, pesan: PESAN_GAGAL_JARINGAN };
  }
}
