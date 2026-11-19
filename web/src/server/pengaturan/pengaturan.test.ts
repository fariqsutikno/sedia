import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { tarifPada } from "../../lib/rumus/biaya";
import { KUNCI_IZIN, type IzinPenuh, type Level } from "../auth/izin";
import { bacaJejak, bacaNilai, bacaVersi, daftarTarif } from "./baca";
import { simpanBagian } from "./simpan";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const izin = (o: Partial<Record<(typeof KUNCI_IZIN)[number], Level>>): IzinPenuh => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
const PERAWAT = izin({ pemeriksaan: "kerjakan" });
const KEUANGAN = izin({ persetujuan_pesanan: "setujui" });
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "UKK Uji", profilFasilitas: "ukk" });
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const lewat = (tx: Tx, k: string, u: string, i: IzinPenuh, kunci: string, badan: object, tanggal = "2026-11-09T03:00:00Z") =>
  simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: i }, kunci, badan, new Date(tanggal));

describe("pengaturan", () => {
  it("hanya_pemilik_bagian_boleh_mengubah", () => dalamTx(async (tx, k, u) => {
    await expect(lewat(tx, k, u, KEUANGAN, "rujukan", { daftar: ["A"] })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(tx, k, u, PERAWAT, "jasa", { dasar: 1, tindakan: {} })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(tx, k, u, PERAWAT, "bukan_bagian", {})).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("ubah_menulis_nilai_versi_dan_catatan_nilai_sama_tidak_menulis", () => dalamTx(async (tx, k, u) => {
    expect(await lewat(tx, k, u, PERAWAT, "wakil", { maks: 6 })).toBe(false);
    expect(await lewat(tx, k, u, PERAWAT, "wakil", { maks: 8 })).toBe(true);
    expect((await bacaNilai(tx, k)).wakil.maks).toBe(8);
    const versi = (await bacaVersi(tx, k)).wakil;
    expect(versi).toHaveLength(1);
    expect(versi[0]).toMatchObject({ nomor: 1, apa: "6 → 8", berlakuMulai: "2026-11-09" });
    const jejak = (await bacaJejak(tx, k)).wakil;
    expect(jejak.apa).toBe("Diambilkan teman · Ubah jumlah maksimal: 6 → 8");
    expect((await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k))).filter((c) => c.jenis === "Pengaturan")).toHaveLength(1);
    await expect(lewat(tx, k, u, PERAWAT, "wakil", { maks: 21 })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
  }));

  it("wakil_obat_yang_boleh_bawaan_semua_bebas_obat_keras_ditolak_perubahan_tercatat", () => dalamTx(async (tx, k, u) => {
    const [para, ambro, keras] = await tx.insert(obat).values([
      { klinikId: k, nama: "Parasetamol 500 mg", golonganObat: "bebas", satuanJual: "tablet" },
      { klinikId: k, nama: "Ambroksol 30 mg", golonganObat: "bebas_terbatas", satuanJual: "tablet" },
      { klinikId: k, nama: "Amoksisilin 500 mg", golonganObat: "keras", satuanJual: "kapsul" },
    ]).returning();
    expect((await bacaNilai(tx, k)).wakil).toEqual({ maks: 6, obat: null });
    expect(await lewat(tx, k, u, PERAWAT, "wakil", { maks: 6, obat: [para.id] })).toBe(false); // sama dengan bawaan
    await expect(lewat(tx, k, u, PERAWAT, "wakil", { maks: 6, obat: [para.id, keras.id] })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
    await expect(lewat(tx, k, u, PERAWAT, "wakil", { maks: 6, obat: [crypto.randomUUID()] })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
    await expect(lewat(tx, k, u, KEUANGAN, "wakil", { maks: 6, obat: [ambro.id] })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    expect(await lewat(tx, k, u, PERAWAT, "wakil", { maks: 6, obat: [para.id, ambro.id] })).toBe(true);
    expect((await bacaNilai(tx, k)).wakil).toEqual({ maks: 6, obat: [para.id, ambro.id] });
    expect((await bacaJejak(tx, k)).wakil.apa).toBe("Diambilkan teman · Ubah obat yang boleh: — → Ambroksol 30 mg");
    expect(await lewat(tx, k, u, PERAWAT, "wakil", { maks: 8 })).toBe(true); // tanpa kunci obat, daftar dipertahankan
    expect((await bacaNilai(tx, k)).wakil).toEqual({ maks: 8, obat: [para.id, ambro.id] });
  }));

  it("daftar_pilihan_duplikat_ditolak_dan_aturan_tidak_boleh_kosong", () => dalamTx(async (tx, k, u) => {
    await expect(lewat(tx, k, u, PERAWAT, "rujukan", { daftar: ["A", "A"] })).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    await expect(lewat(tx, k, u, PERAWAT, "aturan", { daftar: [] })).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    await expect(lewat(tx, k, u, PERAWAT, "tindakan", { daftar: [] })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" }); // pindah ke Katalog › Tindakan
  }));

  it("tarif_berversi_kunjungan_lama_tetap_tarif_lama", () => dalamTx(async (tx, k, u) => {
    const bhp = (await bacaNilai(tx, k)).bhp;
    await lewat(tx, k, u, PERAWAT, "bhp", { bhp: { ...bhp, Nebulizer: 20000 } }, "2026-11-10T03:00:00Z");
    const versi = await daftarTarif(tx, k);
    expect(tarifPada(versi, "2026-11-09").bhp.Nebulizer).toBe(9000);
    expect(tarifPada(versi, "2026-11-10").bhp.Nebulizer).toBe(20000);
    expect(tarifPada(versi, "2026-11-10").jasaDasar).toBe(15000);
  }));

  it("ukk_menyimpan_npwp_angka_saja_dan_menolak_yang_salah", () => dalamTx(async (tx, k, u) => {
    await expect(lewat(tx, k, u, KEUANGAN, "ukk", { nama: "UKK Baru", alamat: "Jl. A", npwp: "123" })).rejects.toThrow("NPWP harus 15 atau 16 angka.");
    await lewat(tx, k, u, KEUANGAN, "ukk", { nama: "UKK Baru", alamat: "Jl. A", npwp: "12.345.678.9-012.345" });
    const [row] = await tx.select().from(klinik).where(eq(klinik.id, k));
    expect([row.nama, row.alamat, row.npwp]).toEqual(["UKK Baru", "Jl. A", "123456789012345"]);
  }));
});
