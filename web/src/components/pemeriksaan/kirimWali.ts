const tokenCsrf = () => document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";
const PESAN_GAGAL = "Terjadi masalah di sistem. Coba lagi sebentar lagi.";

/** POST ke alamat kabari wali; hasilnya tautan WhatsApp. */
export async function kirimKabari(url: string, badan: object): Promise<{ ok: true; tautan: string; wali: string } | { ok: false; pesan: string }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify(badan) });
    const isi = await r.json().catch(() => null);
    return r.ok ? { ok: true, tautan: isi.tautan, wali: isi.wali } : { ok: false, pesan: isi?.error?.pesan ?? PESAN_GAGAL };
  } catch { return { ok: false, pesan: PESAN_GAGAL }; }
}
