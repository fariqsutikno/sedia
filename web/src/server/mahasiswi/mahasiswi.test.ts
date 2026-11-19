import { drizzle } from "drizzle-orm/postgres-js";
import { eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { pengguna } from "../../db/schema/orang";
import { pasien } from "../../db/schema/pasien";
import { PAKET_BAWAAN } from "../../db/seed/data";
import { JUMLAH_MAHASISWI_CONTOH } from "../../db/seed/mahasiswi";
import { seed } from "../../db/seed";
import { pecahNim } from "../../lib/mahasiswi/identitas";
import { PARAM_BAWAAN, type ParamDaftar } from "../../lib/mahasiswi/param";
import type { InputMahasiswi } from "../../lib/mahasiswi/validasi";
import { keWire } from "../../lib/mahasiswi/wire";
import { izinEfektif } from "../auth/izin";
import { cariPasienByNomor, mulaiKunjungan, tambahPasien } from "../pasien/pasien";
import { bacaRingkasan, daftarOrang } from "./daftar";
import type { SesiMahasiswi } from "./hak";
import { pratinjauImpor, terapkanImpor } from "./impor";
import { bacaProfil } from "./profil";
import { tambahMahasiswi, ubahBlok, ubahStatus } from "./ubah";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-16T03:00:00Z");
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, perawat: SesiMahasiswi, keuangan: SesiMahasiswi) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (tx) => {
    const t = tx as unknown as Tx;
    const [u] = await t.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    const [w] = await t.insert(pengguna).values({ klinikId: k, nama: "Pak Wisnu", username: "wisnu", passwordHash: "x" }).returning();
    // Hak dari paket bawaan yang sama dengan seed, bukan buatan tes.
    await fn(t, { klinikId: k, penggunaId: u.id, izin: izinEfektif([PAKET_BAWAAN.perawat.izin], {}) }, { klinikId: k, penggunaId: w.id, izin: izinEfektif([PAKET_BAWAAN.keuangan.izin], {}) });
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

let urut = 1000;
const masukan = (u: Partial<InputMahasiswi> = {}): InputMahasiswi => {
  const nim = u.nim ?? `2023.03.${++urut}`;
  const dariNim = pecahNim(nim);
  return {
  nim, nama: "Aisyah Rahmawati", tanggalLahir: "2004-05-05", tempatLahir: "Jember", prodi: dariNim?.prodi.nama ?? "", angkatan: dariNim?.angkatan ?? null,
  diAsrama: true, asrama: "Asrama Aisyah", kamar: "B-12", alamat: "Jl. Kenanga 1", hp: "0812-3301-1011", golonganDarah: "O",
  alergi: ["Penisilin"], kondisiKronis: [], wali: [{ hubungan: "Ibu", nama: "Halimah", hp: "0813-4400-2000", setujuDikabari: true }], ...u,
  };
};
const tambah = async (tx: Tx, s: SesiMahasiswi, u: Partial<InputMahasiswi> = {}) => {
  const m = masukan(u);
  const r = await tambahMahasiswi(s, m, SEKARANG, tx);
  if ("galat" in r) throw new Error(JSON.stringify(r.galat));
  return m.nim;
};
const param = (u: Partial<ParamDaftar> = {}): ParamDaftar => ({ ...PARAM_BAWAAN, ...u });
const aktivitas = (tx: Tx, k: string) => tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, k));

describe("tambah mahasiswi", () => {
  it("tersimpan_dengan_wali_dan_tercatat", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    const ada = await cariPasienByNomor(p.klinikId, nim, tx);
    expect(ada).toMatchObject({ nama: "Aisyah Rahmawati", jenis: "mahasiswi", jenisKelamin: "p", status: "aktif", sumber: "manual", alergi: ["Penisilin"] });
    expect(ada?.wali).toMatchObject([{ urutan: 1, hubungan: "Ibu", setujuDikabari: true }]);
    expect(await aktivitas(tx, p.klinikId)).toMatchObject([{ jenis: "Data pasien", isiKlinis: true }]);
  }));

  it("isian_tidak_sah_dikembalikan_per_isian_dan_tidak_disimpan", () => dalamTx(async (tx, p) => {
    const m = masukan({ nama: "Dr. A", alergi: null, wali: [] });
    const r = await tambahMahasiswi(p, m, SEKARANG, tx);
    expect(r).toMatchObject({ galat: { nama: expect.any(String), alergi: expect.any(String), wali: expect.any(String) } });
    expect(await cariPasienByNomor(p.klinikId, m.nim, tx)).toBeNull();
  }));

  it("nim_kembar_ditolak", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    await expect(tambahMahasiswi(p, masukan({ nim, nama: "Orang Lain" }), SEKARANG, tx)).rejects.toMatchObject({ kode: "NOMOR_IDENTITAS_SUDAH_ADA" });
  }));

  it("nim_kembar_serentak_hanya_satu_yang_masuk", async () => {
    const k = crypto.randomUUID();
    const m = masukan();
    const sesi: SesiMahasiswi = { klinikId: k, penggunaId: crypto.randomUUID(), izin: izinEfektif([PAKET_BAWAAN.perawat.izin], {}) };
    const [a, b] = await Promise.allSettled([tambahMahasiswi(sesi, m, SEKARANG, tdb as unknown as Tx), tambahMahasiswi(sesi, m, SEKARANG, tdb as unknown as Tx)]);
    try {
      expect([a.status, b.status].sort()).toEqual(["fulfilled", "rejected"]);
      const gagal = (a.status === "rejected" ? a : b) as PromiseRejectedResult;
      expect(gagal.reason).toMatchObject({ kode: "NOMOR_IDENTITAS_SUDAH_ADA" });
    } finally { // tabel pasien menolak DELETE; baris uji ini memakai klinik acak sendiri dan dibiarkan
      expect((await tdb.select().from(pasien).where(eq(pasien.klinikId, k))).length).toBe(1);
    }
  });

  it("keuangan_tidak_boleh_menambah", () => dalamTx(async (tx, _p, keuangan) => {
    await expect(tambahMahasiswi(keuangan, masukan(), SEKARANG, tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  }));
});

describe("privasi Keuangan", () => {
  it("profil_tanpa_data_kesehatan_sama_sekali", () => dalamTx(async (tx, p, keuangan) => {
    const nim = await tambah(tx, p, { alergi: ["Zatrahasia"], kondisiKronis: ["Kronisrahasia"], golonganDarah: "AB" });
    const [ada] = await tx.select().from(pasien).where(eq(pasien.nomorIdentitas, nim));
    await mulaiKunjungan(p.klinikId, { pasienId: ada.id, perawatId: p.penggunaId, mulai: SEKARANG }, tx);
    await tx.execute(sql`update kunjungan set status = 'selesai', kode_penyakit = ARRAY['Z99.9'], keluhan = 'Keluhanrahasia' where pasien_id = ${ada.id}`);
    await ubahBlok(p, nim, "kesehatan", { alergi: ["Zatrahasia", "Zatbaru"] }, SEKARANG, tx);
    await ubahBlok(p, nim, "diri", { alamat: "Jl. Baru 9" }, SEKARANG, tx);

    const lihat = await bacaProfil(keuangan, nim, tx);
    expect(lihat.klinis).toBeUndefined();
    const json = JSON.stringify(keWire(lihat));
    for (const rahasia of ["Zatrahasia", "Zatbaru", "Kronisrahasia", "Z99.9", "Keluhanrahasia", "alergi", "golongan_darah", "riwayat", "klinis"]) expect(json).not.toContain(rahasia);
    // Data pribadi (alamat, wali, HP, lahir) juga tidak ikut: hanya identitas dasar.
    expect(lihat).toMatchObject({ nama: "Aisyah Rahmawati", alamat: null, hp: null, tanggalLahir: null, wali: [], versi: [] });
    expect(json).not.toContain("Halimah");
    expect(json).not.toContain("Jl. Baru 9");

    const perawat = await bacaProfil(p, nim, tx);
    expect(perawat.klinis).toMatchObject({ alergi: ["Zatrahasia", "Zatbaru"], golonganDarah: "AB", riwayat: [{ kodePenyakit: ["Z99.9"], namaPenyakit: ["Z99.9"], obat: [] }] });
    expect(perawat.versi.map((v) => v.blok).sort()).toEqual(["diri", "kesehatan"]);
  }));

  it("keuangan_tidak_boleh_ubah_data_pribadi_kesehatan_atau_status", () => dalamTx(async (tx, p, keuangan) => {
    const nim = await tambah(tx, p);
    await expect(ubahBlok(keuangan, nim, "diri", { alamat: "Jl. Mawar 2" }, SEKARANG, tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(ubahBlok(keuangan, nim, "wali", { wali: [{ hubungan: "Ayah", nama: "Slamet", hp: "0813-4400-2000", setujuDikabari: true }] }, SEKARANG, tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(ubahBlok(keuangan, nim, "kesehatan", { alergi: [] }, SEKARANG, tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(ubahStatus(keuangan, nim, "alumni", "lulus", SEKARANG, tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  }));

  it("klinik_lain_tidak_ditemukan", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    await expect(bacaProfil({ ...p, klinikId: crypto.randomUUID() }, nim, tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));
});

describe("ubah blok", () => {
  it("hanya_bidang_yang_berubah_masuk_versi", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    expect(await ubahBlok(p, nim, "diri", { kamar: "B-13", alamat: "Jl. Kenanga 1" }, SEKARANG, tx)).toEqual({ berubah: true });
    const [v] = (await bacaProfil(p, nim, tx)).versi;
    expect(v).toMatchObject({ blok: "diri", perubahan: [{ label: "Kamar", lama: "B-12", baru: "B-13" }] });
    expect(await ubahBlok(p, nim, "diri", { kamar: "B-13" }, SEKARANG, tx)).toEqual({ berubah: false });
    expect((await bacaProfil(p, nim, tx)).versi).toHaveLength(1);
  }));

  it("kesehatan_tercatat_klinis_dan_diri_wali_tidak", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    await ubahBlok(p, nim, "kesehatan", { kondisiKronis: ["Asma ringan"] }, SEKARANG, tx);
    await ubahBlok(p, nim, "diri", { alamat: "Jl. Baru" }, SEKARANG, tx);
    const baris = (await aktivitas(tx, p.klinikId)).filter((a) => a.apa.startsWith("Ubah"));
    expect(baris.map((a) => [a.apa.split(" · ")[0], a.isiKlinis]).sort()).toEqual([["Ubah data diri", false], ["Ubah kesehatan", true]]);
  }));

  it("galat_per_isian_dan_tidak_menulis", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    expect(await ubahBlok(p, nim, "diri", { hp: "08", kamar: "A-1" }, SEKARANG, tx)).toMatchObject({ galat: { hp: expect.any(String), kamar: expect.any(String) } });
    expect(await ubahBlok(p, nim, "wali", { wali: [{ hubungan: "Ibu", nama: "X", hp: "0813-4400-2000", setujuDikabari: null }] }, SEKARANG, tx)).toMatchObject({ galat: { "wali.0.nama": expect.any(String), "wali.0.setujuDikabari": expect.any(String) } });
    expect((await cariPasienByNomor(p.klinikId, nim, tx))?.hp).toBe("0812-3301-1011");
  }));

  it("data_lama_belum_lengkap_di_blok_lain_tidak_menghalangi", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    await tx.execute(sql`update pasien set alergi = null where nomor_identitas = ${nim}`); // seperti hasil impor: belum dijawab
    expect(await ubahBlok(p, nim, "diri", { alamat: "Jl. Baru" }, SEKARANG, tx)).toEqual({ berubah: true });
    expect(await ubahBlok(p, nim, "kesehatan", { golonganDarah: "A" }, SEKARANG, tx)).toMatchObject({ galat: { alergi: expect.any(String) } });
  }));

  it("wali_urutan_bisa_ditukar_dan_ditambah_tapi_tidak_dikurangi", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    const ibu = masukan().wali[0], paman = { hubungan: "Paman", nama: "Hadi", hp: "0857-5500-3030", setujuDikabari: false };
    await ubahBlok(p, nim, "wali", { wali: [ibu, paman] }, SEKARANG, tx);
    await ubahBlok(p, nim, "wali", { wali: [paman, ibu] }, SEKARANG, tx); // Jadikan utama
    expect((await cariPasienByNomor(p.klinikId, nim, tx))?.wali.map((w) => [w.urutan, w.nama])).toEqual([[1, "Hadi"], [2, "Halimah"]]);
    expect(await ubahBlok(p, nim, "wali", { wali: [paman] }, SEKARANG, tx)).toMatchObject({ galat: { wali: expect.stringMatching(/tidak bisa dihapus/) } });
  }));
});

describe("ubah status", () => {
  it("alasan_wajib_dan_tercatat", () => dalamTx(async (tx, p) => {
    const nim = await tambah(tx, p);
    expect(await ubahStatus(p, nim, "alumni", "  ", SEKARANG, tx)).toMatchObject({ galat: { alasan: expect.any(String) } });
    expect((await cariPasienByNomor(p.klinikId, nim, tx))?.status).toBe("aktif");
    expect(await ubahStatus(p, nim, "alumni", "lulus wisuda Okt 2026", SEKARANG, tx)).toEqual({ berubah: true });
    expect(await ubahStatus(p, nim, "alumni", "lagi", SEKARANG, tx)).toEqual({ berubah: false });
    expect((await cariPasienByNomor(p.klinikId, nim, tx))?.status).toBe("alumni");
    const [a] = (await aktivitas(tx, p.klinikId)).filter((x) => x.apa.startsWith("Ubah status"));
    expect(a).toMatchObject({ alasan: "lulus wisuda Okt 2026", sebelum: "Aktif", sesudah: "Alumni", isiKlinis: false });
  }));
});

describe("daftar dan ringkasan", () => {
  it("saringan_cari_dan_halaman", () => dalamTx(async (tx, p) => {
    const a = await tambah(tx, p, { nim: "2022.03.1811", nama: "Aisyah Rahmawati", kamar: "B-12" });
    // Tanpa wali dan alamat hanya bisa datang dari data lama atau impor, bukan dari form Tambah.
    await tambahPasien(p.klinikId, { jenis: "mahasiswi", nomorIdentitas: "2023.38.2001", nama: "Fatimah Zahra", unit: "Ilmu Hadis", angkatan: 2023, asrama: "Asrama Fatimah", kamar: "C-3", alergi: [], sumber: "impor" }, [], p.penggunaId, tx);
    // Nama dengan "%" tidak lolos form; hanya ada dari data lama. Dipakai untuk membuktikan cari membaca % apa adanya.
    await tambahPasien(p.klinikId, { jenis: "mahasiswi", nomorIdentitas: "2021.03.3001", nama: "Maryam 100%", unit: "Hukum Keluarga Islam", angkatan: 2021, asrama: "Asrama Aisyah", kamar: "B-99", alamat: "Jl. X", sumber: "impor" }, [{ hubungan: "Ibu", nama: "Siti", hp: "0813-4400-2000", setujuDikabari: false }], p.penggunaId, tx);
    await ubahStatus(p, "2021.03.3001", "alumni", "lulus", SEKARANG, tx);
    const nomor = async (u: Partial<ParamDaftar>) => (await daftarOrang(p.klinikId, param(u), tx)).baris.map((b) => b.nomor);

    expect(await nomor({})).toEqual(["2022.03.1811", "2023.38.2001"]); // aktif saja, nama menaik
    expect(await nomor({ status: "semua" })).toHaveLength(3);
    expect(await nomor({ cari: "FATIM" })).toEqual(["2023.38.2001"]); // nama, tak peka huruf
    expect(await nomor({ cari: "2022" })).toEqual([a]); // awalan NIM
    expect(await nomor({ cari: "1811" })).toEqual([a]); // memuat, 4 karakter
    expect(await nomor({ cari: "18" })).toEqual([]); // 2 karakter hanya awalan, bukan memuat
    expect(await nomor({ cari: "b-12" })).toEqual([a]); // kamar sama persis
    expect(await nomor({ cari: "b-1" })).toEqual([]); // kamar tidak cocok sebagian
    expect(await nomor({ cari: "100%", status: "semua" })).toEqual(["2021.03.3001"]); // % bukan pola
    expect(await nomor({ cari: "%%", status: "semua" })).toEqual([]);
    expect(await nomor({ prodi: "Ilmu Hadis" })).toEqual(["2023.38.2001"]);
    expect(await nomor({ asrama: "Asrama Aisyah" })).toEqual([a]);
    expect(await nomor({ angkatan: 2023 })).toEqual(["2023.38.2001"]);
    expect(await nomor({ belumLengkap: true })).toEqual(["2023.38.2001"]); // tanpa wali dan alamat
    expect(await nomor({ alergi: true })).toEqual([a]);
    expect(await nomor({ belumSetuju: true, status: "semua" })).toEqual(["2023.38.2001", "2021.03.3001"]); // tanpa wali, dan wali belum setuju
    expect(await nomor({ cari: "ai", prodi: "Ilmu Hadis" })).toEqual([]); // cari dan saringan bergabung

    const r = await bacaRingkasan(p.klinikId, tx);
    expect(r).toMatchObject({ aktif: 2, belumLengkap: 1, tanpaWali: 1, tanpaAlamat: 1, belumSetuju: 1, beralergi: 1, totalMahasiswi: 3, totalPegawai: 0 });
  }));

  it("dua_puluh_baris_per_halaman_dengan_jumlah_total", () => dalamTx(async (tx, p) => {
    for (let i = 0; i < 25; i++) await tambah(tx, p, { nama: `Nama ${String.fromCharCode(65 + i)}`.replace(/\d/g, "") });
    const h0 = await daftarOrang(p.klinikId, param(), tx), h1 = await daftarOrang(p.klinikId, param({ hal: 1 }), tx);
    expect([h0.baris.length, h1.baris.length, h0.jumlah]).toEqual([20, 5, 25]);
  }));
});

describe("impor per baris", () => {
  const JUDUL = "NIM,Nama,Tgl Lahir,No HP,Nama Ortu,HP Ortu,Prodi,Alamat,Status";
  const PETA = ["nim", "nama", "tanggalLahir", "hp", "namaWali", "hpWali", "prodi", "alamat", "status"];
  const csv = (...baris: string[]) => [JUDUL, ...baris].join("\n");
  const ORTU = "Halimah,6281233011011";

  it("kolom_wajib_tak_dipetakan_menghentikan_impor", () => dalamTx(async (tx, p) => {
    const r = await pratinjauImpor(p, csv("2022.03.1811,A,2004-05-05,0812-3301-1011,Halimah,0813-4400-2000,HKI,,aktif"), ["nim", "nama", "", "", "", "", "", "", ""], SEKARANG, tx);
    expect(r).toEqual({ galatPemetaan: [expect.stringMatching(/Kolom wajib belum dipetakan.*Tanggal lahir.*Nama wali/)] });
  }));

  it("setiap_baris_diperiksa_dengan_aturan_yang_sama", () => dalamTx(async (tx, p) => {
    const r = await pratinjauImpor(p, csv(
      `2022.03.1811,Aisyah Rahmawati,2004-05-05,081233011011,${ORTU},HKI,Jl. A,Aktif`, // sah (HP tanpa pemisah, HP wali 62...)
      `2022.99.1812,Nama Ok,2004-05-05,0812-3301-1011,${ORTU},HKI,,aktif`, // kode prodi tidak dikenal
      `2022.03.1813,Dr. Siti,2004-05-05,0812-3301-1011,${ORTU},HKI,,aktif`, // gelar di nama
      `2022.03.1814,Nama Ok,2015-05-05,0812-3301-1011,${ORTU},HKI,,aktif`, // usia di bawah 15
      `2022.03.1815,Nama Ok,2004-05-05,0812,${ORTU},HKI,,aktif`, // HP terlalu pendek
      `2022.03.1816,Nama Ok,2004-05-05,0812-3301-1011,Halimah,08,HKI,,aktif`, // HP wali pendek
      `2022.38.1817,Nama Ok,2004-05-05,0812-3301-1011,${ORTU},HKI,,aktif`, // prodi file tidak cocok kode di NIM
      `2022.03.1818,Nama Ok,2004-05-05,0812-3301-1011,${ORTU},Kedokteran,,aktif`, // prodi tidak dikenal
      `2022.03.1819,Nama Ok,2004-05-05,0812-3301-1011,${ORTU},HKI,,entahlah`, // status tidak dikenal
    ), PETA.map((x) => x), SEKARANG, tx);
    if (!("jumlah" in r)) throw new Error("harus pratinjau");
    expect(r.jumlah).toMatchObject({ baru: 1, ditolak: 8, sama: 0, bentrok: 0 });
    const ditolak = Object.fromEntries(r.baris.filter((b) => b.status === "ditolak").map((b) => [b.nim, Object.keys(b.galat!)]));
    expect(ditolak).toEqual({
      "2022.99.1812": ["nim"], "2022.03.1813": ["nama"], "2022.03.1814": ["tanggalLahir"], "2022.03.1815": ["hp"],
      "2022.03.1816": ["hpWali"], "2022.38.1817": ["prodi"], "2022.03.1818": ["prodi"], "2022.03.1819": ["status"],
    });
    expect(r.baris.find((b) => b.nim === "2022.99.1812")?.baris).toBe(3); // nomor baris seperti di Excel (judul = 1)
  }));

  it("baris_sah_diterapkan_baris_ditolak_dilewati_dan_tercatat_sekali", () => dalamTx(async (tx, p) => {
    const berkas = csv(
      `2022.03.1811,aisyah rahmawati,05/05/2004,0812-3301-1011,${ORTU},HKI,Jl. A,aktif`,
      `2022.03.1812,Nama Ok,2004-05-05,0812,${ORTU},HKI,,aktif`, // ditolak
      `2022.03.1811,Duplikat,2004-05-05,0812-3301-1011,${ORTU},HKI,,aktif`, // NIM muncul dua kali
    );
    const r = await terapkanImpor(p, berkas, PETA, {}, SEKARANG, tx);
    expect(r).toMatchObject({ baru: 1, diperbarui: 0, ditolak: 1, duplikat: 1 });
    const ada = await cariPasienByNomor(p.klinikId, "2022.03.1811", tx);
    expect(ada).toMatchObject({ nama: "Aisyah Rahmawati", unit: "Hukum Keluarga Islam", angkatan: 2022, tanggalLahir: "2004-05-05", sumber: "impor", alergi: null, kamar: null });
    expect(ada?.terakhirDiimpor).toEqual(SEKARANG);
    expect(ada?.wali).toMatchObject([{ hubungan: "Wali lain", nama: "Halimah", hp: "0812-3301-1011", setujuDikabari: false }]);
    expect(await cariPasienByNomor(p.klinikId, "2022.03.1812", tx)).toBeNull();
    expect((await aktivitas(tx, p.klinikId)).filter((a) => a.apa.startsWith("Impor"))).toHaveLength(1);
  }));

  it("sama_diperbarui_dan_bentrok_dengan_kamar_alergi_persetujuan_tak_pernah_ditimpa", () => dalamTx(async (tx, p) => {
    const sama = await tambah(tx, p, { nim: "2022.03.1811", nama: "Aisyah Rahmawati", hp: "0812-3301-1011", alamat: "Jl. A", tempatLahir: "" });
    const baru = await tambah(tx, p, { nim: "2022.03.1812", nama: "Fatimah Zahra", alamat: "Jl. Lama" });
    const bentrok = await tambah(tx, p, { nim: "2022.03.1813", nama: "Siti Aminah" });
    const berkas = csv(
      `${sama},Aisyah Rahmawati,2004-05-05,0812-3301-1011,Halimah,0813-4400-2000,HKI,Jl. A,aktif`,
      `${baru},Fatimah Zahra,2004-05-05,0812-3301-1011,Halimah,0813-4400-2000,HKI,Jl. Baru,alumni`,
      `${bentrok},Siti Aminah Zahro,2004-05-05,0812-3301-1011,Halimah,0813-4400-2000,HKI,,aktif`,
    );
    const pr = await pratinjauImpor(p, berkas, PETA, SEKARANG, tx);
    if (!("jumlah" in pr)) throw new Error("harus pratinjau");
    expect(pr.jumlah).toMatchObject({ sama: 1, diperbarui: 1, bentrok: 1, baru: 0 });
    expect(pr.baris.find((b) => b.nim === baru)).toMatchObject({ status: "diperbarui", keterangan: expect.stringMatching(/Status: Aktif → Alumni/) });
    expect(pr.baris.find((b) => b.nim === bentrok)?.keterangan).toMatch(/Nama.*"Siti Aminah"/);

    // Bentrok harus dipilih satu per satu: tanpa keputusan, tidak ada yang berubah.
    await expect(terapkanImpor(p, berkas, PETA, {}, SEKARANG, tx)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    expect((await cariPasienByNomor(p.klinikId, baru, tx))?.alamat).toBe("Jl. Lama");

    const r = await terapkanImpor(p, berkas, PETA, { [bentrok]: "file" }, SEKARANG, tx);
    expect(r).toMatchObject({ baru: 0, diperbarui: 1, bentrokDipakaiFile: 1, bentrokPertahankanSedia: 0 });
    expect(await cariPasienByNomor(p.klinikId, baru, tx)).toMatchObject({ alamat: "Jl. Baru", status: "alumni", kamar: "B-12", alergi: ["Penisilin"], terakhirDiimpor: SEKARANG });
    expect((await cariPasienByNomor(p.klinikId, baru, tx))?.wali[0]).toMatchObject({ setujuDikabari: true, hp: "0813-4400-2000" });
    expect(await cariPasienByNomor(p.klinikId, bentrok, tx)).toMatchObject({ nama: "Siti Aminah Zahro", kamar: "B-12" });

    await ubahStatus(p, sama, "nonaktif", "cuti", SEKARANG, tx);
    const lagi = await terapkanImpor(p, csv(`${bentrok},Nama Baru Lagi,2004-05-05,0812-3301-1011,Halimah,0813-4400-2000,HKI,,aktif`), PETA, { [bentrok]: "sedia" }, SEKARANG, tx);
    expect(lagi).toMatchObject({ bentrokPertahankanSedia: 1, bentrokDipakaiFile: 0 });
    expect((await cariPasienByNomor(p.klinikId, bentrok, tx))?.nama).toBe("Siti Aminah Zahro");
  }));

  it("hanya_perawat_boleh_impor", () => dalamTx(async (tx, _p, keuangan) => {
    await expect(pratinjauImpor(keuangan, csv(), PETA, SEKARANG, tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(terapkanImpor(keuangan, csv(), PETA, {}, SEKARANG, tx)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  }));
});

describe("seed mahasiswi", () => {
  it("memuat_puluhan_mahasiswi_dengan_variasi_dan_deterministik", async () => {
    await tdb.transaction(async (tdbTx) => {
      const tx = tdbTx as unknown as Tx;
      const { klinikId } = await seed(tx, SEKARANG);
      const r = await bacaRingkasan(klinikId, tx);
      expect(r.totalMahasiswi).toBe(JUMLAH_MAHASISWI_CONTOH);
      expect(r.totalPegawai).toBeGreaterThan(0);
      expect(r.tanpaWali).toBeGreaterThan(0);
      expect(r.tanpaAlamat).toBeGreaterThan(0);
      expect(r.belumSetuju).toBeGreaterThan(r.tanpaWali);
      const aktif = await daftarOrang(klinikId, param({ status: "semua" }), tx);
      expect(aktif.jumlah).toBe(JUMLAH_MAHASISWI_CONTOH);
      expect((await daftarOrang(klinikId, param({ tab: "pegawai" }), tx)).baris.map((b) => b.nomor)).toContain("P-014");
      throw new Rollback();
    }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
  });
});
