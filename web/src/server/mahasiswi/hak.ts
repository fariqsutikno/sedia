import { levelCukup, type Level } from "../auth/izin";
import type { SesiAktif } from "../auth/sesi";
import { GalatSedia } from "../galat";

export type SesiMahasiswi = Pick<SesiAktif, "klinikId" | "penggunaId" | "izin">;

/**
 * Hak halaman Mahasiswi. Data kesehatan dan semua tindakan klinis memakai izin `pasien` (Perawat: kerjakan).
 * Data diri dan kontak wali boleh dibaca dan diubah semua pengguna masuk, termasuk Keuangan lewat laci (mahasiswi.md §3.6, §4);
 * itu keputusan yang masih terbuka di §13.3, jadi dipusatkan di sini supaya mudah diubah.
 */
export const bolehKlinis = (s: SesiMahasiswi, minimal: Level = "lihat"): boolean => levelCukup(s.izin.pasien, minimal);

export function perluKlinis(s: SesiMahasiswi, minimal: Level): void {
  if (!bolehKlinis(s, minimal)) throw new GalatSedia("TIDAK_ADA_IZIN");
}
