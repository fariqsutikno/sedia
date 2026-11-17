import { describe, expect, it } from "vitest";
import { angkaHp, bersihTeks, cocokKata, formatHp, hpSah, namaTanpaKekuatan, tautanWa } from "./katalog";

describe("katalog", () => {
  it("HP: angka saja, 62 jadi 0, sah 08 + 10–13 angka, format 4-4-sisa", () => {
    expect(angkaHp("+62 812-3456-7890")).toBe("08123456789" + "0");
    expect(hpSah("081234567890")).toBe(true);
    expect(hpSah("0712345678")).toBe(false);
    expect(hpSah("08123")).toBe(false);
    expect(hpSah("")).toBe(true);
    expect(formatHp("081234567890")).toBe("0812-3456-7890");
    expect(tautanWa("081234567890")).toBe("https://wa.me/6281234567890");
  });
  it("cari dan nama tanpa kekuatan", () => {
    expect(cocokKata("ceta", "Parasetamol 500 mg", "Analgesik")).toBe(false);
    expect(cocokKata("PARA", "Parasetamol 500 mg")).toBe(true);
    expect(cocokKata("", "apa saja")).toBe(true);
    expect(namaTanpaKekuatan("Parasetamol 500 mg")).toBe("Parasetamol");
    expect(namaTanpaKekuatan("Antasida doen")).toBe("Antasida doen");
    expect(bersihTeks("  a   b ")).toBe("a b");
  });
});
