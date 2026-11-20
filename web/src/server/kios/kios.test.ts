import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { eq } from "drizzle-orm";
import { pengguna } from "../../db/schema/orang";
import { antrean as antreanTabel } from "../../db/schema/pasien";
import { tambahPasien } from "../pasien/pasien";
import * as a from "../pemeriksaan/antrean";
import { ambilDiKios, cariUntukKios, jumlahMenunggu } from "./kios";
import { KUNCI_IZIN, type IzinPenuh } from "../auth/izin";
import { simpanBagian } from "../pengaturan/simpan";
import { bacaLayar } from "./layar";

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
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const orang = (tx: Tx, k: string, u: string, nim: string, o: object = {}) =>
  tambahPasien(k, { jenis: "mahasiswi", nomorIdentitas: nim, nama: `Mhs ${nim}`, unit: "Prodi", kamar: "A-1", sumber: "manual", ...o }, [], u, tx);

describe("kios dan layar", () => {
  it("cari_nim_persis_aktif_saja_dan_nomor_lama_tidak_dobel", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const m = await orang(tx, k, u, "2023.03.2532");
    await orang(tx, k, u, "2023.03.9999", { status: "alumni" });
    expect(await cariUntukKios(tx, k, "20230325 32".replace(" ", ""), SEKARANG)).toMatchObject({ nama: "Mhs 2023.03.2532", nomor: null });
    expect(await cariUntukKios(tx, k, "2023.03.9999", SEKARANG)).toBeNull();
    expect(await cariUntukKios(tx, k, "0000.00.0000", SEKARANG)).toBeNull();
    const n1 = await ambilDiKios(tx, p, { pasienId: m.id, keperluan: "Berobat" }, SEKARANG);
    expect(n1).toMatchObject({ nomor: "A-01", urutan: 1, sudahAda: false, menunggu: 1 });
    expect(await ambilDiKios(tx, p, { pasienId: m.id, keperluan: "Kontrol" }, SEKARANG)).toMatchObject({ nomor: "A-01", sudahAda: true });
    expect((await cariUntukKios(tx, k, "2023.03.2532", SEKARANG))?.nomor).toMatchObject({ nomor: "A-01", sudahAda: true });
    await expect(ambilDiKios(tx, p, { pasienId: m.id, keperluan: "Hobi" }, SEKARANG)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
  }));

  it("darurat_disisipkan_di_depan_nomor_biasa_dan_D_lebih_dulu_tetap_lebih_dulu", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const ids = [] as string[];
    for (const nim of ["1", "2", "3", "4"]) ids.push((await orang(tx, k, u, nim)).id);
    await ambilDiKios(tx, p, { pasienId: ids[0], keperluan: "Berobat" }, SEKARANG);
    await ambilDiKios(tx, p, { pasienId: ids[1], keperluan: "Berobat" }, SEKARANG);
    const d1 = await ambilDiKios(tx, p, { pasienId: ids[2], keperluan: "Darurat" }, SEKARANG);
    const d2 = await ambilDiKios(tx, p, { pasienId: ids[3], keperluan: "Darurat" }, SEKARANG);
    expect([d1.nomor, d1.urutan, d1.darurat, d2.nomor, d2.urutan]).toEqual(["D-01", 1, true, "D-02", 2]);
    const layar = await bacaLayar(tx, k, SEKARANG);
    expect(layar.berikutnya.map((b) => b.nomor)).toEqual(["D-01", "D-02", "A-01", "A-02"]);
    expect(layar.menunggu).toBe(4);
  }));

  it("diwakilkan_seri_W_pengambil_harus_mahasiswi_dan_layar_hanya_nomor", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const [sakit, teman] = [await orang(tx, k, u, "1"), await orang(tx, k, u, "2")];
    expect(await ambilDiKios(tx, p, { pasienId: sakit.id, keperluan: "Berobat", pengambilId: teman.id }, SEKARANG)).toMatchObject({ nomor: "W-01" });
    await expect(ambilDiKios(tx, p, { pasienId: teman.id, keperluan: "Berobat", pengambilId: crypto.randomUUID() }, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    const layar = await bacaLayar(tx, k, SEKARANG);
    expect(JSON.stringify(layar)).not.toMatch(/Mhs|Prodi|A-1|Diwakilkan|Berobat/);
    // dipanggil menampilkan nomor dan kali panggil
    const [ant] = await tx.select().from(antreanTabel).where(eq(antreanTabel.klinikId, k));
    await a.panggil(tx, p, ant.id, SEKARANG);
    expect((await bacaLayar(tx, k, SEKARANG)).dipanggil).toEqual({ nomor: "W-01", darurat: false, kali: 1 });
    expect(await jumlahMenunggu(tx, k, SEKARANG)).toBe(0);
  }));

  it("pengaturan_antre_judul_inisial_teks_dan_cara_masuk_menutup_kios", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const izin = { ...Object.fromEntries(KUNCI_IZIN.map((x) => [x, "none"])), pemeriksaan: "kerjakan" } as IzinPenuh;
    const m = await orang(tx, k, u, "7");
    await ambilDiKios(tx, p, { pasienId: m.id, keperluan: "Berobat" }, SEKARANG);
    const simpan = (badan: object) => simpanBagian(tx as never, { ...p, izin }, "antre", badan, SEKARANG);
    await simpan({ cara: "nomor", judul_tv: "UKK Putri", tampil: "inisial", teks_jalan: "Tenang ya" });
    const [ant] = await tx.select().from(antreanTabel).where(eq(antreanTabel.klinikId, k));
    await a.panggil(tx, p, ant.id, SEKARANG);
    const layar = await bacaLayar(tx, k, SEKARANG);
    expect(layar).toMatchObject({ unit: "UKK Putri", teksJalan: "Tenang ya", cara: "nomor", dipanggil: { nomor: "A-01", inisial: "M7" } });
    expect(JSON.stringify(layar)).not.toContain("Mhs 7"); // hanya dua huruf, bukan nama
    await expect(simpan({ cara: "asing", judul_tv: "", tampil: "nomor", teks_jalan: "" })).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    await simpan({ cara: "masuk", judul_tv: "", tampil: "nomor", teks_jalan: "" });
    await expect(ambilDiKios(tx, p, { pasienId: m.id, keperluan: "Kontrol" }, SEKARANG)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
  }));

  it("cari_mengembalikan_hanya_pasienId_nama_kamar_nomor", () => dalamTx(async (tx, k, u) => {
    await orang(tx, k, u, "55", { alamat: "Jl. Rahasia 1", hp: "0812000111", golonganDarah: "AB", alergi: ["Penisilin"], wali: { nama: "Ibu Rahasia" } });
    const hasil = await cariUntukKios(tx, k, "55", SEKARANG);
    expect(Object.keys(hasil!).sort()).toEqual(["kamar", "nama", "nomor", "pasienId"]);
    expect(JSON.stringify(hasil)).not.toMatch(/Rahasia|0812000111|Penisilin|AB/);
  }));

  it("ambil_menolak_tamu_klinik_lain_dan_alumni_juga_pengambilnya", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const ok = await orang(tx, k, u, "1");
    const tamu = await orang(tx, k, u, "2", { jenis: "tamu" });
    const alumni = await orang(tx, k, u, "3", { status: "alumni" });
    const lain = crypto.randomUUID();
    const [pLain] = await tx.insert(pengguna).values({ klinikId: lain, nama: "Ns. Lain", username: "lain", passwordHash: "x" }).returning();
    const asing = await orang(tx, lain, pLain.id, "4");
    for (const id of [tamu.id, alumni.id, asing.id]) await expect(ambilDiKios(tx, p, { pasienId: id, keperluan: "Berobat" }, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    for (const id of [tamu.id, alumni.id, asing.id]) await expect(ambilDiKios(tx, p, { pasienId: ok.id, keperluan: "Berobat", pengambilId: id }, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("layar_membawa_hijriah_dari_pengaturan_dan_tidak_pernah_nama_lengkap", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const izin = { ...Object.fromEntries(KUNCI_IZIN.map((x) => [x, "none"])), pemeriksaan: "kerjakan", persetujuan_pesanan: "setujui" } as IzinPenuh;
    const m = await orang(tx, k, u, "8");
    await ambilDiKios(tx, p, { pasienId: m.id, keperluan: "Berobat" }, SEKARANG);
    expect((await bacaLayar(tx, k, SEKARANG)).hijriah).toEqual({ tampil: false, geser: 0 });
    await simpanBagian(tx as never, { ...p, izin }, "kalender", { tampil: true, geser: -1 }, SEKARANG);
    const layar = await bacaLayar(tx, k, SEKARANG);
    expect(layar.hijriah).toEqual({ tampil: true, geser: -1 });
    expect(JSON.stringify(layar)).not.toContain("Mhs 8"); // tampil "nomor" bawaan
  }));
});
