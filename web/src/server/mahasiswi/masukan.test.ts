import { describe, expect, it } from "vitest";
import { masukanBlok, masukanMahasiswi } from "./masukan";

describe("masukan dari body", () => {
  it("blok_hanya_membawa_isian_yang_dikirim_agar_yang_lain_tidak_terkosongkan", () => {
    expect(masukanBlok("diri", { kamar: "b-9", alamat: " Jl. Baru ", hp: "6281233012345", golonganDarah: "A", nim: "x" }))
      .toEqual({ kamar: "B-9", alamat: "Jl. Baru", hp: "0812-3301-2345" }); // goldar dan NIM bukan milik blok ini
    expect(masukanBlok("kesehatan", { alergi: ["Penisilin", " penisilin", ""] })).toEqual({ alergi: ["Penisilin", "penisilin"] });
    expect(masukanBlok("kesehatan", { alergi: "bukan larik" })).toEqual({ alergi: null }); // dikirim tapi tak sah: dianggap belum dijawab
    expect(masukanBlok("wali", {})).toEqual({});
  });
  it("wali_dirapikan_sapaan_dibuang_dan_jawaban_izin_harus_boolean", () => {
    const m = masukanMahasiswi({ wali: [{ hubungan: "Ayah", nama: "Bapak Slamet", hp: "6281233012345", setujuDikabari: "ya" }] });
    expect(m.wali).toEqual([{ hubungan: "Ayah", nama: "Slamet", hp: "0812-3301-2345", setujuDikabari: null }]);
  });
  it("body_bukan_objek_ditolak", () => {
    expect(() => masukanMahasiswi(null)).toThrow();
    expect(() => masukanMahasiswi([1])).toThrow();
  });
});
