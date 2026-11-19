import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { catatanAktivitas } from "../../db/schema/audit";
import { izinEfektif } from "../auth/izin";
import { kerjakanAksiStok } from "./aksiStok";
import { bacaStokObat } from "./baca";
import { kembalikanKarantina, pindahKarantina } from "./karantina";
import { catatMutasi } from "./mutasi";
import { ajukanPengajuan, bacaPengajuan, pengajuanUntukPembaca, putuskanPengajuan } from "./pengajuan";
import { daftarBatchOpname } from "./opname";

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
const P = (k: string) => ({ klinikId: k, penggunaId: PERAWAT });
const K = (k: string) => ({ klinikId: k, penggunaId: KEUANGAN });
/** Satu batch Paracetamol: stok 100, Rp 200. */
async function siapkan(tx: Tx, k: string) {
  const [o] = await tx.insert(obat).values({ klinikId: k, nama: "Paracetamol", golonganObat: "bebas", satuanJual: "tablet" }).returning();
  const [b] = await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch: "P1", ed: "2027-06-01", hargaBeli: 200 }).returning();
  await catatMutasi(tx, { klinikId: k, batchId: b.id, jenis: "masuk", jumlah: 100, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
  return b;
}
const sisa = async (tx: Tx, k: string) => (await bacaStokObat(k, SEKARANG, tx)).reduce((n, o) => n + o.stok, 0);
const rusak = (batchId: string, jumlah: number) => ({ jenis: "rusak" as const, batchId, jumlah, alasan: "rusak" as const, catatan: "1 strip basah" });
const koreksi = (batchId: string, jumlah: number) => ({ jenis: "koreksi" as const, batchId, jumlah, alasan: "salah_hitung_lalu" as const, catatan: null });

describe("pengajuan stok", () => {
  it("rusak_menunggu_stok_belum_berubah_lalu_disetujui_orang_lain_jadi_mutasi_bertanda", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    const { id } = await ajukanPengajuan(tx, P(k), rusak(b.id, 8));
    expect(await sisa(tx, k)).toBe(100);
    const [menunggu] = await bacaPengajuan(tx, k);
    expect(menunggu).toMatchObject({ status: "menunggu", jenis: "rusak", jumlah: 8, menurutCatatan: 100, selisih: -8, nilai: 1_600, obat: "Paracetamol", noBatch: "P1" });

    await putuskanPengajuan(tx, K(k), id, { setuju: true });
    expect(await sisa(tx, k)).toBe(92);
    const [m] = await tx.select().from(mutasiStok).where(eq(mutasiStok.dokumenId, id));
    expect(m).toMatchObject({ jenis: "pemusnahan", jumlah: "-8.00", dokumenJenis: "lapor_rusak", createdBy: KEUANGAN });
    const [setelah] = await bacaPengajuan(tx, k);
    expect(setelah).toMatchObject({ status: "disetujui", diputuskanOleh: expect.any(String) });
    const catatan = await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k));
    expect(catatan.map((c) => c.jenis)).toEqual(expect.arrayContaining(["Stok opname", "Pemusnahan"]));
    const ajukan = catatan.find((c) => c.apa.startsWith("Ajukan lapor rusak"))!;
    expect(ajukan).toMatchObject({ alasan: "Rusak / basah: 1 strip basah", sebelum: { stok: 100 }, sesudah: { status: "menunggu", jumlah: 8 } });
  }));

  it("pengaju_tidak_bisa_menyetujui_sendiri_dan_stok_tidak_berubah", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    const { id } = await ajukanPengajuan(tx, P(k), rusak(b.id, 5));
    await expect(putuskanPengajuan(tx, P(k), id, { setuju: true })).rejects.toMatchObject({ kode: "SETUJUI_SENDIRI" });
    expect(await sisa(tx, k)).toBe(100);
  }));

  it("ditolak_wajib_beralasan_stok_tetap_dan_tidak_bisa_diputuskan_dua_kali", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    const { id } = await ajukanPengajuan(tx, P(k), rusak(b.id, 5));
    await expect(putuskanPengajuan(tx, K(k), id, { setuju: false })).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    await expect(putuskanPengajuan(tx, K(k), id, { setuju: false, alasan: "  " })).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    await putuskanPengajuan(tx, K(k), id, { setuju: false, alasan: "Hitung ulang dulu" });
    expect(await sisa(tx, k)).toBe(100);
    expect((await bacaPengajuan(tx, k))[0]).toMatchObject({ status: "ditolak", alasanTolak: "Hitung ulang dulu" });
    await expect(putuskanPengajuan(tx, K(k), id, { setuju: true })).rejects.toMatchObject({ kode: "TAHAP_TIDAK_SESUAI" });
  }));

  it("rusak_melebihi_isi_batch_atau_nol_ditolak", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    await expect(ajukanPengajuan(tx, P(k), rusak(b.id, 101))).rejects.toMatchObject({ kode: "PENGAJUAN_STOK_TIDAK_SAH" });
    await expect(ajukanPengajuan(tx, P(k), rusak(b.id, 0))).rejects.toMatchObject({ kode: "PENGAJUAN_STOK_TIDAK_SAH" });
    expect(await bacaPengajuan(tx, k)).toEqual([]);
  }));

  it("rusak_disetujui_saat_stok_sudah_keluar_membatalkan_seluruhnya", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    const { id } = await ajukanPengajuan(tx, P(k), rusak(b.id, 60));
    await catatMutasi(tx, { klinikId: k, batchId: b.id, jenis: "keluar_resep", jumlah: -50, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
    await expect(tx.transaction((t) => putuskanPengajuan(t as unknown as Tx, K(k), id, { setuju: true }))).rejects.toMatchObject({ kode: "STOK_TIDAK_CUKUP" });
    expect(await sisa(tx, k)).toBe(50);
    expect((await bacaPengajuan(tx, k))[0].status).toBe("menunggu");
  }));

  it("koreksi_diterapkan_sebagai_selisih_dari_catatan_bukan_timpaan", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    const { id } = await ajukanPengajuan(tx, P(k), koreksi(b.id, 90));
    expect((await bacaPengajuan(tx, k))[0]).toMatchObject({ jenis: "koreksi", selisih: -10, nilai: 2_000 });
    await catatMutasi(tx, { klinikId: k, batchId: b.id, jenis: "keluar_resep", jumlah: -5, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
    await putuskanPengajuan(tx, K(k), id, { setuju: true });
    expect(await sisa(tx, k)).toBe(85); // 100 − 5 keluar − 10 koreksi
    const [m] = await tx.select().from(mutasiStok).where(eq(mutasiStok.dokumenId, id));
    expect(m).toMatchObject({ jenis: "penyesuaian", jumlah: "-10.00", dokumenJenis: "koreksi_jumlah" });
  }));

  it("koreksi_sama_dengan_catatan_ditolak_dan_lebih_boleh", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    await expect(ajukanPengajuan(tx, P(k), koreksi(b.id, 100))).rejects.toMatchObject({ kode: "PENGAJUAN_STOK_TIDAK_SAH" });
    const { id } = await ajukanPengajuan(tx, P(k), koreksi(b.id, 104));
    await putuskanPengajuan(tx, K(k), id, { setuju: true });
    expect(await sisa(tx, k)).toBe(104);
  }));

  it("klinik_lain_tidak_melihat_dan_tidak_bisa_memutuskan_atau_mengajukan", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    const { id } = await ajukanPengajuan(tx, P(k), rusak(b.id, 5));
    const lain = crypto.randomUUID();
    expect(await bacaPengajuan(tx, lain)).toEqual([]);
    await expect(putuskanPengajuan(tx, { klinikId: lain, penggunaId: KEUANGAN }, id, { setuju: true })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(ajukanPengajuan(tx, { klinikId: lain, penggunaId: PERAWAT }, rusak(b.id, 5))).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    expect(await sisa(tx, k)).toBe(100);
  }));

  it("rupiah_dihapus_untuk_pembaca_tanpa_hak", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    await ajukanPengajuan(tx, P(k), rusak(b.id, 5));
    const [p] = await bacaPengajuan(tx, k);
    expect(pengajuanUntukPembaca(p, true).nilai).toBe(1_000);
    const tanpa = pengajuanUntukPembaca(p, false);
    expect("nilai" in tanpa || "harga" in tanpa).toBe(false);
  }));

  it("batch_karantina_tidak_bisa_diajukan", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    await pindahKarantina(tx, P(k), { batchId: b.id, alasan: "kedaluwarsa", catatan: null });
    await expect(ajukanPengajuan(tx, P(k), rusak(b.id, 5))).rejects.toMatchObject({ kode: "PENGAJUAN_STOK_TIDAK_SAH" });
  }));

  it("kolom_batas_di_basis_data_menolak_rusak_nol", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    await expect(tx.transaction((t) => t.execute(`insert into pengajuan_stok (klinik_id, jenis, batch_id, menurut_catatan, jumlah, harga, alasan) values ('${k}', 'rusak', '${b.id}', 10, 0, 1, 'rusak')` as never))).rejects.toThrow();
  }));
});

describe("karantina", () => {
  it("keluar_dari_stok_dan_daftar_opname_dicatat_dan_bisa_dikembalikan", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    await pindahKarantina(tx, P(k), { batchId: b.id, alasan: "kedaluwarsa", catatan: "lewat ED" });
    expect(await sisa(tx, k)).toBe(0);
    expect(await daftarBatchOpname(tx, k, "semua")).toEqual([]);
    expect((await tx.select().from(batch).where(eq(batch.id, b.id)))[0].status).toBe("KARANTINA");
    const a = (await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k))).find((c) => c.jenis === "Karantina")!;
    expect(a).toMatchObject({ alasan: "Kedaluwarsa: lewat ED", sebelum: { status: "SIAP_PAKAI" }, sesudah: { status: "KARANTINA" } });
    await expect(pindahKarantina(tx, P(k), { batchId: b.id, alasan: "lainnya", catatan: null })).rejects.toMatchObject({ kode: "TAHAP_TIDAK_SESUAI" });

    await kembalikanKarantina(tx, P(k), b.id, SEKARANG);
    expect(await sisa(tx, k)).toBe(100);
    await expect(kembalikanKarantina(tx, P(k), b.id, SEKARANG)).rejects.toMatchObject({ kode: "TAHAP_TIDAK_SESUAI" });
  }));

  it("klinik_lain_tidak_bisa_mengarantina_dan_batch_kosong_ditolak", () => dalamTx(async (tx, k) => {
    const b = await siapkan(tx, k);
    await expect(pindahKarantina(tx, { klinikId: crypto.randomUUID(), penggunaId: PERAWAT }, { batchId: b.id, alasan: "rusak", catatan: null })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await catatMutasi(tx, { klinikId: k, batchId: b.id, jenis: "keluar_resep", jumlah: -100, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
    await expect(pindahKarantina(tx, P(k), { batchId: b.id, alasan: "rusak", catatan: null })).rejects.toMatchObject({ kode: "PENGAJUAN_STOK_TIDAK_SAH" });
  }));
});

describe("hak akses aksi stok (dicek sebelum basis data disentuh)", () => {
  const sesi = (izin: Parameters<typeof izinEfektif>[1]) => ({ klinikId: "k", penggunaId: "u", izin: izinEfektif([], izin) });
  const coba = (izin: Parameters<typeof izinEfektif>[1], aksi: string) => kerjakanAksiStok(null as never, sesi(izin), aksi, {}, SEKARANG);
  it("keuangan_hanya_lihat_stok_tidak_bisa_mengajukan_atau_mengarantina", async () => {
    for (const aksi of ["ajukan", "karantina", "kembalikan"]) await expect(coba({ stok: "lihat", selisih_stok: "setujui" }, aksi)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  });
  it("perawat_tanpa_selisih_stok_tidak_bisa_memutuskan", async () => {
    await expect(coba({ stok: "kerjakan", opname: "kerjakan" }, "putuskan")).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  });
  it("aksi_asing_404", async () => {
    await expect(coba({ stok: "kerjakan" }, "hapus")).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  });
});
