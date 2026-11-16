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
  SUDAH_DITANDAI: { status: 422, pesan: "Sudah ditandai sebelumnya." },
  NOMOR_IDENTITAS_SUDAH_ADA: { status: 422, pesan: "Nomor identitas ini sudah terdaftar." },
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
