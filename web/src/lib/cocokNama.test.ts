import { describe, expect, it } from "vitest";
import { cocokkanNama, KATA_BADAN_USAHA } from "./cocokNama";

const KATALOG = [
  { nama: "Amoksisilin 500 mg" }, { nama: "Parasetamol 500 mg" }, { nama: "Parasetamol 100 mg" },
  { nama: "Ambroksol 30 mg" }, { nama: "Setirizin 10 mg" },
];

describe("cocokkanNama", () => {
  it("menyamakan ejaan serapan dan bentuk sediaan", () => {
    expect(cocokkanNama("AMOXICILLIN 500MG TAB", KATALOG)?.nama).toBe("Amoksisilin 500 mg");
    expect(cocokkanNama("Cetirizine 10 mg kaplet", KATALOG)?.nama).toBe("Setirizin 10 mg");
  });
  it("memilih dosis yang sama di antara nama yang mirip", () => {
    expect(cocokkanNama("Paracetamol 100mg", [{ nama: "Parasetamol 500 mg" }, { nama: "Parasetamol 100 mg" }])?.nama).toBe("Parasetamol 100 mg");
  });
  it("tidak menebak nama yang tidak mirip", () => {
    expect(cocokkanNama("Vitamin C 500 mg", KATALOG)).toBeNull();
    expect(cocokkanNama("", KATALOG)).toBeNull();
  });
  it("mengabaikan kata badan usaha untuk nama tempat", () => {
    const tempat = [{ nama: "Apotek Kimia Farma" }, { nama: "PBF Mensa Bina" }];
    expect(cocokkanNama("KIMIA FARMA APOTEK", tempat, KATA_BADAN_USAHA)?.nama).toBe("Apotek Kimia Farma");
  });
});
