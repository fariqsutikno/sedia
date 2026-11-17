import { describe, expect, it } from "vitest";
import { adaSelisih, bulanSama, cekCocok, edTeks, judulOpname, nilaiSelisih, rpBertanda } from "./opname";

describe("opname", () => {
  it("judul mengikuti bulan tanggal", () => {
    expect(judulOpname("2026-11-30", false)).toBe("Opname November");
    expect(judulOpname("2026-11-05", true)).toBe("Opname tambahan November");
  });
  it("nilai selisih bersih bertanda (contoh stok.md: OP-2610 = −Rp 200)", () => {
    expect(nilaiSelisih([{ menurutCatatan: 300, diLemari: 290, harga: 200 }, { menurutCatatan: 58, diLemari: 60, harga: 900 }])).toBe(-200);
  });
  it("selisih nol bukan selisih; pecahan kecil dibulatkan", () => {
    expect(adaSelisih({ menurutCatatan: 10, diLemari: 10 })).toBe(false);
    expect(adaSelisih({ menurutCatatan: 10.1 + 0.2, diLemari: 10.3 })).toBe(false);
    expect(adaSelisih({ menurutCatatan: 10, diLemari: 9 })).toBe(true);
  });
  it("bulan sama", () => {
    expect(bulanSama("2026-11-01", "2026-11-30")).toBe(true);
    expect(bulanSama("2026-10-31", "2026-11-01")).toBe(false);
  });
  it("cek cocok: awal + belanja − biaya obat − rusak dibanding stok", () => {
    const c = cekCocok({ awal: 1_000_000, belanja: 500_000, biayaObat: 300_000, rusak: 20_000, diLemari: 1_170_000 });
    expect(c.menurutCatatan).toBe(1_180_000);
    expect(c.selisih).toBe(-10_000);
    expect(c.bermakna).toBe(true);
    expect(cekCocok({ awal: 100, belanja: 0, biayaObat: 0, rusak: 0, diLemari: 100 }).bermakna).toBe(false);
  });
  it("format bertanda dan ED", () => {
    expect(rpBertanda(-200)).toBe("−Rp 200");
    expect(rpBertanda(1800)).toBe("Rp 1.800");
    expect(edTeks("2027-06-01")).toBe("Jun 2027");
  });
});
