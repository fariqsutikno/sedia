import { describe, expect, it } from "vitest";
import { bacaKodeKemasan, cariObatDariKode, cocokBarcode, digitCekGs1Sah, normalkanBarcode, tampilBarcode } from "./barcode";

const GS = "\x1d";
const GTIN = "08991234567891";

describe("barcode obat", () => {
  it("ean13_upca_ean8_menjadi_gtin14", () => {
    expect(normalkanBarcode("8991234567891")).toBe(GTIN);
    expect(normalkanBarcode(GTIN)).toBe(GTIN);
    expect(normalkanBarcode("036000291452")).toBe("00036000291452");
    expect(normalkanBarcode("96385074")).toBe("00000096385074");
  });
  it("digit_cek_salah_disimpan_sebagai_teks", () => {
    expect(normalkanBarcode("8991234567890")).toBe("8991234567890");
    expect(digitCekGs1Sah("8991234567890")).toBe(false);
    expect(digitCekGs1Sah("8991234567891")).toBe(true);
    expect(digitCekGs1Sah("12345")).toBe(false);
  });
  it("spasi_dan_strip_dibuang", () => {
    expect(normalkanBarcode(" 899 1234 5678-91\t")).toBe(GTIN);
    expect(normalkanBarcode("abc-123")).toBe("ABC123");
  });
  it("gs1_mentah_dengan_awalan_simbologi_dan_gs", () => {
    const baca = { kode: GTIN, noBatch: "ABC", ed: "2027-12-31" };
    expect(bacaKodeKemasan(`]C1010${"8991234567891"}17271231${GS}10ABC`)).toEqual(baca);
    expect(bacaKodeKemasan(`${GS}01${GTIN}17271231${GS}10ABC`)).toEqual(baca);
    expect(bacaKodeKemasan(`01${GTIN}17271231`)).toEqual({ kode: GTIN, noBatch: null, ed: "2027-12-31" });
    expect(bacaKodeKemasan(`01${GTIN}10LOT9`)).toEqual({ kode: GTIN, noBatch: "LOT9", ed: null });
  });
  it("gs1_teks_manusia_dan_ed_tanpa_hari", () => {
    expect(bacaKodeKemasan(`(01)${GTIN}(17)270600(10)X`)).toEqual({ kode: GTIN, noBatch: "X", ed: "2027-06-30" });
    expect(bacaKodeKemasan(`(01) ${GTIN} (17) 281231 (10) LOT9`)?.noBatch).toBe("LOT9");
  });
  it("gs1_digital_link", () => {
    expect(normalkanBarcode(`https://id.example.com/01/${GTIN}/10/ABC?17=271231`)).toBe(GTIN);
  });
  it("awalan_simbologi_dibuang", () => {
    expect(normalkanBarcode("]e08991234567891")).toBe(GTIN);
    expect(normalkanBarcode("]d28991234567891")).toBe(GTIN);
    expect(normalkanBarcode("]Q38991234567891")).toBe(GTIN);
  });
  it("tak_sah_menjadi_null", () => {
    expect(normalkanBarcode("abc")).toBeNull();
    expect(normalkanBarcode("A".repeat(49))).toBeNull();
    expect(normalkanBarcode("ABCD\x07EF")).toBeNull();
    expect(normalkanBarcode("   ")).toBeNull();
    expect(normalkanBarcode("kode obat ini")).toBe("KODEOBATINI");
  });
  it("tampil_gtin_berawalan_nol_13_digit", () => {
    expect(tampilBarcode(GTIN)).toBe("8991234567891");
    expect(tampilBarcode("ABC123")).toBe("ABC123");
    expect(tampilBarcode("18991234567898")).toBe("18991234567898");
  });
  it("cocok_barcode_hanya_pada_bentuk_normal", () => {
    expect(cocokBarcode("8991234567891", [GTIN])).toBe(true);
    expect(cocokBarcode("]C1 8991234567891", [GTIN])).toBe(true);
    expect(cocokBarcode("parasetamol", [GTIN])).toBe(false);
    expect(cocokBarcode("8991234567891", [])).toBe(false);
  });
  it("cari_obat_dari_kode", () => {
    const kandidat = [{ nama: "A", barcode: ["X1"] }, { nama: "B", barcode: [GTIN] }];
    expect(cariObatDariKode(GTIN, kandidat)?.nama).toBe("B");
    expect(cariObatDariKode("ZZZZ", kandidat)).toBeNull();
  });
});
