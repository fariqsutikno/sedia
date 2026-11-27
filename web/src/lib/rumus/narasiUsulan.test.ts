import { describe, expect, it } from "vitest";
import { narasiLolos, paragrafTemplat, type AlasanUtama } from "./narasiUsulan";

const ALASAN: AlasanUtama[] = [
  { jenis: "kelompok_naik", kelompok: "Batuk pilek", persen: 25, penyebab: "musim hujan" },
  { jenis: "hampir_habis", obat: ["Amoksisilin", "Parasetamol", "Antasida"] },
];

describe("narasi usulan AI-8", () => {
  it("templat merangkai alasan dengan angka dari masukan", () => {
    expect(paragrafTemplat(ALASAN)).toBe("Kasus Batuk pilek diperkirakan naik 25% karena musim hujan. Amoksisilin, Parasetamol, dan Antasida hampir habis.");
  });
  it("lolos bila angka sama persis dan tak ada kata teknis", () => {
    expect(narasiLolos("Kasus batuk pilek naik 25% karena musim hujan, jadi stok perlu ditambah.", ALASAN)).toBe(true);
  });
  it("ditolak bila ada angka karangan, kata teknis, atau kosong", () => {
    expect(narasiLolos("Kasus batuk pilek naik 30%.", ALASAN)).toBe(false);
    expect(narasiLolos("Model memperkirakan kasus naik 25%.", ALASAN)).toBe(false);
    expect(narasiLolos("Hasil AI: kasus naik 25%.", ALASAN)).toBe(false);
    expect(narasiLolos("  ", ALASAN)).toBe(false);
  });
});
