import { drizzle } from "drizzle-orm/postgres-js";
import { eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../env";
import type { Tx } from "../index";
import { klinik } from "../schema/klinik";
import { bacaStokObat } from "../../server/stok/baca";
import { KELOMPOK } from "./data";
import { seed } from "./index";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-02T03:00:00Z");
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx) => Promise<void>) {
  await tdb.transaction(async (tx) => {
    await fn(tx as unknown as Tx);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const hitung = async (tx: Tx, t: string, k: string) =>
  Number((await tx.execute(sql.raw(`select count(*) c from ${t} where klinik_id = '${k}'`)))[0].c);

describe("KELOMPOK awalan", () => {
  it("mengklasifikasi kode contoh sama seperti rentang worker", () => {
    const kelompokDari = (kode: string) => Object.entries(KELOMPOK).find(([, g]) => g.prefixes.some((p) => kode.startsWith(p)))?.[0] ?? null;
    const contoh = { "J11.1": "ispa", R53: "nyeri", "N94.6": "anemia_haid", "T14.1": "luka", "Z48.0": "luka", "K02.9": "gigi", "E79.0": "kronis", "Z00.0": null, "K21.9": "lambung" };
    expect(Object.fromEntries(Object.keys(contoh).map((k) => [k, kelompokDari(k)]))).toEqual(contoh);
  });
});

describe("seed Mode data contoh", () => {
  it("memuat fixture mockup", () => dalamTx(async (tx) => {
    const { klinikId: k } = await seed(tx, SEKARANG);
    expect(await hitung(tx, "obat", k)).toBe(23);
    expect(await hitung(tx, "pemasok", k)).toBe(4);
    expect(await hitung(tx, "pengguna", k)).toBe(2);
    const [{ nama }] = await tx.select({ nama: klinik.nama }).from(klinik).where(eq(klinik.id, k));
    expect(nama).toBe("UKK Asrama Putri STDI");
    const stok = await bacaStokObat(k, SEKARANG, tx);
    const amx = stok.find((s) => s.nama === "Amoksisilin 500 mg")!;
    expect(amx.stok).toBe(10);
    expect(amx.status).toBe("Hampir habis");
    expect(amx.harian).toBeCloseTo(28, 5);
    const vtc = stok.find((s) => s.nama === "Vitamin C 50 mg")!;
    expect(vtc.nilaiBerisiko).toBeGreaterThan(102000 * 0.85);
    expect(vtc.nilaiBerisiko).toBeLessThan(102000 * 1.15);
  }));

  it("idempoten", () => dalamTx(async (tx) => {
    const a = await seed(tx, SEKARANG);
    const n = await hitung(tx, "mutasi_stok", a.klinikId);
    const b = await seed(tx, SEKARANG);
    expect(b.klinikId).toBe(a.klinikId);
    expect(await hitung(tx, "obat", a.klinikId)).toBe(23);
    expect(await hitung(tx, "mutasi_stok", a.klinikId)).toBe(n);
  }));

  it("menolak klinik berisi data asli", () => dalamTx(async (tx) => {
    const { klinikId } = await seed(tx, SEKARANG);
    await tx.update(klinik).set({ modeData: "asli" }).where(eq(klinik.id, klinikId));
    await expect(seed(tx, SEKARANG)).rejects.toThrow(/asli/);
  }));
});
