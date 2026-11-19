import { tahunAnggaranMemuat } from "../../lib/rumus/periode";
import { isiPenyakitBawaan } from "../katalog/penyakit";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { batch, obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { tambahPasien } from "../pasien/pasien";
import * as a from "../pemeriksaan/antrean";
import { selesaikan, type Draf } from "../pemeriksaan/kunjungan";
import { catatMutasi } from "../stok/mutasi";
import { kunjunganPerBulan, obatKeluar, rekapRentang } from "./baca";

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
const draf = (o: Partial<Draf>): Draf => ({ vital: {}, keluhan: "", kode: ["J06.9"], obat: [], tindakan: [], catatan: "", hasil: "kembali", hariSurat: 1, rujukTujuan: "", alasanRujuk: "", kabariWali: false, ...o });

describe("laporan dari kunjungan dan stok", () => {
  it("rekap_per_periode_obat_keluar_dan_per_bulan", () => dalamTx(async (tx, k, u) => {
    const [o] = await tx.insert(obat).values({ klinikId: k, nama: "Parasetamol 500 mg", golonganObat: "bebas", satuanJual: "tablet" }).returning();
    const [bt] = await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "B", ed: "2027-12-31", hargaBeli: 200 }).returning();
    await catatMutasi(tx, { klinikId: k, batchId: bt.id, jenis: "masuk", jumlah: 100, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
    const p = { klinikId: k, penggunaId: u };
    const orang = async (nim: string) => (await tambahPasien(k, { jenis: "mahasiswi", nomorIdentitas: nim, nama: `M ${nim}`, unit: "P", sumber: "manual" }, [], u, tx)).id;
    const obatDraf = [{ obatId: o.id, jumlah: 10, aturan: "3×1 sesudah makan" }];

    const n1 = await a.daftarkan(tx, p, await orang("1"), SEKARANG);
    await a.panggil(tx, p, n1.id, SEKARANG);
    await selesaikan(tx, p, n1.id, draf({ hasil: "istirahat", hariSurat: 2, obat: obatDraf }), SEKARANG);
    const n2 = await a.daftarkan(tx, p, await orang("2"), SEKARANG, { seri: "W", diambilOleh: await orang("3") });
    await a.panggil(tx, p, n2.id, SEKARANG);
    await selesaikan(tx, p, n2.id, draf({ hasil: "cukup", kode: ["K30"], obat: [{ ...obatDraf[0], jumlah: 4 }] }), SEKARANG);

    const r = await rekapRentang(tx, k, "2026-11-01", "2026-11-30");
    expect(r).toMatchObject({ n: 2, istirahat: 1, hariIstirahat: 2, rujuk: 0, diwakilkan: 1 });
    expect(r.penyakit).toEqual([{ kode: "J06.9", kasus: 1 }, { kode: "K30", kasus: 1 }]);
    expect((await rekapRentang(tx, k, "2026-10-01", "2026-10-31")).n).toBe(0);
    expect(await obatKeluar(tx, k, "2026-11-01", "2026-11-30")).toMatchObject([{ obatId: expect.any(String), nama: "Parasetamol 500 mg", satuan: "tablet", jumlah: 14, nilai: 2800 }]);
    expect((await kunjunganPerBulan(tx, k, tahunAnggaranMemuat("2026-11-15")))[10]).toBe(2);
    expect((await kunjunganPerBulan(tx, k, tahunAnggaranMemuat("2025-11-15"))).every((n) => n === 0)).toBe(true);
    // Tahun anggaran Juli–Juni: November 2026 ada di urutan ke-5 tahun 2026/2027.
    const juli = tahunAnggaranMemuat("2026-11-15", [{ berlakuMulai: "2000-07-01", bulanMulai: 7 }]);
    expect(await kunjunganPerBulan(tx, k, juli)).toEqual([0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0]);
  }));
});
