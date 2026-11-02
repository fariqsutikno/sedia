import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { seed } from "../../db/seed";
import { daftarStok } from "./daftar";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-02T03:00:00Z");
class Rollback extends Error {}
async function dalamSeed(fn: (tx: Tx, k: string) => Promise<void>) {
  await tdb.transaction(async (tx) => {
    const { klinikId } = await seed(tx as unknown as Tx, SEKARANG);
    await fn(tx as unknown as Tx, klinikId);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

describe("daftarStok", () => {
  it("tab_ed90_dan_urut_ed", () => dalamSeed(async (tx, k) => {
    const rows = await daftarStok(k, { tab: "ed90", sort: "ed", dir: "asc" }, SEKARANG, tx);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.edTerdekatHari !== null && r.edTerdekatHari <= 90)).toBe(true);
    expect(rows[0].nama).toBe("Asam mefenamat 500 mg");
    expect(rows[0].edTerdekatHari).toBe(25);
    const hari = rows.map((r) => r.edTerdekatHari!);
    expect(hari).toEqual([...hari].sort((a, b) => a - b));
  }));

  it("tab_hampir_habis_dan_pakai_dulu", () => dalamSeed(async (tx, k) => {
    const h = await daftarStok(k, { tab: "hampir_habis" }, SEKARANG, tx);
    expect(h.map((r) => r.nama)).toContain("Amoksisilin 500 mg");
    expect(h.every((r) => r.status === "Hampir habis")).toBe(true);
    const p = await daftarStok(k, { tab: "pakai_dulu" }, SEKARANG, tx);
    expect(p.map((r) => r.nama)).toContain("Vitamin C 50 mg");
    expect(p.every((r) => r.nilaiBerisiko > 0)).toBe(true);
  }));

  it("urut_habis_dan_ed_menaruh_kosong_di_akhir_dan_status_berurutan", () => dalamSeed(async (tx, k) => {
    const habis = await daftarStok(k, { tab: "semua", sort: "habis", dir: "asc" }, SEKARANG, tx);
    expect(habis[0].hariCukup).toBeLessThanOrEqual(habis[1].hariCukup);
    expect(habis.at(-1)!.hariCukup).toBe(Math.max(...habis.map((r) => r.hariCukup)));
    const status = await daftarStok(k, { tab: "semua", sort: "status", dir: "asc" }, SEKARANG, tx);
    expect(status[0].status).toBe("Hampir habis");
    expect(status.at(-1)!.status).toBe("Cukup");
    const desc = await daftarStok(k, { tab: "semua", sort: "obat", dir: "desc" }, SEKARANG, tx);
    const nama = desc.map((r) => r.nama);
    expect(nama).toEqual([...nama].sort((a, b) => b.localeCompare(a, "id")));
  }));

  it("cari_karakter_khusus", () => dalamSeed(async (tx, k) => {
    for (const cari of ["_", "'", "\\", "x'; drop table obat;--"]) {
      expect(await daftarStok(k, { tab: "semua", cari }, SEKARANG, tx), cari).toHaveLength(0);
    }
    // "%" is literal: it matches only the medicines whose isi really contains "%" (a LIKE wildcard would match all).
    const persen = await daftarStok(k, { tab: "semua", cari: "%" }, SEKARANG, tx);
    expect(persen.length).toBeGreaterThan(0);
    expect(persen.length).toBeLessThan((await daftarStok(k, { tab: "semua" }, SEKARANG, tx)).length);
    expect(persen.every((x) => `${x.nama} ${x.isi}`.includes("%"))).toBe(true);
    const r = await daftarStok(k, { tab: "semua", cari: "amok" }, SEKARANG, tx);
    expect(r.map((x) => x.nama)).toContain("Amoksisilin 500 mg"); // Amoxsan matches via its isi
    expect((await daftarStok(k, { tab: "semua", cari: "  AMOKSISILIN " }, SEKARANG, tx)).length).toBeGreaterThan(0);
  }));
});
