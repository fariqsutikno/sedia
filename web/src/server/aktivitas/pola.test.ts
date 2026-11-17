import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { hargaBeli } from "../../db/schema/belanja";
import { batch, obat } from "../../db/schema/obat";
import { opname, opnameBaris } from "../../db/schema/opname";
import { pengguna } from "../../db/schema/orang";
import { catatAktivitas } from "../audit/catat";
import { bacaAktivitas } from "./baca";
import { bacaPerluDicek, deteksiPola, tandaiPola } from "./pola";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
const SEKARANG = new Date("2026-11-30T03:00:00Z");
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Pak Wisnu", username: "wisnu", passwordHash: "x" }).returning();
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
async function siapkanSelisih(tx: Tx, k: string, deret: number[]) {
  const [o] = await tx.insert(obat).values({ klinikId: k, nama: "Paracetamol 500 mg", golonganObat: "bebas", satuanJual: "tablet" }).returning();
  const [b] = await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "P1", ed: "2027-06-01", hargaBeli: 200 }).returning();
  for (const [i, d] of deret.entries()) {
    const [op] = await tx.insert(opname).values({ klinikId: k, judul: `Opname ${i}`, tanggal: `2026-0${i + 6}-28`, lingkup: "semua", jumlahBatch: 1, status: "disetujui" }).returning();
    await tx.insert(opnameBaris).values({ klinikId: k, opnameId: op.id, batchId: b.id, menurutCatatan: "100", diLemari: String(100 + d), harga: 200, alasan: d === 0 ? null : "lainnya" });
  }
  return { o, b };
}

describe("pola perlu dicek", () => {
  it("selisih_berulang_terdeteksi_ditandai_sekali_dan_kejadian_baru_muncul_lagi", () => dalamTx(async (tx, k, u) => {
    const { b } = await siapkanSelisih(tx, k, [-10, -8, -12]);
    const awal = await bacaPerluDicek(tx, k, SEKARANG);
    expect(awal.belum.map((p) => p.pola)).toEqual(["selisih"]);
    const p = { klinikId: k, penggunaId: u };
    await expect(tandaiPola(tx, p, { pola: "selisih", kunci: "palsu", hasil: "wajar" }, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await tandaiPola(tx, p, { pola: "selisih", kunci: awal.belum[0].kunci, hasil: "ditindak" }, SEKARANG);
    await expect(tandaiPola(tx, p, { pola: "selisih", kunci: awal.belum[0].kunci, hasil: "wajar" }, SEKARANG)).rejects.toMatchObject({ kode: "SUDAH_DITANDAI" });
    const sesudah = await bacaPerluDicek(tx, k, SEKARANG);
    expect(sesudah.belum).toEqual([]);
    expect(sesudah.sudah).toEqual([{ pola: "selisih", judul: "Selisih opname berulang", obyek: "Paracetamol 500 mg", hasil: "ditindak" }]);
    // Tercatat atas nama pengguna di Catatan aktivitas, jenis Perlu dicek.
    const { baris } = await bacaAktivitas(tx, k, false, { q: "", orang: "", jenis: "cek", dari: "", sampai: "" });
    expect(baris[0]).toMatchObject({ jenis: "cek", apa: "Selisih opname berulang · Paracetamol 500 mg", sebelum: "Perlu dicek", sesudah: "Sudah ditindak" });
    // Opname keempat yang juga kurang = kejadian baru: muncul lagi.
    const [op] = await tx.insert(opname).values({ klinikId: k, judul: "Opname 4", tanggal: "2026-10-28", lingkup: "semua", jumlahBatch: 1, status: "disetujui" }).returning();
    await tx.insert(opnameBaris).values({ klinikId: k, opnameId: op.id, batchId: b.id, menurutCatatan: "100", diLemari: "95", harga: 200, alasan: "lainnya" });
    expect((await bacaPerluDicek(tx, k, SEKARANG)).belum.map((x) => x.pola)).toEqual(["selisih"]);
  }));

  it("tanpa_pola_bila_opname_kurang_dari_tiga_atau_ada_yang_cocok", () => dalamTx(async (tx, k) => {
    await siapkanSelisih(tx, k, [-10, -8]);
    expect(await deteksiPola(tx, k, SEKARANG)).toEqual([]);
  }));

  it("harga_dan_koreksi_terdeteksi_milik_klinik_lain_tidak", () => dalamTx(async (tx, k, u) => {
    const [o] = await tx.insert(obat).values({ klinikId: k, nama: "Oralit", golonganObat: "bebas", satuanJual: "sachet" }).returning();
    for (const [h, mulai] of [[3000, "2026-10-01"], [4500, "2026-11-25"]] as const) {
      await tx.insert(hargaBeli).values({ klinikId: k, obatId: o.id, tempatBeli: "Apotek", harga: h, mulai, oleh: u });
    }
    for (let i = 0; i < 2; i++) await catatAktivitas(tx, { klinikId: k, penggunaId: u, jenis: "Koreksi", objekJenis: "kunjungan", objekId: null, apa: "Koreksi kunjungan", waktu: SEKARANG });
    const pola = await deteksiPola(tx, k, SEKARANG);
    expect(pola.map((p) => p.pola)).toEqual(["harga", "koreksi"]);
    expect(pola[1].obyek).toBe("Pak Wisnu");
    expect(await deteksiPola(tx, crypto.randomUUID(), SEKARANG)).toEqual([]);
  }));
});
