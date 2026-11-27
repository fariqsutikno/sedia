// Teks tetap halaman Belanja obat (belanja.md §3); satu tempat supaya sama di daftar, jejak, dan strip giliran.
export type Tahap = "draf" | "diajukan" | "menunggu_pimpinan" | "disetujui" | "dibelanjakan" | "selesai" | "talangan" | "dibatalkan";
/** Tahap akhir: tidak ada yang punya giliran. */
export type Akhir = "selesai" | "dibatalkan";
export type Jenis = "rutin" | "mendesak" | "talangan";

export const JENIS_LABEL: Record<Jenis, string> = { rutin: "Belanja rutin", mendesak: "Belanja mendesak", talangan: "Talangan" };
export const STATUS_BELI_LABEL = { belum: "Belum dibeli", dibeli: "Dibeli", dipesan: "Dipesan, menunggu barang", tidak_tersedia: "Tidak tersedia · ditunda" } as const;
export const STATUS_BELI_WARNA = { belum: "t-abu", dibeli: "t-ok", dipesan: "t-kuning", tidak_tersedia: "t-merah" } as const;
export const TAG_BAYAR_KELAS = { ok: "t-ok", warn: "t-kuning", neu: "t-abu" } as const;
export const PUTUSAN_LABEL = { setuju: "Setujui", kurang: "Kurangi", tunda: "Tunda" } as const;

/** Langkah tambahan hanya muncul di berkas yang melewati pimpinan (nilainya di atas batas); berkas lain tetap empat langkah. */
export const LANGKAH_PIMPINAN = "Disetujui pimpinan";
export const LANGKAH_JEJAK: Record<Jenis, string[]> = {
  rutin: ["Disusun perawat", "Disetujui keuangan", "Dibelanjakan", "Diterima perawat"],
  mendesak: ["Disusun perawat", "Disetujui keuangan", "Dibelanjakan", "Diterima perawat"],
  talangan: ["Dibayar perawat", "Diganti keuangan"],
};
/** Langkah sekarang (indeks) per tahap; selesai = semua langkah lewat. */
export const LANGKAH_AKTIF: Record<Tahap, number> = { draf: 0, diajukan: 1, menunggu_pimpinan: 2, disetujui: 2, dibelanjakan: 3, talangan: 0, selesai: Infinity, dibatalkan: Infinity };

export const GILIRAN_ANDA: Record<Exclude<Tahap, Akhir>, string> = {
  draf: "periksa usulan, ubah atau hapus bila perlu, lalu ajukan ke keuangan.",
  diajukan: "putuskan tiap obat: setujui, kurangi, atau tunda.",
  menunggu_pimpinan: "periksa nilai dan alasan Keuangan, lalu setujui atau kembalikan ke keuangan.",
  disetujui: "beli di apotek mana saja, lalu catat notanya.",
  dibelanjakan: "cocokkan barang dengan nota, lalu terima.",
  talangan: "periksa nota, lalu ganti uang perawat.",
};
export const GILIRAN_DRAF_KOSONG = "minta usulan dari SEDIA atau tambah obat sendiri.";
export const MENUNGGU = (tahap: Exclude<Tahap, Akhir>, peran: string, pengaju: string): string => ({
  draf: `${peran} masih menyusun usulan.`,
  diajukan: `Menunggu ${peran} menyetujui.`,
  menunggu_pimpinan: `Menunggu ${peran} menyetujui karena nilainya di atas batas pimpinan.`,
  disetujui: `Menunggu ${peran} berbelanja dan mencatat nota.`,
  dibelanjakan: `Menunggu ${peran} mencocokkan barang.`,
  talangan: `Menunggu ${peran} mengganti uang ${pengaju}.`,
})[tahap];

export const TOAST_MS = 3200;
