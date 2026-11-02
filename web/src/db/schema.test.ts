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
    expect(per.size).toBeGreaterThanOrEqual(12);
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
});
