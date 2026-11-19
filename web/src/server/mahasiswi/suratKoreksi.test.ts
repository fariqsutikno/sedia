import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { mutasiStok, obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { jejakSurat, koreksiKunjungan, kunjungan, kunjunganObat, pasien, suratKunjungan } from "../../db/schema/pasien";
import { penyakit } from "../../db/schema/penyakit";
import { PAKET_BAWAAN } from "../../db/seed/data";
import { keWire } from "../../lib/mahasiswi/wire";
import { izinEfektif } from "../auth/izin";
import { mulaiKunjungan, tambahPasien } from "../pasien/pasien";
import { cekSurat, terbitkanSurat } from "../pemeriksaan/surat";
import type { SesiMahasiswi } from "./hak";
import { simpanKoreksi } from "./koreksi";
import { bacaProfil } from "./profil";
import { ubahSurat } from "./suratRiwayat";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-16T03:00:00Z");
const NIM = "2023.03.2001";
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, perawat: SesiMahasiswi, keuangan: SesiMahasiswi) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (tx) => {
    const t = tx as unknown as Tx;
    const [u] = await t.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    const [w] = await t.insert(pengguna).values({ klinikId: k, nama: "Pak Wisnu", username: "wisnu", passwordHash: "x" }).returning();
    await t.insert(penyakit).values([{ klinikId: k, kode: "J00", nama: "Pilek", medis: "Nasofaringitis" }, { klinikId: k, kode: "R51", nama: "Sakit kepala", medis: "Cephalgia" }]);
    await fn(t, { klinikId: k, penggunaId: u.id, izin: izinEfektif([PAKET_BAWAAN.perawat.izin], {}) }, { klinikId: k, penggunaId: w.id, izin: izinEfektif([PAKET_BAWAAN.keuangan.izin], {}) });
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

/** Kunjungan selesai berhasil istirahat 2 hari, berobat Paracetamol 10, bersurat SK. */
async function kunjunganBersurat(tx: Tx, p: SesiMahasiswi, nim = NIM) {
  const orang = await tambahPasien(p.klinikId, { jenis: "mahasiswi", nomorIdentitas: nim, nama: "Aisyah Rahmawati", unit: "Prodi", sumber: "manual", alergi: [] }, [], p.penggunaId, tx);
  const k = await mulaiKunjungan(p.klinikId, { pasienId: orang.id, perawatId: p.penggunaId, mulai: SEKARANG }, tx);
  await tx.update(kunjungan).set({ status: "selesai", selesai: SEKARANG, kodePenyakit: ["J00"], hasil: "istirahat", hariSurat: 2 }).where(eq(kunjungan.id, k.id));
  const [o] = await tx.insert(obat).values({ klinikId: p.klinikId, nama: "Paracetamol", golonganObat: "bebas", satuanJual: "tablet" }).returning();
  await tx.insert(kunjunganObat).values({ klinikId: p.klinikId, kunjunganId: k.id, obatId: o.id, jumlah: "10", aturan: "3x1" });
  await terbitkanSurat(tx, { klinikId: p.klinikId, penggunaId: p.penggunaId }, k.id, "SK", SEKARANG);
  const [s] = await tx.select().from(suratKunjungan).where(eq(suratKunjungan.kunjunganId, k.id));
  return { nim, kunjunganId: k.id, surat: s };
}
const aktivitas = (tx: Tx, k: string) => tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k));
const riwayatDari = async (tx: Tx, p: SesiMahasiswi, nim = NIM) => (await bacaProfil(p, nim, tx)).klinis!.riwayat;

describe("surat dari riwayat: batal dan revisi", () => {
  it("batal_jadi_status_tercatat_dan_cek_publik_menunjukkan_dibatalkan", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId, surat } = await kunjunganBersurat(tx, p);
    expect(await ubahSurat(p, nim, kunjunganId, "batal", "  salah tulis lama istirahat ", tx)).toMatchObject({ status: "batal", revisi: 0 });
    expect(await cekSurat(surat.kodeCek, tx)).toMatchObject({ status: "batal", nomor: surat.nomor });
    expect(await tx.select().from(suratKunjungan).where(eq(suratKunjungan.id, surat.id))).toHaveLength(1); // bukan hapus
    expect((await riwayatDari(tx, p))[0].surat).toMatchObject({ status: "batal", nomor: surat.nomor });
    expect((await aktivitas(tx, p.klinikId)).find((a) => a.jenis === "Surat")).toMatchObject({ apa: `Batalkan surat istirahat · ${nim}`, alasan: "salah tulis lama istirahat", isiKlinis: true, sebelum: "Berlaku", sesudah: "Dibatalkan" });
  }));

  it("surat_batal_tidak_bisa_dibatalkan_atau_direvisi_lagi", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    await ubahSurat(p, nim, kunjunganId, "batal", "salah", tx);
    await expect(ubahSurat(p, nim, kunjunganId, "batal", "lagi", tx)).rejects.toMatchObject({ kode: "PEMERIKSAAN_TIDAK_SAH" });
    await expect(ubahSurat(p, nim, kunjunganId, "revisi", "lagi", tx)).rejects.toMatchObject({ kode: "PEMERIKSAAN_TIDAK_SAH" });
  }));

  it("revisi_bernomor_sama_akhiran_R_dan_kode_cek_lama_tetap_sah", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId, surat } = await kunjunganBersurat(tx, p);
    expect(await ubahSurat(p, nim, kunjunganId, "revisi", "lama istirahat jadi 3 hari", tx)).toMatchObject({ status: "berlaku", revisi: 1, nomor: `${surat.nomor}-R1` });
    expect(await ubahSurat(p, nim, kunjunganId, "revisi", "ralat tanggal", tx)).toMatchObject({ revisi: 2, nomor: `${surat.nomor}-R2` });
    expect(await cekSurat(surat.kodeCek, tx)).toMatchObject({ status: "berlaku", revisi: 2, nomor: `${surat.nomor}-R2` });
    const [asli] = await tx.select().from(suratKunjungan).where(eq(suratKunjungan.id, surat.id));
    expect(asli).toMatchObject({ nomor: surat.nomor, kodeCek: surat.kodeCek }); // baris surat tidak berubah
    expect((await tx.select().from(jejakSurat).where(eq(jejakSurat.suratId, surat.id))).map((j) => j.revisi).sort()).toEqual([1, 2]);
    await ubahSurat(p, nim, kunjunganId, "batal", "dibatalkan setelah revisi", tx);
    expect(await cekSurat(surat.kodeCek, tx)).toMatchObject({ status: "batal", revisi: 2 });
  }));

  it("alasan_wajib_dan_tidak_menulis_apa_apa", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId, surat } = await kunjunganBersurat(tx, p);
    expect(await ubahSurat(p, nim, kunjunganId, "batal", "   ", tx)).toEqual({ galat: { alasan: "Alasan wajib diisi." } });
    expect(await tx.select().from(jejakSurat).where(eq(jejakSurat.suratId, surat.id))).toHaveLength(0);
    expect((await aktivitas(tx, p.klinikId)).filter((a) => a.jenis === "Surat")).toHaveLength(0);
  }));

  it("keuangan_klinik_lain_dan_pasien_lain_tidak_bisa", () => dalamTx(async (tx, p, keuangan) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    const lain = await tambahPasien(p.klinikId, { jenis: "mahasiswi", nomorIdentitas: "2023.03.2999", nama: "Orang Lain", unit: "Prodi", sumber: "manual", alergi: [] }, [], p.penggunaId, tx);
    await expect(ubahSurat(keuangan, nim, kunjunganId, "batal", "x", tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(ubahSurat({ ...p, klinikId: crypto.randomUUID() }, nim, kunjunganId, "batal", "x", tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(ubahSurat(p, lain.nomorIdentitas, kunjunganId, "batal", "x", tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" }); // kunjungan milik pasien lain
    await expect(ubahSurat(p, nim, crypto.randomUUID(), "batal", "x", tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    expect(await tx.select().from(jejakSurat).where(eq(jejakSurat.klinikId, p.klinikId))).toHaveLength(0);
  }));

  it("jejak_append_only", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    await ubahSurat(p, nim, kunjunganId, "revisi", "ralat", tx);
    await expect(tx.execute(sql`update jejak_surat set alasan = 'x'`)).rejects.toMatchObject({ cause: { message: expect.stringMatching(/append-only/) } });
  }));
});

describe("koreksi kunjungan", () => {
  const koreksi = (p: SesiMahasiswi, nim: string, id: string, tx: Tx, m: Partial<Parameters<typeof simpanKoreksi>[3]> = {}) =>
    simpanKoreksi(p, nim, id, { kodePenyakit: "R51", obat: "Paracetamol 10", hasil: "Istirahat 2 hari", alasan: "salah pilih kode penyakit", ...m }, tx);

  it("menyimpan_versi_dan_riwayat_lama_tetap_tampil", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    expect(await koreksi(p, nim, kunjunganId, tx)).toEqual({ berubah: true });
    const [r] = await riwayatDari(tx, p);
    expect(r).toMatchObject({ kodePenyakit: ["R51"], namaPenyakit: ["Sakit kepala"], obatKoreksi: "Paracetamol 10", hasilKoreksi: "Istirahat 2 hari" });
    expect(r.koreksi).toMatchObject([{ oleh: "Ns. Laila", alasan: "salah pilih kode penyakit", sebelum: { penyakit: "Pilek (J00)", obat: "Paracetamol 10", hasil: "Istirahat 2 hari" } }]);
    const [asli] = await tx.select().from(kunjungan).where(eq(kunjungan.id, kunjunganId));
    expect(asli.kodePenyakit).toEqual(["J00"]); // baris kunjungan tidak diubah
    const [a] = (await aktivitas(tx, p.klinikId)).filter((x) => x.apa.startsWith("Koreksi kunjungan"));
    expect(a).toMatchObject({ apa: `Koreksi kunjungan Sen 16 Nov · ${nim}`, alasan: "salah pilih kode penyakit", isiKlinis: true, sebelum: { Penyakit: "Pilek (J00)" }, sesudah: { Penyakit: "Sakit kepala (R51)" } });
  }));

  it("koreksi_beruntun_berantai_dan_terbaru_dulu", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    await koreksi(p, nim, kunjunganId, tx);
    await koreksi(p, nim, kunjunganId, tx, { kodePenyakit: "R51", obat: "Paracetamol 6", hasil: "Kembali beraktivitas", alasan: "jumlah salah" });
    const [r] = await riwayatDari(tx, p);
    expect(r.koreksi).toHaveLength(2);
    expect(r.koreksi[0]).toMatchObject({ alasan: "jumlah salah", sebelum: { penyakit: "Sakit kepala (R51)", obat: "Paracetamol 10", hasil: "Istirahat 2 hari" } });
    expect(r.koreksi[1].sebelum.penyakit).toBe("Pilek (J00)");
    expect(r).toMatchObject({ obatKoreksi: "Paracetamol 6", hasilKoreksi: "Kembali beraktivitas" });
  }));

  it("tidak_menyentuh_stok_biaya_atau_obat_kunjungan", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    const hitung = async () => [(await tx.select().from(mutasiStok).where(eq(mutasiStok.klinikId, p.klinikId))).length, JSON.stringify(await tx.select().from(kunjunganObat).where(eq(kunjunganObat.kunjunganId, kunjunganId)))];
    const sebelum = await hitung();
    await koreksi(p, nim, kunjunganId, tx, { obat: "Antasida 3" });
    expect(await hitung()).toEqual(sebelum);
  }));

  it("alasan_wajib_kode_sah_dan_harus_ada_yang_berubah", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    expect(await koreksi(p, nim, kunjunganId, tx, { alasan: " " })).toMatchObject({ galat: { alasan: "Alasan wajib diisi." } });
    expect(await koreksi(p, nim, kunjunganId, tx, { hasil: "" })).toMatchObject({ galat: { hasil: expect.any(String) } });
    expect(await koreksi(p, nim, kunjunganId, tx, { kodePenyakit: "ZZZ" })).toMatchObject({ galat: { kodePenyakit: expect.any(String) } });
    expect(await koreksi(p, nim, kunjunganId, tx, { kodePenyakit: "J00" })).toMatchObject({ galat: { form: expect.any(String) } });
    expect(await tx.select().from(koreksiKunjungan).where(eq(koreksiKunjungan.klinikId, p.klinikId))).toHaveLength(0);
  }));

  it("keuangan_tidak_bisa_dan_tidak_melihat_koreksi_atau_surat", () => dalamTx(async (tx, p, keuangan) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    await koreksi(p, nim, kunjunganId, tx);
    await expect(koreksi(keuangan, nim, kunjunganId, tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    const json = JSON.stringify(keWire(await bacaProfil(keuangan, nim, tx)));
    for (const rahasia of ["koreksi", "salah pilih kode penyakit", "Sakit kepala", "surat"]) expect(json).not.toContain(rahasia);
  }));

  it("klinik_lain_dan_pasien_lain_tidak_cocok", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    await tambahPasien(p.klinikId, { jenis: "mahasiswi", nomorIdentitas: "2023.03.2999", nama: "Orang Lain", unit: "Prodi", sumber: "manual", alergi: [] }, [], p.penggunaId, tx);
    await expect(koreksi({ ...p, klinikId: crypto.randomUUID() }, nim, kunjunganId, tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(koreksi(p, "2023.03.2999", kunjunganId, tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    const [lain] = await tx.select().from(pasien).where(and(eq(pasien.klinikId, p.klinikId), eq(pasien.nomorIdentitas, "2023.03.2999")));
    expect(await riwayatDari(tx, p, lain.nomorIdentitas)).toEqual([]);
  }));

  it("versi_append_only", () => dalamTx(async (tx, p) => {
    const { nim, kunjunganId } = await kunjunganBersurat(tx, p);
    await koreksi(p, nim, kunjunganId, tx);
    await expect(tx.execute(sql`delete from koreksi_kunjungan`)).rejects.toMatchObject({ cause: { message: expect.stringMatching(/append-only/) } });
  }));
});
