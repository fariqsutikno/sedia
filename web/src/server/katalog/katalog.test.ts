import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { pemasok } from "../../db/schema/pengadaan";
import { KUNCI_IZIN, type IzinPenuh, type Level } from "../auth/izin";
import { daftarObatKatalog, profilObat, profilPemasok } from "./baca";
import { bacaAcuanPenyakit, bacaPenyakitKlinik, isiPenyakitBawaan, kodeAktif } from "./penyakit";
import { kerjakanKatalog } from "./ubah";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
const izin = (o: Partial<Record<(typeof KUNCI_IZIN)[number], Level>>): IzinPenuh => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
const PERAWAT = izin({ stok: "kerjakan" });
const KEUANGAN = izin({ stok: "lihat" });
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
const lewat = (tx: Tx, k: string, u: string, i: IzinPenuh, jenis: string, aksi: string, badan: object) => kerjakanKatalog(tx as never, { klinikId: k, penggunaId: u, izin: i }, jenis, aksi, badan);
const OBAT = { nama: "Parasetamol 500 mg", zat_aktif: "Parasetamol", kekuatan: "500 mg", bentuk: "tablet", satuan: "tablet", golongan: "bebas" };

describe("katalog", () => {
  it("hanya_pemegang_hak_stok_kerjakan_boleh_mengubah", () => dalamTx(async (tx, k, u) => {
    await expect(lewat(tx, k, u, KEUANGAN, "obat", "tambah", OBAT)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(tx, k, u, PERAWAT, "lain", "tambah", OBAT)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("tambah_ubah_golongan_tercatat_arsip_pulihkan_dan_tanpa_perubahan_tidak_menulis", () => dalamTx(async (tx, k, u) => {
    const { id } = await lewat(tx, k, u, PERAWAT, "obat", "tambah", OBAT);
    await lewat(tx, k, u, PERAWAT, "obat", "ubah", { ...OBAT, id });
    await lewat(tx, k, u, PERAWAT, "obat", "ubah", { ...OBAT, id, golongan: "keras" });
    const p = await profilObat(tx, k, id, new Date("2026-11-09T03:00:00Z"));
    expect(p?.obat.golonganObat).toBe("keras");
    expect(p?.riwayat.map((r) => r.apa)).toEqual(["Parasetamol 500 mg: Golongan: Obat bebas → Obat keras", "Obat Parasetamol 500 mg ditambahkan"]);
    await lewat(tx, k, u, PERAWAT, "obat", "arsip", { id });
    expect((await daftarObatKatalog(tx, k, new Date()))[0].aktif).toBe(false);
    await lewat(tx, k, u, PERAWAT, "obat", "pulihkan", { id });
    expect((await tx.select().from(obat).where(eq(obat.id, id)))[0].aktif).toBe(true);
    expect((await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k))).filter((c) => c.jenis === "Katalog")).toHaveLength(4);
  }));

  it("pemasok_hp_divalidasi_dan_klinik_lain_tidak_bisa_mengubah", () => dalamTx(async (tx, k, u) => {
    const dasar = { nama: "Apotek Uji", jenis: "apotek_rekanan", alamat: "Jl. A", min_order: 100000, lama_kirim: 2 };
    await expect(lewat(tx, k, u, PERAWAT, "pemasok", "tambah", { ...dasar, telepon: "12345" })).rejects.toThrow("No. HP harus diawali 08, 10–13 angka.");
    const { id } = await lewat(tx, k, u, PERAWAT, "pemasok", "tambah", { ...dasar, telepon: "+62 812-3456-7890" });
    expect((await tx.select().from(pemasok).where(eq(pemasok.id, id)))[0].teleponWa).toBe("081234567890");
    expect((await profilPemasok(tx, k, id))?.pemasok.nama).toBe("Apotek Uji");
    expect(await profilPemasok(tx, crypto.randomUUID(), id)).toBeNull();
    await expect(lewat(tx, crypto.randomUUID(), u, PERAWAT, "pemasok", "ubah", { ...dasar, id, telepon: "" })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("pemasok_npwp_opsional_15_atau_16_angka_disimpan_sebagai_angka", () => dalamTx(async (tx, k, u) => {
    const dasar = { nama: "Apotek Uji", jenis: "apotek_rekanan", telepon: "081234567890" };
    await expect(lewat(tx, k, u, PERAWAT, "pemasok", "tambah", { ...dasar, npwp: "12345" })).rejects.toThrow("NPWP harus 15 atau 16 angka.");
    const { id } = await lewat(tx, k, u, PERAWAT, "pemasok", "tambah", { ...dasar, npwp: "01.357.924.6-801.000" });
    expect((await tx.select().from(pemasok).where(eq(pemasok.id, id)))[0].npwp).toBe("013579246801000");
    await lewat(tx, k, u, PERAWAT, "pemasok", "ubah", { ...dasar, id, npwp: "" });
    expect((await tx.select().from(pemasok).where(eq(pemasok.id, id)))[0].npwp).toBeNull();
  }));

  it("penyakit_tambah_ubah_paket_validasi_arsip_dan_acuan_pemeriksaan", () => dalamTx(async (tx, k, u) => {
    const { id: pct } = await lewat(tx, k, u, PERAWAT, "obat", "tambah", OBAT);
    const { id: keras } = await lewat(tx, k, u, PERAWAT, "obat", "tambah", { ...OBAT, nama: "Amoksisilin 500 mg", golongan: "keras" });
    const P = { kode: "j06.9", nama: "Batuk pilek", medis: "ISPA", pemicu: "  Batuk   PILEK ", paket: [{ obat_id: pct, jumlah: 10 }] };
    await expect(lewat(tx, k, u, KEUANGAN, "penyakit", "tambah", P)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(tx, k, u, PERAWAT, "penyakit", "tambah", { ...P, kode: "XX" })).rejects.toMatchObject({ kode: "KATALOG_TIDAK_SAH" });
    await expect(lewat(tx, k, u, PERAWAT, "penyakit", "tambah", { ...P, paket: [{ obat_id: keras, jumlah: 1 }] })).rejects.toMatchObject({ kode: "KATALOG_TIDAK_SAH" }); // obat keras
    await expect(lewat(tx, k, u, PERAWAT, "penyakit", "tambah", { ...P, paket: [{ obat_id: crypto.randomUUID(), jumlah: 1 }] })).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" }); // obat klinik lain
    await expect(lewat(tx, k, u, PERAWAT, "penyakit", "tambah", { ...P, paket: [{ obat_id: pct, jumlah: 0 }] })).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    const { id } = await lewat(tx, k, u, PERAWAT, "penyakit", "tambah", P);
    await expect(lewat(tx, k, u, PERAWAT, "penyakit", "tambah", P)).rejects.toMatchObject({ kode: "KATALOG_TIDAK_SAH" }); // kode ganda

    let [p] = await bacaPenyakitKlinik(tx, k, new Date());
    expect(p).toMatchObject({ kode: "J06.9", pemicu: "batuk pilek", aktif: true });
    expect(p.paket.map((x) => [x.nama, x.jumlah])).toEqual([["Parasetamol 500 mg", 10]]);
    expect((await bacaAcuanPenyakit(tx, k, new Date())).paket["J06.9"]).toEqual([{ nama: "Parasetamol 500 mg", jumlah: 10 }]);

    await lewat(tx, k, u, PERAWAT, "penyakit", "ubah", { ...P, id, kode: "ABAIKAN", pemicu: "batuk pilek flu", paket: [{ obat_id: pct, jumlah: 6 }] });
    [p] = await bacaPenyakitKlinik(tx, k, new Date());
    expect(p).toMatchObject({ kode: "J06.9", pemicu: "batuk pilek flu" }); // kode tidak berubah
    expect(p.paket[0].jumlah).toBe(6);
    const log = await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.objekId, id));
    expect(log.map((l) => l.apa).join("|")).toContain("Paket saran obat: Parasetamol 500 mg 10 → Parasetamol 500 mg 6");

    // Obat diarsipkan: keluar dari acuan Pemeriksaan. Penyakit diarsipkan: tidak bisa dipilih, nama tetap terbaca.
    await lewat(tx, k, u, PERAWAT, "obat", "arsip", { id: pct });
    expect((await bacaAcuanPenyakit(tx, k, new Date())).paket["J06.9"]).toEqual([]);
    await lewat(tx, k, u, PERAWAT, "penyakit", "arsip", { id });
    expect((await kodeAktif(tx, k)).has("J06.9")).toBe(false);
    const acuan = await bacaAcuanPenyakit(tx, k, new Date());
    expect(acuan.penyakit).toEqual([]);
    expect(acuan.nama["J06.9"]).toBe("Batuk pilek");
    await lewat(tx, k, u, PERAWAT, "penyakit", "pulihkan", { id });
    expect((await kodeAktif(tx, k)).has("J06.9")).toBe(true);
    // Klinik lain tidak bisa mengubahnya.
    await expect(lewat(tx, crypto.randomUUID(), u, PERAWAT, "penyakit", "ubah", { ...P, id })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("isi_penyakit_bawaan_sekali_dan_paketnya_mengikuti_obat_klinik", () => dalamTx(async (tx, k, u) => {
    await lewat(tx, k, u, PERAWAT, "obat", "tambah", OBAT);
    await isiPenyakitBawaan(tx, k);
    await isiPenyakitBawaan(tx, k); // tidak ganda
    const semua = await bacaPenyakitKlinik(tx, k, new Date());
    expect(semua).toHaveLength(20);
    expect(semua.find((x) => x.kode === "R51")?.paket.map((x) => x.nama)).toEqual(["Parasetamol 500 mg"]);
    expect(semua.find((x) => x.kode === "K30")?.paket).toEqual([]); // Antasida tidak ada di katalog klinik ini
  }));
});
