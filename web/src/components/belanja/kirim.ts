// Panggilan tulis ke /api/v1/belanja: Origin dikirim browser, token CSRF dibaca dari kuki dan diulang di header (http.ts `bungkus`).
export type HasilAksi = { ok: true; berkasId: string; tahap: string | null; sudahAda: boolean } | { ok: false; pesan: string };

export const tokenCsrf = () => document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";
export const PESAN_GAGAL = "Terjadi masalah di sistem. Coba lagi sebentar lagi.";

/** POST JSON ke API sendiri; galat server dikembalikan sebagai pesan untuk dialog. Aksi non-berkas (Anggaran) tidak mengembalikan berkas_id. */
export async function kirimKe(url: string, badan: object): Promise<HasilAksi> {
  try {
    const r = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify(badan),
    });
    const isi = await r.json().catch(() => null);
    if (r.ok) return { ok: true, berkasId: isi.berkas_id ?? "", tahap: isi.tahap ?? null, sudahAda: isi.sudah_ada ?? false };
    return { ok: false, pesan: isi?.error?.pesan ?? PESAN_GAGAL };
  } catch {
    return { ok: false, pesan: PESAN_GAGAL };
  }
}

/** `id` = "baru" untuk aksi yang membuat berkas. Badan memakai kunci snake_case. */
export const kirimAksi = (id: string, aksi: string, badan: object = {}): Promise<HasilAksi> => kirimKe(`/api/v1/belanja/${id}/${aksi}`, badan);

export const KEJADIAN_TOAST = "belanja-toast";
/** Satu toast pada satu waktu; yang lama diganti (belanja.md §3.0). */
export const toast = (teks: string) => window.dispatchEvent(new CustomEvent(KEJADIAN_TOAST, { detail: teks }));
