// Wire format (docs/07-api-spec.md §15.1): snake_case keys, quantities as decimal strings, money as integers.
// Services keep camelCase numbers; these mappers sit at the route boundary.
import type { KartuStok } from "./kartu";
import type { StokObat } from "./baca";

/** Decimal string without trailing zeros: 10 -> "10", 0.5 -> "0.5". Quantities have 2 decimals at most. */
export const desimal = (n: number): string => String(Math.round(n * 100) / 100);

/** One row of GET /stok. Infinity is not JSON: hari_cukup null = "no usage, never runs out". */
export const stokKeWire = (s: Omit<StokObat, "batches">) => ({
  obat_id: s.obatId, nama: s.nama, isi: s.isi, golongan: s.golongan, satuan: s.satuan,
  stok: desimal(s.stok), harian: desimal(s.harian),
  hari_cukup: Number.isFinite(s.hariCukup) ? s.hariCukup : null,
  ed_terdekat_hari: s.edTerdekatHari, nilai_berisiko: s.nilaiBerisiko,
  jarang: s.jarang, lama_kirim: s.lamaKirim, status: s.status,
});

export const kartuKeWire = (k: KartuStok) => ({
  obat: k.obat,
  baris: k.baris.map((r) => ({
    tanggal: r.tanggal, keterangan: r.keterangan,
    masuk: desimal(r.masuk), keluar: desimal(r.keluar), sisa: desimal(r.sisa), dokumen: r.dokumen,
  })),
  batches: k.batches.map((b) => ({ id: b.id, no_batch: b.noBatch, ed: b.ed, status: b.status, sisa: desimal(b.sisa) })),
  sisa_bisa_dipakai: desimal(k.sisaBisaDipakai),
});
export type KartuWire = ReturnType<typeof kartuKeWire>;
