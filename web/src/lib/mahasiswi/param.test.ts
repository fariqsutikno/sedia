import { describe, expect, it } from "vitest";
import { PARAM_BAWAAN, adaSaring, bacaParamDaftar, paramKeQuery } from "./param";

const baca = (q: string) => { const u = new URLSearchParams(q); return bacaParamDaftar((k) => u.get(k) ?? undefined); };

describe("param daftar", () => {
  it("url_kosong_jadi_bawaan_status_aktif", () => expect(baca("")).toEqual(PARAM_BAWAAN));
  it("nilai_tak_dikenal_jatuh_ke_bawaan", () => {
    expect(baca("tab=x&status=y&angkatan=abc&hal=-3&asrama=Z&prodi=Q")).toEqual(PARAM_BAWAAN);
  });
  it("bolak_balik_url", () => {
    const p = baca("q=aisyah&asrama=Asrama+Aisyah&angkatan=2023&status=semua&alergi=1&hal=2");
    expect(p).toMatchObject({ cari: "aisyah", asrama: "Asrama Aisyah", angkatan: 2023, status: "semua", alergi: true, hal: 2 });
    expect(baca(paramKeQuery(p))).toEqual(p);
  });
  it("saringan_aktif_bila_beda_dari_bawaan_atau_cari_2_huruf_lebih", () => {
    expect(adaSaring(PARAM_BAWAAN)).toBe(false);
    expect(adaSaring({ ...PARAM_BAWAAN, cari: "a" })).toBe(false);
    expect(adaSaring({ ...PARAM_BAWAAN, cari: "ai" })).toBe(true);
    expect(adaSaring({ ...PARAM_BAWAAN, status: "semua" })).toBe(true);
    expect(adaSaring({ ...PARAM_BAWAAN, hal: 3, tab: "pegawai" })).toBe(false);
  });
});
