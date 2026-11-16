import type { SesiAktif } from "./auth/sesi";

export type Notifikasi = { warna: "merah" | "kuning" | "biru"; judul: string; keterangan: string; halaman: string };

/**
 * Notifications for the bell, only the tasks this user's role works on (kerangka.md §3.5).
 * ponytail: no source yet. Fill from the queue (pemeriksaan), purchase proposals and talangan (belanja),
 * the LPJ deadline (anggaran) and SEDIA's unusual-pattern flags (aktivitas) when those modules exist.
 */
export async function notifikasiUntuk(sesi: SesiAktif): Promise<Notifikasi[]> {
  void sesi;
  return [];
}
