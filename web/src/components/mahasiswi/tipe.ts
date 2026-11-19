// Bentuk JSON profil dari GET /api/v1/mahasiswi/{nomor} (snake_case). `klinis` hanya ada untuk sesi dengan izin pasien.
export type WaliWire = { urutan: number; hubungan: string; nama: string; hp: string; setuju_dikabari: boolean };
export type RiwayatWire = {
  id: string; mulai: string; kode_penyakit: string[] | null; keluhan: string | null; vital: Record<string, string | number> | null; tindakan: string[] | null;
  hasil: "kembali" | "istirahat" | "rujuk" | "cukup" | "datang" | null; hari_surat: number | null; rujuk_tujuan: string | null; alasan_rujuk: string | null; perawat: string | null;
  nama_penyakit: string[]; obat: { nama: string; jumlah: number }[];
  /** Isi terkini bila dikoreksi; kode_penyakit dan nama_penyakit di atas sudah isi terkini. */
  obat_koreksi: string | null; hasil_koreksi: string | null;
  koreksi: { kapan: string; oleh: string | null; alasan: string; sebelum: { penyakit: string; obat: string; hasil: string } }[];
  surat: { jenis: "SK" | "RJ"; nomor: string; status: "berlaku" | "batal"; revisi: number } | null;
};
export type ProfilWire = {
  nomor: string; nama: string; jenis: "mahasiswi" | "pegawai" | "tamu"; unit: string; angkatan: number | null; asrama: string | null; kamar: string | null;
  tanggal_lahir: string | null; tempat_lahir: string | null; alamat: string | null; hp: string | null; status: "aktif" | "alumni" | "nonaktif";
  wali: WaliWire[]; kurang: string[];
  versi: { kapan: string; oleh: string | null; blok: "diri" | "kesehatan" | "wali"; perubahan: { label: string; lama: string; baru: string }[] }[];
  klinis?: { alergi: string[] | null; kondisi_kronis: string[] | null; golongan_darah: string | null; riwayat: RiwayatWire[]; daftar_penyakit: { kode: string; nama: string }[] };
};
export type Galat = Record<string, string>;
export const LABEL_STATUS = { aktif: "Aktif", alumni: "Alumni", nonaktif: "Nonaktif (cuti)" } as const;
export const NADA_STATUS = { aktif: "t-ok", alumni: "t-abu", nonaktif: "t-kuning" } as const;
