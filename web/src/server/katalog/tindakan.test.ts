import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { pengguna } from "../../db/schema/orang";
import { tindakan } from "../../db/schema/tindakan";
import { namaTombolCepat } from "../../lib/tindakan";
import { KUNCI_IZIN, type IzinPenuh, type Level } from "../auth/izin";
import { bacaBaris } from "../biaya/baca";
import { tambahPasien } from "../pasien/pasien";
import * as a from "../pemeriksaan/antrean";
import { selesaikan, type Draf } from "../pemeriksaan/kunjungan";
import { bacaNilai } from "../pengaturan/baca";
import { simpanBagian } from "../pengaturan/simpan";
import { isiPenyakitBawaan } from "./penyakit";
import { daftarTindakan, isiTindakanBawaan } from "./tindakan";
import { kerjakanTindakan } from "./ubahTindakan";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
const izin = (o: Partial<Record<(typeof KUNCI_IZIN)[number], Level>>): IzinPenuh => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
const PERAWAT = izin({ stok: "kerjakan", pemeriksaan: "kerjakan" });
const KEUANGAN = izin({ stok: "lihat" });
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
const lewat = (tx: Tx, k: string, u: string, i: IzinPenuh, aksi: string, badan: object) => kerjakanTindakan(tx as never, { klinikId: k, penggunaId: u, izin: i }, aksi, badan);
const ISIAN = { icd9: "99.99", kategori: "Umum", boleh_oleh: "perawat_dokter", perlu_vital: false, tombol_cepat: true };
const TAMBAH = { nama: "Suntik vitamin", ...ISIAN };

describe("katalog tindakan", () => {
  it("keuangan_tidak_bisa_mengubah_dan_aksi_asing_ditolak", () => dalamTx(async (tx, k, u) => {
    await expect(lewat(tx, k, u, KEUANGAN, "tambah", TAMBAH)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(tx, k, u, PERAWAT, "hapus", TAMBAH)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("tambah_ubah_arsip_pulihkan_tercatat_dan_klinik_baru_terisi_dari_pilihan_lama", () => dalamTx(async (tx, k, u) => {
    const { id } = await lewat(tx, k, u, PERAWAT, "tambah", TAMBAH);
    const awal = await daftarTindakan(tx, k);
    expect(awal.map((t) => t.nama)).toEqual(["Kompres", "Rawat luka", "Nebulizer", "Cek gula darah", "Cek tensi ulang", "Istirahat di ruang UKK", "Edukasi", "Suntik vitamin"]);
    await lewat(tx, k, u, PERAWAT, "ubah", { ...ISIAN, id, icd9: "", perlu_vital: true });
    await lewat(tx, k, u, PERAWAT, "ubah", { ...ISIAN, id, icd9: "", perlu_vital: true }); // tanpa perubahan: tidak mencatat
    expect((await tx.select().from(tindakan).where(eq(tindakan.id, id)))[0]).toMatchObject({ icd9: null, perluVital: true, nama: "Suntik vitamin" });
    await lewat(tx, k, u, PERAWAT, "arsip", { id });
    expect(namaTombolCepat(await daftarTindakan(tx, k))).not.toContain("Suntik vitamin");
    await lewat(tx, k, u, PERAWAT, "pulihkan", { id });
    expect(namaTombolCepat(await daftarTindakan(tx, k))).toContain("Suntik vitamin");
    const jejak = (await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k))).filter((c) => c.jenis === "Katalog").map((c) => c.apa);
    expect(jejak).toHaveLength(4);
    expect(jejak).toContain("Suntik vitamin: Kode ICD-9-CM: 99.99 → —; Perlu tanda vital: tidak → ya");
  }));

  it("nama_ganda_ditolak_tanpa_beda_huruf_besar_dan_kode_icd9_divalidasi", () => dalamTx(async (tx, k, u) => {
    await lewat(tx, k, u, PERAWAT, "tambah", TAMBAH);
    await expect(lewat(tx, k, u, PERAWAT, "tambah", { ...TAMBAH, nama: "  suntik  VITAMIN " })).rejects.toThrow("Nama ini sudah ada");
    await expect(lewat(tx, k, u, PERAWAT, "tambah", { ...TAMBAH, nama: "nebulizer" })).rejects.toThrow("Nama ini sudah ada");
    await expect(lewat(tx, k, u, PERAWAT, "tambah", { ...TAMBAH, nama: "Lain", icd9: "ABC" })).rejects.toThrow("Kode ICD-9-CM tidak sah");
    await expect(lewat(tx, k, u, PERAWAT, "tambah", { ...TAMBAH, nama: "   " })).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
  }));

  it("klinik_lain_tidak_terlihat_dan_tidak_bisa_diubah", () => dalamTx(async (tx, k, u) => {
    const { id } = await lewat(tx, k, u, PERAWAT, "tambah", TAMBAH);
    const lain = crypto.randomUUID();
    await tx.insert(klinik).values({ id: lain, klinikId: lain, nama: "Klinik lain", profilFasilitas: "ukk" });
    const [ul] = await tx.insert(pengguna).values({ klinikId: lain, nama: "Ns. Lain", username: "lain", passwordHash: "x" }).returning();
    await expect(lewat(tx, lain, ul.id, PERAWAT, "arsip", { id })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    expect((await daftarTindakan(tx, lain)).map((t) => t.nama)).not.toContain("Suntik vitamin");
  }));

  it("geser_urutan_menukar_tetangga_aktif_dan_menentukan_urutan_tombol_cepat", () => dalamTx(async (tx, k, u) => {
    await lewat(tx, k, u, PERAWAT, "tambah", TAMBAH);
    const [kompres, rawat] = await daftarTindakan(tx, k);
    await lewat(tx, k, u, PERAWAT, "geser", { id: rawat.id, arah: "naik" });
    expect(namaTombolCepat(await daftarTindakan(tx, k)).slice(0, 2)).toEqual(["Rawat luka", "Kompres"]);
    await lewat(tx, k, u, PERAWAT, "geser", { id: kompres.id, arah: "naik" }); // sudah kedua: naik ke pertama
    expect(namaTombolCepat(await daftarTindakan(tx, k)).slice(0, 2)).toEqual(["Kompres", "Rawat luka"]);
  }));

  it("kunjungan_lama_tetap_terbaca_dan_tarif_tindakan_arsip_tidak_hilang", () => dalamTx(async (tx, k, u) => {
    await isiPenyakitBawaan(tx, k);
    await isiTindakanBawaan(tx, k);
    const p = { klinikId: k, penggunaId: u };
    const sekarang = new Date("2026-11-09T02:16:00Z");
    const mhs = await tambahPasien(k, { jenis: "mahasiswi", nomorIdentitas: "1", nama: "Aisyah", unit: "Prodi", sumber: "manual" }, [], u, tx);
    const { id } = await a.daftarkan(tx, p, mhs.id, sekarang);
    await a.panggil(tx, p, id, sekarang);
    const draf: Draf = { vital: {}, keluhan: "", kode: ["J06.9"], obat: [], tindakan: ["Nebulizer"], catatan: "", hasil: "kembali", hariSurat: 1, rujukTujuan: "", alasanRujuk: "", kabariWali: false };
    await selesaikan(tx, p, id, draf, sekarang);

    const nebu = (await lewat(tx, k, u, PERAWAT, "arsip", { id: (await daftarTindakan(tx, k)).find((t) => t.nama === "Nebulizer")!.id }));
    expect(nebu.id).toBeTruthy();
    const nilai = await bacaNilai(tx, k);
    expect(nilai.tindakan).not.toContain("Nebulizer");
    expect(nilai.tindakanCepat).not.toContain("Nebulizer");
    // Menyimpan tarif BHP dari tabel yang tak lagi memuat Nebulizer tidak menghapus tarifnya.
    await simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: izin({ pemeriksaan: "kerjakan" }) }, "bhp", { bhp: { Kompres: 2000 } }, sekarang);
    expect((await bacaNilai(tx, k)).bhp.Nebulizer).toBe(nilai.bhp.Nebulizer);
    const [baris] = await bacaBaris(tx, k, "2026-11-01", "2026-11-09", true);
    expect(baris.tindakan).toEqual(["Nebulizer"]);
  }));

  it("klinik_tanpa_baris_memakai_pilihan_lama_sebagai_cadangan_baca", () => dalamTx(async (tx, k) => {
    const nilai = await bacaNilai(tx, k);
    expect(nilai.tindakanCepat).toContain("Kompres");
    expect(await daftarTindakan(tx, k)).toEqual([]);
  }));
});
