import { describe, expect, it } from "vitest";
import { kalimatPanggilan } from "./kios";

describe("kalimatPanggilan", () => {
  it("membuang nol di depan", () => expect(kalimatPanggilan("A-08")).toBe("Nomor antrean A, 8. Silakan ke ruang periksa."));
  it("seri darurat", () => expect(kalimatPanggilan("D-02")).toBe("Nomor antrean D, 2. Silakan ke ruang periksa."));
  it("angka dua digit", () => expect(kalimatPanggilan("B-12")).toBe("Nomor antrean B, 12. Silakan ke ruang periksa."));
});
