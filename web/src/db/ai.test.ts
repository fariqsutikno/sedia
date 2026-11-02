import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "./env";

const sql = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
afterAll(() => sql.end());

const KLINIK = "00000000-0000-0000-0000-0000000000a2";
const TABEL = [
  "riwayat_kunjungan", "kalender_kejadian", "agg_kunjungan_mingguan", "agg_pemakaian_harian",
  "perkiraan", "backtest", "model_registry", "faktor_kelompok", "job_run",
];

describe("tabel AI", () => {
  it("sembilan_tabel_ada", async () => {
    const rows = await sql`select table_name from information_schema.tables where table_schema='public' and table_name in ${sql(TABEL)}`;
    expect(rows.map((r) => r.table_name).sort()).toEqual([...TABEL].sort());
  });

  it("jumlah_mingguan_boleh_null", async () => {
    const [c] = await sql`select is_nullable from information_schema.columns where table_name='agg_kunjungan_mingguan' and column_name='jumlah'`;
    expect(c.is_nullable).toBe("YES");
  });

  it("perkiraan_unik_per_kelompok_minggu", async () => {
    const [k] = await sql`insert into kelompok_penyakit (klinik_id, nama) values (${KLINIK}, 'uji_ai') returning id`;
    const ins = () => sql`insert into perkiraan (klinik_id, kelompok_id, minggu, h, angka, batas_bawah, batas_atas, model, model_versi, kasar)
      values (${KLINIK}, ${k.id}, '2026-11-02', 1, 10, 8, 12, 'snaive', 1, false)`;
    try {
      await ins();
      await expect(ins()).rejects.toThrow(/perkiraan_uniq/);
    } finally {
      await sql`delete from perkiraan where klinik_id = ${KLINIK}`;
      await sql`delete from kelompok_penyakit where klinik_id = ${KLINIK}`;
    }
  });

  it("job_run_unik_per_job_hari", async () => {
    const ins = () => sql`insert into job_run (klinik_id, job, run_date, status, mulai) values (${KLINIK}, 'uji', '2026-11-02', 'berjalan', now())`;
    try {
      await ins();
      await expect(ins()).rejects.toThrow(/job_run_uniq/);
    } finally {
      await sql`delete from job_run where klinik_id = ${KLINIK}`;
    }
  });
});
