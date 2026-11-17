import { isiPenyakitBawaan } from "../katalog/penyakit";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { batch, obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { catatMutasi } from "../stok/mutasi";
import { tambahPasien } from "../pasien/pasien";
import * as a from "../pemeriksaan/antrean";
import { selesaikan, type Draf } from "../pemeriksaan/kunjungan";
import { bacaBaris } from "./baca";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-09T02:16:00Z");
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await isiPenyakitBawaan(tx, k);
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

describe("biaya pelayanan dari kunjungan selesai", () => {
  it("biaya_obat_memakai_harga_batch_FEFO_dan_keuangan_tanpa_nama", () => dalamTx(async (tx, k, u) => {
    const [o] = await tx.insert(obat).values({ klinikId: k, nama: "Parasetamol 500 mg", golonganObat: "bebas", satuanJual: "tablet" }).returning();
    for (const [no, ed, harga, jumlah] of [["LAMA", "2026-12-31", 100, 4], ["BARU", "2027-12-31", 300, 10]] as const) {
      const [bt] = await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: no, ed, hargaBeli: harga }).returning();
      await catatMutasi(tx, { klinikId: k, batchId: bt.id, jenis: "masuk", jumlah, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
    }
    const p = { klinikId: k, penggunaId: u };
    const mhs = await tambahPasien(k, { jenis: "mahasiswi", nomorIdentitas: "1", nama: "Aisyah", unit: "Prodi", sumber: "manual" }, [], u, tx);
    const { id } = await a.daftarkan(tx, p, mhs.id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    const draf: Draf = { vital: {}, keluhan: "", kode: ["J06.9"], obat: [{ obatId: o.id, jumlah: 6, aturan: "3×1 sesudah makan" }], tindakan: ["Nebulizer"], catatan: "", hasil: "kembali", hariSurat: 1, rujukTujuan: "", alasanRujuk: "", kabariWali: false };
    await selesaikan(tx, p, id, draf, SEKARANG);

    const [perawat] = await bacaBaris(tx, k, "2026-11-01", "2026-11-09", true);
    // 4 tablet @100 (batch ED terdekat) + 2 tablet @300
    expect(perawat.obat).toEqual([{ kelompok: "Lainnya", jumlah: 4, biaya: 400 }, { kelompok: "Lainnya", jumlah: 2, biaya: 600 }].sort((x, y) => x.jumlah - y.jumlah).reverse());
    expect(perawat.nomor).toBe("K-2611-001");
    expect(perawat.pasien).toBe("Aisyah · 1");
    expect(perawat.tindakan).toEqual(["Nebulizer"]);

    const [keuangan] = await bacaBaris(tx, k, "2026-11-01", "2026-11-09", false);
    expect([keuangan.pasien, keuangan.obatNama]).toEqual([null, null]);
    expect(await bacaBaris(tx, k, "2026-11-10", "2026-11-12", true)).toEqual([]);
  }));
});
