import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { opnameBaris } from "../../db/schema/opname";
import { bacaStokObat } from "./baca";
import { catatMutasi } from "./mutasi";
import { ajukanOpname, bacaRiwayatOpname, daftarBatchOpname, opnameBulanIni, opnameTerakhir, persediaanAwal, putuskanOpname } from "./opname";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
const SEKARANG = new Date("2026-11-30T03:00:00Z");
class Rollback extends Error {}
const PERAWAT = crypto.randomUUID();
const KEUANGAN = crypto.randomUUID();
async function dalamTx(fn: (tx: Tx, k: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (tx) => { await fn(tx as unknown as Tx, k); throw new Rollback(); }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
/** Dua batch: PCT (stok 100, Rp 200) dan AMX (stok 58, Rp 900). */
async function siapkan(tx: Tx, k: string) {
  const [o1] = await tx.insert(obat).values({ klinikId: k, nama: "Paracetamol", golonganObat: "bebas", satuanJual: "tablet" }).returning();
  const [o2] = await tx.insert(obat).values({ klinikId: k, nama: "Amoksisilin", golonganObat: "keras", satuanJual: "kapsul" }).returning();
  const [b1] = await tx.insert(batch).values({ klinikId: k, obatId: o1.id, noBatch: "P1", ed: "2027-06-01", hargaBeli: 200 }).returning();
  const [b2] = await tx.insert(batch).values({ klinikId: k, obatId: o2.id, noBatch: "A1", ed: "2027-06-01", hargaBeli: 900, lokasi: "ruang_periksa" }).returning();
  for (const [b, n] of [[b1, 100], [b2, 58]] as const) {
    await catatMutasi(tx, { klinikId: k, batchId: b.id, jenis: "masuk", jumlah: n, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
  }
  return { b1, b2 };
}
const hitung = (b: { id: string }, menurut: number, diLemari: number, alasan: "rusak" | null = null) =>
  ({ batchId: b.id, menurutCatatan: menurut, diLemari, alasan, catatan: null });
const P = (k: string) => ({ klinikId: k, penggunaId: PERAWAT });
const K = (k: string) => ({ klinikId: k, penggunaId: KEUANGAN });

describe("opname", () => {
  it("daftar_batch_menurut_lingkup_dan_tanpa_karantina_atau_kosong", () => dalamTx(async (tx, k) => {
    const { b1 } = await siapkan(tx, k);
    expect((await daftarBatchOpname(tx, k, "semua")).map((b) => b.noBatch)).toEqual(["P1", "A1"]);
    expect((await daftarBatchOpname(tx, k, "semua")).map((b) => b.obatId)).toEqual([expect.any(String), expect.any(String)]); // dipakai nama obat yang membuka profil
    expect((await daftarBatchOpname(tx, k, "ruang_periksa")).map((b) => b.noBatch)).toEqual(["A1"]);
    await tx.update(batch).set({ status: "KARANTINA" }).where(eq(batch.id, b1.id));
    expect((await daftarBatchOpname(tx, k, "semua")).map((b) => b.noBatch)).toEqual(["A1"]);
    expect(await daftarBatchOpname(tx, crypto.randomUUID(), "semua")).toEqual([]);
  }));

  it("tanpa_selisih_langsung_disetujui_dan_mencatat_nilai_persediaan", () => dalamTx(async (tx, k) => {
    const { b1, b2 } = await siapkan(tx, k);
    const h = await ajukanOpname(tx, P(k), { lingkup: "semua", tambahan: false, hitungan: [hitung(b1, 100, 100), hitung(b2, 58, 58)] }, SEKARANG);
    expect(h).toMatchObject({ status: "disetujui", selisih: 0 });
    const [r] = await bacaRiwayatOpname(tx, k);
    expect(r).toMatchObject({ judul: "Opname November", status: "disetujui", nilaiSelisih: 0, nilaiPersediaan: 100 * 200 + 58 * 900, jumlahBatch: 2 });
    expect(r.cocok).toHaveLength(2);
    expect(await persediaanAwal(tx, k, "2026-12-01")).toBe(72_200);
    expect(await persediaanAwal(tx, k, "2026-11-30")).toBeNull();
  }));

  it("selisih_menunggu_stok_belum_berubah_lalu_disetujui_jadi_mutasi_bukan_timpaan", () => dalamTx(async (tx, k) => {
    const { b1, b2 } = await siapkan(tx, k);
    const h = await ajukanOpname(tx, P(k), { lingkup: "semua", tambahan: false, hitungan: [hitung(b1, 100, 90, "rusak"), hitung(b2, 58, 60, "rusak")] }, SEKARANG);
    expect(h).toMatchObject({ status: "menunggu", selisih: 2 });
    expect((await bacaStokObat(k, SEKARANG, tx)).reduce((n, o) => n + o.stok, 0)).toBe(158);
    // Stok bergerak sesudah dihitung (keluar 5): selisih tetap diterapkan sebagai delta, bukan menimpa ke 90.
    await catatMutasi(tx, { klinikId: k, batchId: b1.id, jenis: "keluar_resep", jumlah: -5, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
    await putuskanOpname(tx, K(k), h.id, { setuju: true }, SEKARANG);
    const sisa = Object.fromEntries((await bacaStokObat(k, SEKARANG, tx)).map((o) => [o.nama, o.stok]));
    expect(sisa).toEqual({ Paracetamol: 85, Amoksisilin: 60 });
    const [r] = await bacaRiwayatOpname(tx, k);
    expect(r).toMatchObject({ status: "disetujui", diputuskanOleh: "—", nilaiSelisih: -10 * 200 + 2 * 900 });
    expect(r.selisih.map((s) => s.noBatch)).toEqual(expect.arrayContaining(["P1", "A1"]));
    expect(r.selisih.every((s) => s.obatId)).toBe(true);
    expect(await opnameTerakhir(tx, k)).toMatchObject({ tanggal: "2026-11-30", selisih: 2, nilai: -200 });
    const jenis = await tx.select({ j: mutasiStok.jenis }).from(mutasiStok).where(eq(mutasiStok.dokumenId, h.id));
    expect(jenis.map((x) => x.j)).toEqual(["penyesuaian", "penyesuaian"]);
  }));

  it("pengaju_tidak_boleh_menyetujui_sendiri_dan_tidak_bisa_dua_kali", () => dalamTx(async (tx, k) => {
    const { b1, b2 } = await siapkan(tx, k);
    const h = await ajukanOpname(tx, P(k), { lingkup: "semua", tambahan: false, hitungan: [hitung(b1, 100, 99, "rusak"), hitung(b2, 58, 58)] }, SEKARANG);
    await expect(putuskanOpname(tx, P(k), h.id, { setuju: true }, SEKARANG)).rejects.toMatchObject({ kode: "SETUJUI_SENDIRI" });
    await expect(putuskanOpname(tx, K(k), h.id, { setuju: false }, SEKARANG)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" }); // tolak wajib beralasan
    await putuskanOpname(tx, K(k), h.id, { setuju: false, alasan: "Hitung ulang" }, SEKARANG);
    await expect(putuskanOpname(tx, K(k), h.id, { setuju: true }, SEKARANG)).rejects.toMatchObject({ kode: "TAHAP_TIDAK_SESUAI" });
    expect((await bacaStokObat(k, SEKARANG, tx)).reduce((n, o) => n + o.stok, 0)).toBe(158); // ditolak: stok tidak berubah
    expect((await bacaRiwayatOpname(tx, k))[0]).toMatchObject({ status: "ditolak", alasanTolak: "Hitung ulang" });
  }));

  it("opname_milik_klinik_lain_tidak_terjangkau", () => dalamTx(async (tx, k) => {
    const { b1, b2 } = await siapkan(tx, k);
    const h = await ajukanOpname(tx, P(k), { lingkup: "semua", tambahan: false, hitungan: [hitung(b1, 100, 99, "rusak"), hitung(b2, 58, 58)] }, SEKARANG);
    await expect(putuskanOpname(tx, K(crypto.randomUUID()), h.id, { setuju: true }, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    expect(await bacaRiwayatOpname(tx, crypto.randomUUID())).toEqual([]);
  }));

  it("hitungan_ditolak_bila_tidak_lengkap_asing_ganda_basi_atau_tanpa_alasan", () => dalamTx(async (tx, k) => {
    const { b1, b2 } = await siapkan(tx, k);
    const kirim = (hitungan: ReturnType<typeof hitung>[], lingkup: "semua" | "gudang" = "semua") => ajukanOpname(tx, P(k), { lingkup, tambahan: false, hitungan }, SEKARANG);
    await expect(kirim([hitung(b1, 100, 100)])).rejects.toMatchObject({ kode: "OPNAME_TIDAK_SAH" }); // batch belum dihitung
    await expect(kirim([hitung(b1, 100, 100), hitung(b2, 58, 58), hitung({ id: crypto.randomUUID() }, 1, 1)])).rejects.toMatchObject({ kode: "OPNAME_TIDAK_SAH" }); // batch asing
    await expect(kirim([hitung(b1, 100, 100), hitung(b1, 100, 100)])).rejects.toMatchObject({ kode: "OPNAME_TIDAK_SAH" }); // ganda
    await expect(kirim([hitung(b1, 100, 100), hitung(b2, 58, 58)], "gudang")).rejects.toMatchObject({ kode: "OPNAME_TIDAK_SAH" }); // di luar lingkup
    await expect(kirim([hitung(b1, 100, 100), hitung(b2, 57, 57)])).rejects.toMatchObject({ kode: "STOK_BERUBAH" });
    await expect(kirim([hitung(b1, 100, 90), hitung(b2, 58, 58)])).rejects.toMatchObject({ kode: "OPNAME_TIDAK_SAH" }); // selisih tanpa alasan
    expect(await bacaRiwayatOpname(tx, k)).toEqual([]);
  }));

  it("opname_bulanan_tidak_diulang_tapi_tambahan_boleh_dan_yang_ditolak_tidak_dihitung", () => dalamTx(async (tx, k) => {
    const { b1, b2 } = await siapkan(tx, k);
    const sama = [hitung(b1, 100, 100), hitung(b2, 58, 58)];
    await ajukanOpname(tx, P(k), { lingkup: "semua", tambahan: false, hitungan: sama }, SEKARANG);
    await expect(ajukanOpname(tx, P(k), { lingkup: "semua", tambahan: false, hitungan: sama }, SEKARANG)).rejects.toMatchObject({ kode: "OPNAME_SUDAH_ADA" });
    await ajukanOpname(tx, P(k), { lingkup: "semua", tambahan: true, hitungan: sama }, SEKARANG);
    const riwayat = await bacaRiwayatOpname(tx, k);
    expect(riwayat.map((r) => r.judul).sort()).toEqual(["Opname November", "Opname tambahan November"]);
    expect(opnameBulanIni(riwayat, "2026-11-30")?.judul).toBe("Opname November");
    expect(opnameBulanIni(riwayat, "2026-12-01")).toBeNull();
  }));

  it("baris_hitung_tidak_bisa_diubah", () => dalamTx(async (tx, k) => {
    const { b1, b2 } = await siapkan(tx, k);
    await ajukanOpname(tx, P(k), { lingkup: "semua", tambahan: false, hitungan: [hitung(b1, 100, 100), hitung(b2, 58, 58)] }, SEKARANG);
    await expect(tx.transaction(async (t) => { await t.update(opnameBaris).set({ diLemari: "1" }).where(eq(opnameBaris.klinikId, k)); })).rejects.toThrow();
  }));
});
