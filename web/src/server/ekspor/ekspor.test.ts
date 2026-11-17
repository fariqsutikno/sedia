import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { batch, obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { keCsv } from "../../lib/rumus/laporan";
import { tambahPasien } from "../pasien/pasien";
import { bacaSetup } from "../pengaturan/setup";
import { bangunEkspor, cariDataset, DATASET } from "./ekspor";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

describe("ekspor dan setup", () => {
  it("csv_menetralkan_rumus_dan_tidak_mengubah_angka", () => {
    const csv = keCsv(["a", "b"], [["=HYPERLINK(\"x\")", -5], ["+1", "@x"], ["aman", "-10 mg"]]);
    expect(csv).toContain("\"'=HYPERLINK(\"\"x\"\")\";\"-5\"");
    expect(csv).toContain("\"'+1\";\"'@x\"");
    expect(csv).toContain("\"aman\";\"'-10 mg\"");
  });

  it("ekspor_hanya_milik_klinik_dan_harga_dibuang_bagi_yang_tidak_boleh", () => dalamTx(async (tx, k, u) => {
    const [o] = await tx.insert(obat).values({ klinikId: k, nama: "=Parasetamol", golonganObat: "bebas", satuanJual: "tablet", hargaBeliAcuan: 200 }).returning();
    await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "P1", ed: "2027-06-01", hargaBeli: 200 });
    await tambahPasien(k, { jenis: "mahasiswi", nomorIdentitas: "1", nama: "Mhs 1", unit: "Prodi", sumber: "manual" }, [], u, tx);
    const sama = await bangunEkspor(tx, k, "stok", true);
    expect(sama.kepala).toContain("Harga beli");
    expect(sama.baris).toHaveLength(1);
    expect((await bangunEkspor(tx, k, "stok", false)).kepala).not.toContain("Harga beli");
    expect((await bangunEkspor(tx, k, "katalog", false)).kepala).not.toContain("Harga acuan");
    expect((await bangunEkspor(tx, k, "mhs", false)).baris).toHaveLength(1);
    for (const d of DATASET) expect((await bangunEkspor(tx, crypto.randomUUID(), d.id, true)).baris).toEqual([]); // klinik lain: kosong
    expect(cariDataset("tidak-ada")).toBeUndefined();
  }));

  it("setup_dihitung_dari_data_nyata", () => dalamTx(async (tx, k, u) => {
    const awal = await bacaSetup(tx, k, new Date("2026-11-09T03:00:00Z"));
    expect(awal.map((l) => l.siap)).toEqual([false, false, false, false, false, false, false]); // satu pengguna saja
    await tambahPasien(k, { jenis: "mahasiswi", nomorIdentitas: "1", nama: "Mhs 1", unit: "Prodi", sumber: "manual" }, [], u, tx);
    const [o] = await tx.insert(obat).values({ klinikId: k, nama: "Obat", golonganObat: "bebas", satuanJual: "tablet" }).returning();
    await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "B", ed: "2027-06-01" });
    const sesudah = await bacaSetup(tx, k, new Date("2026-11-09T03:00:00Z"));
    expect(sesudah.map((l) => l.siap)).toEqual([false, false, true, true, false, false, false]);
  }));
});
