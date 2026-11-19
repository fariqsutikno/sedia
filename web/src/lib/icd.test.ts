import { describe, expect, it } from "vitest";
import { BENTUK_KODE, cariIcd, DAFTAR_ICD_UNTUK_TES, galatKode, MAKS_SARAN_ICD } from "./icd";

describe("cariIcd", () => {
  it("keluhan_sehari_hari_gatal_menemukan_dermatitis_dahulu", () => {
    const kode = cariIcd("gatal").map((s) => s.kode);
    expect(kode.slice(0, 2).sort()).toEqual(["L29.9", "L30.9"]);
    expect(kode.length).toBeLessThanOrEqual(MAKS_SARAN_ICD);
  });
  it("nama_cacar_menemukan_B01.9", () => expect(cariIcd("cacar")[0].kode).toBe("B01.9"));
  it("kode_J06_didahulukan_dan_tidak_peka_huruf", () => {
    expect(cariIcd("j06")[0]).toMatchObject({ kode: "J06.9", nama: "Batuk pilek" });
  });
  it("beberapa_kata_harus_cocok_semua", () => expect(cariIcd("batuk darah")[0].kode).toBe("R04.2"));
  it("tanpa_hasil_atau_kosong_menghasilkan_daftar_kosong", () => {
    expect(cariIcd("zzzxxx")).toEqual([]);
    expect(cariIcd("   ")).toEqual([]);
  });
});

describe("daftar bantu", () => {
  it("kode_semua_baris_berbentuk_sah_dan_tidak_ganda", () => {
    const kode = DAFTAR_ICD_UNTUK_TES.map((b) => b[0]);
    expect(kode.every((k) => BENTUK_KODE.test(k))).toBe(true);
    expect(new Set(kode).size).toBe(kode.length);
    expect(kode.length).toBeGreaterThanOrEqual(150);
  });
});

describe("galatKode", () => {
  it("bentuk_salah_dan_kode_ganda_memberi_pesan_awam", () => {
    expect(galatKode("XX", [])).toBe("Kode ICD-10 contohnya J06.9.");
    expect(galatKode("j06.9", ["J06.9"])).toBe("Kode J06.9 sudah ada.");
    expect(galatKode(" j06.9 ", ["K30"])).toBeNull();
  });
});
