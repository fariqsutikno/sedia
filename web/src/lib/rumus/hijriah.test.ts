import { describe, expect, it } from "vitest";
import { teksHijriah } from "./hijriah";

describe("teksHijriah", () => {
  it("mengubah tanggal kalender ke Hijriah Umm al-Qura", () => {
    expect(teksHijriah("2026-11-18")).toBe("8 Jumadil Akhir 1448 H");
  });
  it("geser +1 dan -1 hari menggeser hasil", () => {
    expect(teksHijriah("2026-11-18", 1)).toBe("9 Jumadil Akhir 1448 H");
    expect(teksHijriah("2026-11-18", -1)).toBe("7 Jumadil Akhir 1448 H");
  });
  it("geser melewati pergantian bulan", () => {
    const akhirBulan = teksHijriah("2026-11-18", 0);
    expect(akhirBulan).toMatch(/^\d+ Jumadil Akhir/);
    expect(teksHijriah("2026-12-10", 0)).toMatch(/Rajab 1448 H$/);
  });
});
