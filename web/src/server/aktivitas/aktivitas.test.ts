import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { pengguna } from "../../db/schema/orang";
import { catatAktivitas } from "../audit/catat";
import { bacaAktivitas, catatEkspor } from "./baca";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", namaPendek: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const KOSONG = { q: "", orang: "", jenis: "" as const, dari: "", sampai: "" };

describe("catatan aktivitas", () => {
  it("baris_klinis_disembunyikan_dan_tidak_bisa_dicari_oleh_pembaca_tanpa_hak", () => dalamTx(async (tx, k, u) => {
    await catatAktivitas(tx, { klinikId: k, penggunaId: u, jenis: "Data pasien", objekJenis: "pasien", objekId: null, apa: "Pasien Aisyah (2201) ditambahkan", sebelum: "Tidak ada", sesudah: "Amoksisilin", alasan: "Gatal", isiKlinis: true });
    await catatAktivitas(tx, { klinikId: k, penggunaId: null, jenis: "Talangan", objekJenis: "x", objekId: null, apa: "Ganti talangan PB-1", sebelum: { nilai: 100 }, sesudah: "Diganti" });
    const perawat = await bacaAktivitas(tx, k, true, KOSONG);
    expect(perawat.total).toBe(2);
    expect(perawat.baris.find((b) => b.jenis === "mahasiswi")).toMatchObject({ apa: "Pasien Aisyah (2201) ditambahkan", sebelum: "Tidak ada", sesudah: "Amoksisilin", alasan: "Gatal", tersembunyi: false });

    const keuangan = await bacaAktivitas(tx, k, false, KOSONG);
    const klinis = keuangan.baris.find((b) => b.jenis === "mahasiswi")!;
    expect(klinis).toMatchObject({ apa: "Perubahan data kesehatan", sebelum: null, sesudah: null, alasan: null, tersembunyi: true });
    expect(JSON.stringify(keuangan)).not.toMatch(/Aisyah|Amoksisilin|Gatal/);
    // Pencarian tidak boleh membocorkan isi baris klinis.
    expect((await bacaAktivitas(tx, k, false, { ...KOSONG, q: "Amoksisilin" })).baris).toHaveLength(0);
    expect((await bacaAktivitas(tx, k, true, { ...KOSONG, q: "Amoksisilin" })).baris).toHaveLength(1);
    // Nilai objek tampil sebagai teks; pelaku sistem = SEDIA.
    expect(keuangan.baris.find((b) => b.jenis === "talangan")).toMatchObject({ orang: "SEDIA", sebelum: "Nilai: Rp 100" });
  }));

  it("saringan_orang_jenis_tanggal_dan_ekspor_tercatat", () => dalamTx(async (tx, k, u) => {
    await catatAktivitas(tx, { klinikId: k, penggunaId: u, jenis: "Belanja", objekJenis: "x", objekId: null, apa: "PB-2611-01 diajukan" });
    await catatAktivitas(tx, { klinikId: k, penggunaId: null, jenis: "Stok opname", objekJenis: "x", objekId: null, apa: "Batch lewat ED" });
    expect((await bacaAktivitas(tx, k, true, { ...KOSONG, orang: "sistem" })).baris.map((b) => b.jenis)).toEqual(["opname"]);
    expect((await bacaAktivitas(tx, k, true, { ...KOSONG, orang: u })).baris.map((b) => b.jenis)).toEqual(["belanja"]);
    expect((await bacaAktivitas(tx, k, true, { ...KOSONG, jenis: "belanja" })).baris).toHaveLength(1);
    expect((await bacaAktivitas(tx, k, true, { ...KOSONG, dari: "2000-01-01", sampai: "2000-01-02" })).baris).toHaveLength(0);
    expect((await bacaAktivitas(tx, k, true, { ...KOSONG, orang: "bukan-uuid" })).baris).toHaveLength(2);
    await catatEkspor(tx, k, u, 2);
    const log = (await bacaAktivitas(tx, k, true, { ...KOSONG, jenis: "akses" })).baris[0];
    expect([log.apa, log.sesudah, log.orang]).toEqual(["Ekspor catatan aktivitas", "2 baris (CSV)", "Ns. Laila"]);
  }));
});
