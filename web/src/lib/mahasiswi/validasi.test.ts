import { describe, expect, it } from "vitest";
import { galatBlok, validasiMahasiswi, type InputMahasiswi } from "./validasi";

const HARI_INI = new Date("2026-11-16T03:00:00Z");
const sah: InputMahasiswi = {
  nim: "2023.03.2532", nama: "Aisyah Rahmawati", tanggalLahir: "2004-05-05", tempatLahir: "", prodi: "Hukum Keluarga Islam", angkatan: 2023,
  diAsrama: true, asrama: "Asrama Aisyah", kamar: "B-12", alamat: "", hp: "0812-3301-1011", golonganDarah: "",
  alergi: [], kondisiKronis: ["Asma ringan"], wali: [{ hubungan: "Ibu", nama: "Halimah", hp: "0813-4400-2000", setujuDikabari: false }],
};
const galat = (u: Partial<InputMahasiswi>) => validasiMahasiswi({ ...sah, ...u }, HARI_INI);

describe("validasi §8.1", () => {
  it("isian_lengkap_lolos_tanpa_alamat_tempat_lahir_goldar", () => expect(galat({})).toEqual({}));

  it("nim_pola_dan_kode_prodi", () => {
    expect(galat({ nim: "2023.99.2532" }).nim).toMatch(/kode prodi 03, 33, 38, 13, MB/);
    expect(galat({ nim: "" }).nim).toBeDefined();
    expect(galat({ nim: "2023.MB.2532", prodi: "Idad Lughawiy" })).toEqual({});
  });
  it("nama_3_sampai_100_huruf_tanpa_gelar", () => {
    expect(galat({ nama: "Al" }).nama).toBeDefined();
    expect(galat({ nama: "A".repeat(101) }).nama).toBeDefined();
    expect(galat({ nama: "Siti 2" }).nama).toBeDefined();
    expect(galat({ nama: "Dr. Siti" }).nama).toBeDefined();
    expect(galat({ nama: "Ibu Siti" }).nama).toBeDefined();
    expect(galat({ nama: "Syafi'i Al-Fatih" })).toEqual({});
  });
  it("tanggal_lahir_usia_15_sampai_60", () => {
    expect(galat({ tanggalLahir: "" }).tanggalLahir).toBeDefined();
    expect(galat({ tanggalLahir: "2026-02-31" }).tanggalLahir).toBeDefined(); // tanggal tidak nyata
    expect(galat({ tanggalLahir: "2011-11-17" }).tanggalLahir).toMatch(/15-60/); // 14 tahun, besok 15
    expect(galat({ tanggalLahir: "2011-11-16" })).toEqual({}); // tepat 15
    expect(galat({ tanggalLahir: "1966-11-17" })).toEqual({}); // 59
    expect(galat({ tanggalLahir: "1965-11-15" }).tanggalLahir).toBeDefined(); // 61
  });
  it("prodi_dan_angkatan_harus_cocok_dengan_nim", () => {
    expect(galat({ prodi: "Ilmu Hadis" }).prodi).toMatch(/NIM/);
    expect(galat({ prodi: "" }).prodi).toBeDefined();
    expect(galat({ angkatan: 2022 }).angkatan).toMatch(/NIM/);
    expect(galat({ angkatan: null }).angkatan).toBeDefined();
  });
  it("angkatan_tidak_di_masa_depan", () => {
    expect(galat({ nim: "2027.03.0001", angkatan: 2027 }).angkatan).toBeDefined();
  });
  it("asrama_dan_kamar_wajib_bila_tinggal_di_asrama", () => {
    expect(galat({ asrama: "" }).asrama).toBeDefined();
    expect(galat({ kamar: "" }).kamar).toBeDefined();
    expect(galat({ kamar: "A-12" }).kamar).toMatch(/B-12/); // huruf pertama harus sesuai asrama
    expect(galat({ kamar: "b-12" })).toEqual({}); // huruf kecil diterima, disimpan besar
    expect(galat({ diAsrama: false, asrama: "", kamar: "" })).toEqual({});
  });
  it("hp_mahasiswi_08_dan_10_sampai_13_angka", () => {
    expect(galat({ hp: "" }).hp).toBeDefined();
    expect(galat({ hp: "0812-3301" }).hp).toBe("Nomor belum lengkap.");
  });
  it("wali_minimal_satu_dengan_hubungan_nama_hp_dan_jawaban_izin", () => {
    expect(galat({ wali: [] }).wali).toBeDefined();
    const w = sah.wali[0];
    expect(galat({ wali: [{ ...w, hubungan: "" }] })["wali.0.hubungan"]).toBeDefined();
    expect(galat({ wali: [{ ...w, hubungan: "Teman" }] })["wali.0.hubungan"]).toBeDefined();
    expect(galat({ wali: [{ ...w, nama: "I" }] })["wali.0.nama"]).toBeDefined();
    expect(galat({ wali: [{ ...w, hp: "08" }] })["wali.0.hp"]).toBeDefined();
    expect(galat({ wali: [{ ...w, setujuDikabari: null }] })["wali.0.setujuDikabari"]).toBeDefined();
    expect(galat({ wali: [{ ...w, setujuDikabari: false }] })).toEqual({}); // Tidak adalah jawaban sah
  });
  it("alergi_dan_kronis_wajib_dijawab_kosong_bukan_tidak_ada", () => {
    expect(galat({ alergi: null }).alergi).toBeDefined();
    expect(galat({ kondisiKronis: null }).kondisiKronis).toBeDefined();
    expect(galat({ alergi: [], kondisiKronis: [] })).toEqual({});
  });
  it("golongan_darah_dari_daftar_bila_diisi", () => {
    expect(galat({ golonganDarah: "Z" }).golonganDarah).toBeDefined();
    expect(galat({ golonganDarah: "Belum tahu" })).toEqual({});
  });
  it("galat_berurutan_seperti_isian_form", () => {
    const urut = Object.keys(galat({ nim: "x", nama: "", tanggalLahir: "", hp: "", alergi: null, wali: [] }));
    expect(urut).toEqual(["nim", "nama", "tanggalLahir", "hp", "alergi", "wali"]) // prodi/angkatan baru dibandingkan bila NIM sah
    expect(Object.keys(galat({ nim: "2023.03.2532", prodi: "", angkatan: 1 }))).toEqual(["prodi", "angkatan"]);
  });
});

it("galat_blok_hanya_milik_blok_itu", () => {
  const g = galat({ alergi: null, hp: "0" });
  expect(Object.keys(galatBlok("diri", g))).toEqual(["hp"]);
  expect(Object.keys(galatBlok("kesehatan", g))).toEqual(["alergi"]);
  expect(galatBlok("wali", g)).toEqual({});
});
