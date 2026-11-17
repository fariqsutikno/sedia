// Tarif awal Biaya pelayanan (docs/prd-ukk/halaman/biaya.md §3.9). Versi pertama; tarif berversi dan halaman Pengaturan menyusul,
// sampai itu halaman Biaya membaca daftar versi dari sini (satu sumber).
export type TarifVersi = { berlakuMulai: string; bhp: Record<string, number>; jasaDasar: number; jasaTindakan: Record<string, number> };

export const TARIF_AWAL: TarifVersi = {
  berlakuMulai: "2026-01-01",
  bhp: { Kompres: 1500, "Rawat luka": 6500, Nebulizer: 9000, "Cek gula darah": 7500, "Cek tensi ulang": 0, "Istirahat di ruang UKK": 2000, Edukasi: 0 },
  jasaDasar: 15000,
  jasaTindakan: { Kompres: 5000, "Rawat luka": 10000, Nebulizer: 15000, "Cek gula darah": 5000, "Cek tensi ulang": 0, "Istirahat di ruang UKK": 5000, Edukasi: 0 },
};
export const DAFTAR_TARIF: readonly TarifVersi[] = [TARIF_AWAL];

export const PENANGGUNG = ["mahasiswi", "pegawai", "tamu"] as const;
export type Penanggung = (typeof PENANGGUNG)[number];
export const NAMA_PENANGGUNG: Record<Penanggung, string> = { mahasiswi: "Mahasiswi", pegawai: "Pegawai", tamu: "Tamu darurat" };
export const KELOMPOK_TANPA = "Lainnya";
