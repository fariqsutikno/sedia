// The error catalog (docs/07-api-spec.md §15.6). Other tasks add their codes here.
export const KATALOG_GALAT: Record<string, { status: number; pesan: string }> = {
  BELUM_MASUK: { status: 401, pesan: "Sesi Anda berakhir. Silakan masuk lagi." },
  TIDAK_ADA_IZIN: { status: 403, pesan: "Anda belum punya izin untuk ini. Hubungi admin klinik." },
  // [ASUMSI] Q39: §15.6 has no 404 code; added for unknown ids.
  TIDAK_DITEMUKAN: { status: 404, pesan: "Data tidak ditemukan." },
  MASUK_GAGAL: { status: 401, pesan: "Nama pengguna atau kata sandi salah." },
  MASUK_TERKUNCI: { status: 423, pesan: "Terlalu banyak percobaan. Coba lagi dalam 5 menit." },
  TERLALU_SERING: { status: 429, pesan: "Terlalu banyak percobaan dari perangkat ini. Coba lagi sebentar lagi." },
  BELUM_PUNYA_AKSES: { status: 403, pesan: "Akun Anda belum punya hak akses. Hubungi admin klinik." },
  PERMINTAAN_DITOLAK: { status: 403, pesan: "Permintaan ditolak. Muat ulang halaman lalu coba lagi." },
  GALAT_SERVER: { status: 500, pesan: "Terjadi masalah di sistem. Coba lagi sebentar lagi." },
  DATA_TIDAK_SAH: { status: 400, pesan: "Data yang dikirim tidak lengkap." },
  STOK_TIDAK_CUKUP: { status: 422, pesan: "Stok {obat} tinggal {n} {satuan}." },
  BATCH_TIDAK_BISA_DIPAKAI: { status: 422, pesan: "Batch ini tidak bisa dipakai karena {status}." },
  OPNAME_SUDAH_ADA: { status: 409, pesan: "Opname bulan ini sudah dikerjakan. Pakai \"Opname tambahan\" bila perlu mengulang." },
  OPNAME_TIDAK_SAH: { status: 422, pesan: "{pesan}" },
  PENGAJUAN_STOK_TIDAK_SAH: { status: 422, pesan: "{pesan}" },
  STOK_BERUBAH: { status: 409, pesan: "Stok {obat} berubah sejak dihitung. Muat ulang halaman lalu hitung lagi." },
  SUDAH_DITANDAI: { status: 422, pesan: "Sudah ditandai sebelumnya." },
  NOMOR_IDENTITAS_SUDAH_ADA: { status: 422, pesan: "Nomor identitas ini sudah terdaftar." },
  TAHAP_TIDAK_SESUAI: { status: 409, pesan: "Pengajuan ini sudah berpindah tahap. Muat ulang halaman." },
  PIN_DIPERLUKAN: { status: 400, pesan: "Masukkan PIN 6 digit untuk aksi ini." },
  PIN_SALAH: { status: 403, pesan: "PIN salah. Sisa {sisa} percobaan." },
  PIN_TERKUNCI: { status: 423, pesan: "PIN terkunci karena terlalu sering salah. Coba lagi dalam {menit} menit." },
  PIN_BELUM_DIATUR: { status: 422, pesan: "PIN belum diatur untuk akun ini. Atur PIN Anda dulu." },
  PIN_SUDAH_ADA: { status: 409, pesan: "PIN sudah diatur untuk akun ini." },
  SANDI_SALAH: { status: 403, pesan: "Kata sandi salah. Sisa {sisa} percobaan." },
  SETUJUI_SENDIRI: { status: 403, pesan: "Pengaju tidak boleh menyetujui usulannya sendiri. Minta orang lain menyetujui." },
  TERIMA_SENDIRI: { status: 403, pesan: "Yang mencatat nota tidak boleh menerima barangnya sendiri. Minta orang lain menerima." },
  MELEBIHI_BATAS_TALANGAN: { status: 422, pesan: "Melebihi batas talangan. Minta persetujuan dulu." },
  PEMISAHAN_TUGAS_PIMPINAN: { status: 403, pesan: "Anda ikut menyusun, mengajukan, atau menyetujui pengajuan ini di tahap Keuangan, jadi tidak bisa memutuskan sebagai pimpinan. Minta pimpinan lain." },
  HAK_PIMPINAN_DIKUNCI: { status: 403, pesan: "Hak pimpinan hanya bisa diubah oleh pengguna Pimpinan." },
  BATAS_PIMPINAN_DIKUNCI: { status: 403, pesan: "Batas persetujuan pimpinan hanya bisa diubah oleh pengguna Pimpinan." },
  WAJIB_GANTI_SANDI: { status: 403, pesan: "Ganti kata sandi sementara Anda dulu." },
  SANDI_LAMA_SALAH: { status: 403, pesan: "Kata sandi saat ini salah." },
  TIDAK_ADA_PIMPINAN: { status: 422, pesan: "Nilai ini di atas batas pimpinan, tetapi belum ada pengguna Pimpinan lain yang bisa menyetujui. Tambahkan di Pengaturan › Pengguna & hak." },
  ED_TIDAK_SAH: { status: 422, pesan: "ED wajib (bb/tt) dan harus sesudah bulan ini." },
  BELANJA_KOSONG: { status: 422, pesan: "Belum ada obat yang diusulkan." },
  TIDAK_ADA_YANG_DISETUJUI: { status: 422, pesan: "Tidak ada obat yang disetujui. Pakai \"Kembalikan ke perawat\"." },
  BELANJA_TIDAK_SAH: { status: 422, pesan: "{pesan}" },
  UANG_TIDAK_SAH: { status: 422, pesan: "{pesan}" },
  PEMERIKSAAN_TIDAK_SAH: { status: 422, pesan: "{pesan}" },
  PENGATURAN_TIDAK_SAH: { status: 422, pesan: "{pesan}" },
  KATALOG_TIDAK_SAH: { status: 422, pesan: "{pesan}" },
  BACA_FOTO_GAGAL: { status: 502, pesan: "{pesan}" },
  JUMLAH_TIDAK_SAH: { status: 422, pesan: "Jumlah tidak sesuai dengan jenis transaksi." },
};

export class GalatSedia extends Error {
  readonly status: number;
  constructor(readonly kode: string, vars: Record<string, string | number> = {}) {
    const e = KATALOG_GALAT[kode];
    super(e.pesan.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)));
    this.status = e.status;
  }
}
