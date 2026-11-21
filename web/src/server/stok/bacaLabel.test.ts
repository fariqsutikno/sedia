import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import type { Tx } from "../../db";
import { DATABASE_URL_TEST } from "../../db/env";
import { seed } from "../../db/seed";
import { barcodeObat, obat } from "../../db/schema/obat";
import type { LabelDibaca } from "../layananLuar/bacaLabelObat";
import { bacaLabelUntukTerima } from "./bacaLabel";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
const SEKARANG = new Date("2026-11-02T03:00:00Z");
class Rollback extends Error {}
afterAll(() => client.end());

const FOTO = { isi: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), jenis: "image/jpeg" as const };
const GTIN14 = "08991234567891";
const label = (sebagian: Partial<LabelDibaca>) => async (): Promise<LabelDibaca> => ({ nama: "", noBatch: "", ed: "2027-12-31", barcode: "", ...sebagian });

async function dalamKlinik(fn: (tx: Tx, klinikId: string) => Promise<void>) {
  await tdb.transaction(async (t) => {
    const tx = t as unknown as Tx;
    const { klinikId } = await seed(tx, SEKARANG);
    await fn(tx, klinikId);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const cariObat = async (tx: Tx, klinikId: string, awal: string) =>
  (await tx.select({ id: obat.id, nama: obat.nama }).from(obat).where(and(eq(obat.klinikId, klinikId), sql`${obat.nama} like ${awal + "%"}`)))[0];

describe("bacaLabelUntukTerima", () => {
  it("barcode yang tertaut mengalahkan nama", () => dalamKlinik(async (tx, k) => {
    const a = await cariObat(tx, k, "Ambroksol");
    await tx.insert(barcodeObat).values({ klinikId: k, obatId: a.id, kode: GTIN14 });
    const h = await bacaLabelUntukTerima(tx, k, FOTO, null, label({ nama: "nama ngawur", noBatch: "B1", barcode: GTIN14 }));
    expect(h).toEqual({ noBatch: "B1", ed: "2027-12-31", namaDiLabel: "nama ngawur", obatCocok: a, barcode: GTIN14, catatan: [] });
  }));
  it("tanpa barcode cocok, nama dicocokkan ke katalog", () => dalamKlinik(async (tx, k) => {
    const a = await cariObat(tx, k, "Ambroksol");
    const h = await bacaLabelUntukTerima(tx, k, FOTO, a.id, label({ nama: a.nama }));
    expect(h.obatCocok).toEqual(a);
    expect(h.barcode).toBeNull();
    expect(h.catatan).toEqual([]);
  }));
  it("tak ada yang cocok: obatCocok null", () => dalamKlinik(async (tx, k) => {
    expect((await bacaLabelUntukTerima(tx, k, FOTO, null, label({ nama: "Zzzqx 77 mg" }))).obatCocok).toBeNull();
  }));
  it("ED tak terbaca dan obat beda dari harapan memberi catatan", () => dalamKlinik(async (tx, k) => {
    const a = await cariObat(tx, k, "Ambroksol"), s = await cariObat(tx, k, "Setirizin");
    const h = await bacaLabelUntukTerima(tx, k, FOTO, s.id, label({ nama: a.nama, ed: null }));
    expect(h.ed).toBeNull();
    expect(h.catatan).toEqual(["ED tak terbaca, isi manual.", `Label terbaca ${a.nama}, bukan ${s.nama}. Periksa kemasan.`]);
  }));
  it("obat nonaktif tidak dicocokkan dan tidak ada yang tersimpan", () => dalamKlinik(async (tx, k) => {
    const a = await cariObat(tx, k, "Ambroksol");
    await tx.update(obat).set({ aktif: false }).where(eq(obat.id, a.id));
    const sebelum = await tx.select().from(barcodeObat);
    expect((await bacaLabelUntukTerima(tx, k, FOTO, null, label({ nama: a.nama }))).obatCocok).toBeNull();
    expect(await tx.select().from(barcodeObat)).toEqual(sebelum);
  }));
  it("galat dari pembaca diteruskan", () => dalamKlinik(async (tx, k) => {
    await expect(bacaLabelUntukTerima(tx, k, FOTO, null, async () => { throw new Error("gagal"); })).rejects.toThrow("gagal");
  }));
});
