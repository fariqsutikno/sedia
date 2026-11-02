import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "./env";

const sql = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
afterAll(() => sql.end());

const JEJAK = ["id", "klinik_id", "created_at", "created_by", "updated_at", "updated_by", "version"];

describe("skema inti", () => {
  it("semua_tabel_punya_kolom_jejak", async () => {
    const rows = await sql`select table_name, column_name from information_schema.columns where table_schema = 'public'`;
    const per = new Map<string, Set<string>>();
    for (const r of rows) (per.get(r.table_name) ?? per.set(r.table_name, new Set()).get(r.table_name)!).add(r.column_name);
    expect([...per.keys()].filter((t) => t !== "__drizzle_migrations").sort()).toEqual([
      "batch", "catatan_aktivitas", "katalog_pemasok", "kelompok_penyakit", "klinik",
      "mutasi_stok", "nomor_dokumen", "notifikasi", "obat", "paket", "pemasok", "pengguna", "percobaan_masuk", "sesi",
      "riwayat_kunjungan", "kalender_kejadian", "agg_kunjungan_mingguan", "agg_pemakaian_harian",
      "perkiraan", "backtest", "model_registry", "faktor_kelompok", "job_run",
    ].sort());
    for (const [t, cols] of per) for (const c of JEJAK) expect(cols.has(c), `${t}.${c}`).toBe(true);
  });

  it("uang_bigint_jumlah_numeric", async () => {
    const [j] = await sql`select data_type, numeric_precision p, numeric_scale s from information_schema.columns where table_name='mutasi_stok' and column_name='jumlah'`;
    expect([j.data_type, j.p, j.s]).toEqual(["numeric", 12, 2]);
    const [h] = await sql`select data_type from information_schema.columns where table_name='batch' and column_name='harga_beli'`;
    expect(h.data_type).toBe("bigint");
  });

  it("tidak_ada_kolom_dihapus", async () => {
    const rows = await sql`select 1 from information_schema.columns where table_schema='public' and column_name in ('deleted_at','is_deleted')`;
    expect(rows).toHaveLength(0);
  });

  it("username_unik_per_klinik", async () => {
    const k = "00000000-0000-0000-0000-0000000000a1";
    const ins = () => sql`insert into pengguna (klinik_id, nama, username, password_hash) values (${k}, 'x', 'dup_uji', 'h')`;
    try {
      await ins();
      await expect(ins()).rejects.toThrow();
    } finally {
      await sql`delete from pengguna where klinik_id = ${k}`;
    }
  });
});
