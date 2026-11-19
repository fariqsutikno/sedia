/** Acuan opname (docs/prd-ukk/halaman/stok.md §3.5, §7): satu sumber untuk skema, server, dan layar. */
export const ALASAN_SELISIH = ["rusak", "kedaluwarsa", "keluar_belum_dicatat", "salah_hitung_lalu", "lainnya"] as const;
export type AlasanSelisih = (typeof ALASAN_SELISIH)[number];
export const NAMA_ALASAN: Record<AlasanSelisih, string> = {
  rusak: "Rusak / basah", kedaluwarsa: "Kedaluwarsa", keluar_belum_dicatat: "Keluar belum dicatat",
  salah_hitung_lalu: "Salah hitung lalu", lainnya: "Lainnya",
};

export const LINGKUP_OPNAME = ["semua", "gudang", "ruang_periksa"] as const;
export type LingkupOpname = (typeof LINGKUP_OPNAME)[number];
/** Lokasi batch dipakai sebagai "lemari" di layar. */
export const NAMA_LINGKUP: Record<LingkupOpname, string> = { semua: "Semua lemari", gudang: "Gudang", ruang_periksa: "Ruang periksa" };

export const STATUS_OPNAME = ["menunggu", "disetujui", "ditolak"] as const;
export type StatusOpname = (typeof STATUS_OPNAME)[number];
export const NAMA_STATUS_OPNAME: Record<StatusOpname, string> = { menunggu: "Menunggu persetujuan", disetujui: "Disetujui", ditolak: "Ditolak" };

export const MAKS_CATATAN = 200;
export const MAKS_ALASAN_TOLAK = 300;

/** Pengajuan di luar opname (stok.md §3.8): lapor rusak / ED dan koreksi jumlah satu batch. Alasan, status, dan batas catatan memakai acuan opname di atas. */
export const JENIS_PENGAJUAN = ["rusak", "koreksi"] as const;
export type JenisPengajuan = (typeof JENIS_PENGAJUAN)[number];
export const NAMA_JENIS_PENGAJUAN: Record<JenisPengajuan, string> = { rusak: "Lapor rusak / ED", koreksi: "Koreksi jumlah" };
/** Batas atas isian jumlah; jauh di atas stok klinik mana pun dan jauh di bawah batas kolom numeric(12,2). */
export const MAKS_JUMLAH_PENGAJUAN = 1_000_000;
