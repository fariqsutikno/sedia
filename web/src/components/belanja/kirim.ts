// Panggilan tulis ke /api/v1/belanja: Origin dikirim browser, token CSRF dibaca dari kuki dan diulang di header (http.ts `bungkus`).
export type HasilAksi = { ok: true; berkasId: string; tahap: string | null; sudahAda: boolean } | { ok: false; pesan: string };

const tokenCsrf = () => document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";
const PESAN_GAGAL = "Terjadi masalah di sistem. Coba lagi sebentar lagi.";

/** `id` = "baru" untuk aksi yang membuat berkas. Badan memakai kunci snake_case. */
export async function kirimAksi(id: string, aksi: string, badan: object = {}): Promise<HasilAksi> {
  try {
    const r = await fetch(`/api/v1/belanja/${id}/${aksi}`, {
      method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify(badan),
    });
    const isi = await r.json().catch(() => null);
    if (r.ok) return { ok: true, berkasId: isi.berkas_id, tahap: isi.tahap, sudahAda: isi.sudah_ada };
    return { ok: false, pesan: isi?.error?.pesan ?? PESAN_GAGAL };
  } catch {
    return { ok: false, pesan: PESAN_GAGAL };
  }
}

export const KEJADIAN_TOAST = "belanja-toast";
/** Satu toast pada satu waktu; yang lama diganti (belanja.md §3.0). */
export const toast = (teks: string) => window.dispatchEvent(new CustomEvent(KEJADIAN_TOAST, { detail: teks }));
