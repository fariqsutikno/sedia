// Panggilan layar ke API foto nota (unggah multipart, baca ✦). Galat server dikembalikan sebagai pesan untuk dialog.
import { MAKS_BYTE_FOTO, MAKS_MB_FOTO } from "../../lib/aturanFotoNota";
import { PESAN_GAGAL, tokenCsrf } from "./kirim";

export type Hasil<T> = { ok: true; isi: T } | { ok: false; pesan: string };

async function selesai<T>(r: Response): Promise<Hasil<T>> {
  const badan = await r.json().catch(() => null);
  return r.ok ? { ok: true, isi: badan as T } : { ok: false, pesan: badan?.error?.pesan ?? PESAN_GAGAL };
}

export async function unggahFoto(file: File): Promise<Hasil<{ kunci: string }>> {
  if (file.size > MAKS_BYTE_FOTO) return { ok: false, pesan: `Foto terlalu besar (maksimal ${MAKS_MB_FOTO} MB). Ambil ulang dengan ukuran lebih kecil.` };
  const form = new FormData();
  form.append("foto", file);
  try { return await selesai(await fetch("/api/v1/nota/foto", { method: "POST", headers: { "X-CSRF-Token": tokenCsrf() }, body: form })); } catch { return { ok: false, pesan: PESAN_GAGAL }; }
}

export type BacaanFoto = {
  tempat: { pemasok_id?: string; nama: string } | null;
  baris: { baris_id: string; obat_id: string; nama_di_nota: string; jumlah: number; harga: number }[];
  tidak_cocok: string[]; catatan_harga: string | null;
};
export async function bacaFotoNota(berkasId: string, fotoKunci: string): Promise<Hasil<BacaanFoto>> {
  try {
    return await selesai(await fetch("/api/v1/nota/baca", {
      method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify({ berkas_id: berkasId, foto_kunci: fotoKunci }),
    }));
  } catch { return { ok: false, pesan: "Foto belum bisa dibaca. Periksa internet lalu coba lagi, atau isi nota manual." }; }
}

export type KonteksNota = {
  tempat_terakhir: Record<string, { pemasok_id: string | null; nama: string }>;
  baca_foto: { siap: true } | { siap: false; alasan: string };
};
export async function muatKonteksNota(): Promise<KonteksNota | null> {
  try { const h = await selesai<KonteksNota>(await fetch("/api/v1/nota/konteks")); return h.ok ? h.isi : null; } catch { return null; }
}

/** Ada tidaknya foto sebuah nota (HEAD, tanpa mengunduh gambar). */
export async function adaFotoNota(notaId: string): Promise<boolean> {
  try { return (await fetch(`/api/v1/nota/${notaId}/foto`, { method: "HEAD" })).ok; } catch { return false; }
}
export const urlFotoNota = (notaId: string) => `/api/v1/nota/${notaId}/foto`;
