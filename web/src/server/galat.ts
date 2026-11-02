// The error catalog (docs/07-api-spec.md §15.6). Other tasks add their codes here.
export const KATALOG_GALAT: Record<string, { status: number; pesan: string }> = {
  STOK_TIDAK_CUKUP: { status: 422, pesan: "Stok {obat} tinggal {n} {satuan}." },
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
