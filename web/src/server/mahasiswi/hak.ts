import { levelCukup, type Level } from "../auth/izin";
import type { SesiAktif } from "../auth/sesi";
import { GalatSedia } from "../galat";

export type SesiMahasiswi = Pick<SesiAktif, "klinikId" | "penggunaId" | "izin">;

/**
 * Hak halaman Mahasiswi. Data pribadi (alamat, tanggal lahir, HP, kontak wali), data kesehatan, dan semua tindakan memakai izin `pasien`
 * (Perawat: kerjakan). Pengguna lain, mis. Keuangan, hanya menerima nomor, nama, jenis, unit, angkatan, dan status (keputusan pemilik soal PDP,
 * menggantikan mahasiswi.md §13.3).
 */
export const bolehKlinis = (s: SesiMahasiswi, minimal: Level = "lihat"): boolean => levelCukup(s.izin.pasien, minimal);

export function perluKlinis(s: SesiMahasiswi, minimal: Level): void {
  if (!bolehKlinis(s, minimal)) throw new GalatSedia("TIDAK_ADA_IZIN");
}
