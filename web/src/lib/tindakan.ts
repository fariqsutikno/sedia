// Aturan daftar tindakan klinik (Katalog › Tindakan). Satu sumber: tabel `tindakan`; Pemeriksaan, Biaya, dan Pengaturan membaca darinya. Tanpa akses data.

export const KATEGORI_TINDAKAN = ["Umum", "Gigi", "Pemeriksaan penunjang"] as const;
export type KategoriTindakan = (typeof KATEGORI_TINDAKAN)[number];
export const BOLEH_OLEH = ["perawat_dokter", "dokter", "dokter_gigi"] as const;
export type BolehOleh = (typeof BOLEH_OLEH)[number];
export const NAMA_BOLEH_OLEH: Record<BolehOleh, string> = { perawat_dokter: "Perawat, Dokter", dokter: "Dokter", dokter_gigi: "Dokter gigi" };
export const MAKS_NAMA_TINDAKAN = 80;
/** Kode ICD-9-CM prosedur: dua angka, boleh titik dan 1–2 angka (mis. 86.28). */
export const FORMAT_ICD9 = /^\d{2}(\.\d{1,2})?$/;
export const URUTAN_AWAL = 1;

export type TindakanKlinik = {
  id: string; nama: string; icd9: string | null; kategori: KategoriTindakan; bolehOleh: BolehOleh;
  perluVital: boolean; tombolCepat: boolean; urutan: number; aktif: boolean;
};

/** Nama tindakan yang berlaku (aktif), urut menurut urutan: dasar tabel tarif di Pengaturan. */
export const namaAktif = (daftar: readonly TindakanKlinik[]): string[] => daftar.filter((t) => t.aktif).map((t) => t.nama);
/** Tombol cepat di kartu kunjungan: aktif, bertanda tombol cepat, dan boleh dikerjakan perawat. */
export const namaTombolCepat = (daftar: readonly TindakanKlinik[]): string[] => daftar.filter((t) => t.aktif && t.tombolCepat && t.bolehOleh === "perawat_dokter").map((t) => t.nama);

type Awal = { icd9: string | null; kategori: KategoriTindakan; perluVital: boolean };
const AWAL_UMUM: Awal = { icd9: null, kategori: "Umum", perluVital: false };
/** Keterangan tindakan baku untuk klinik yang daftarnya diisi dari pilihan lama; nama di luar ini memakai AWAL_UMUM. */
export const AWAL_TINDAKAN: Record<string, Awal> = {
  "Rawat luka": { icd9: "86.28", kategori: "Umum", perluVital: false },
  Nebulizer: { icd9: "93.94", kategori: "Umum", perluVital: true },
  "Cek gula darah": { icd9: "89.52", kategori: "Pemeriksaan penunjang", perluVital: false },
  "Cek tensi ulang": { icd9: "89.52", kategori: "Umum", perluVital: true },
};
export const awalTindakan = (nama: string): Awal => AWAL_TINDAKAN[nama] ?? AWAL_UMUM;
