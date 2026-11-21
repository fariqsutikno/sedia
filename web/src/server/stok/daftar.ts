import { db, type Tx } from "../../db";
import { GalatSedia } from "../galat";
import { SORT_STOK, TAB_STOK, type ParamStok, type SortStok, type TabStok } from "../../lib/stokParam";
import { barcodePerObat } from "../katalog/barcode";
import { bacaStokObat, type StokObat } from "./baca";

/** Baris stok plus kode barcode tersimpan, untuk pencarian di layar Stok. */
export type StokDenganBarcode = StokObat & { barcode: string[] };

export { TAB_STOK, SORT_STOK, type TabStok, type SortStok, type ParamStok } from "../../lib/stokParam";

const RANK_STATUS: Record<string, number> = { "Hampir habis": 0, "Perlu dipakai dulu": 1, Cukup: 2 };
const urut = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1); // safe for Infinity (Infinity - Infinity is NaN)
const KUNCI: Record<SortStok, (a: StokObat, b: StokObat) => number> = {
  obat: (a, b) => a.nama.localeCompare(b.nama, "id"),
  sisa: (a, b) => urut(a.stok, b.stok),
  harian: (a, b) => urut(a.harian, b.harian),
  habis: (a, b) => urut(a.hariCukup, b.hariCukup), // Infinity (no usage) last in asc
  ed: (a, b) => urut(a.edTerdekatHari ?? Infinity, b.edTerdekatHari ?? Infinity), // null last in asc
  status: (a, b) => urut(RANK_STATUS[a.status] ?? 9, RANK_STATUS[b.status] ?? 9),
};
const FILTER_TAB: Record<TabStok, (s: StokObat) => boolean> = {
  semua: () => true,
  hampir_habis: (s) => s.status === "Hampir habis",
  pakai_dulu: (s) => s.nilaiBerisiko > 0,
  ed90: (s) => s.edTerdekatHari !== null && s.edTerdekatHari <= 90,
};

/**
 * Filter + sort for the Stok page and GET /stok. Search is a literal, case-insensitive substring over nama and isi,
 * done in TS (no SQL LIKE, so `%` `_` `'` are plain characters).
 * ponytail: loads every active medicine per request; fine up to a few thousand, push filtering into SQL beyond that.
 */
export async function daftarStok(klinikId: string, q: ParamStok, sekarang: Date, conn: Tx | typeof db = db): Promise<StokDenganBarcode[]> {
  const cari = q.cari?.trim().toLocaleLowerCase("id");
  const [stok, kodePerObat] = await Promise.all([bacaStokObat(klinikId, sekarang, conn), barcodePerObat(conn, klinikId)]);
  let rows = stok.filter(FILTER_TAB[q.tab]).map((s) => ({ ...s, barcode: kodePerObat.get(s.obatId) ?? [] }));
  if (cari) rows = rows.filter((s) => `${s.nama} ${s.isi}`.toLocaleLowerCase("id").includes(cari));
  const arah = q.dir === "desc" ? -1 : 1;
  const k = KUNCI[q.sort ?? "obat"];
  return rows.sort((a, b) => k(a, b) * arah || KUNCI.obat(a, b));
}

/** Reads tab/q/sort/dir. Unknown values: `ketat` (API) rejects with DATA_TIDAK_SAH, otherwise (page URL) falls back to the default. */
export function paramStok(ambil: (k: string) => string | undefined, ketat: boolean): ParamStok {
  const pilih = <T extends string>(k: string, daftar: readonly T[]): T | undefined => {
    const v = ambil(k);
    if (v === undefined || v === "") return undefined;
    if ((daftar as readonly string[]).includes(v)) return v as T;
    if (ketat) throw new GalatSedia("DATA_TIDAK_SAH");
    return undefined;
  };
  return { tab: pilih("tab", TAB_STOK) ?? "semua", cari: ambil("q") || undefined, sort: pilih("sort", SORT_STOK), dir: pilih("dir", ["asc", "desc"] as const) };
}

/** List rows for the wire: the per-batch detail is only for the Kartu stok. */
export const tanpaBatch = ({ batches, ...r }: StokObat) => { void batches; return r; };
