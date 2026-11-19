import { describe, expect, it } from "vitest";
import { bulanMulaiSah, periodeBerjalan } from "./periode";

describe("periode anggaran", () => {
  it("januari_adalah_tahun_kalender", () => {
    expect(periodeBerjalan("2026-11-19", 1)).toEqual({ tahun: 2026, dari: "2026-01-01", sampai: "2027-01-01", teks: "Januari 2026 – Desember 2026" });
  });
  it("mulai_juli_periode_lintas_tahun", () => {
    expect(periodeBerjalan("2026-11-19", 7)).toMatchObject({ tahun: 2026, dari: "2026-07-01", sampai: "2027-07-01", teks: "Juli 2026 – Juni 2027" });
    expect(periodeBerjalan("2026-03-05", 7)).toMatchObject({ tahun: 2025, dari: "2025-07-01", sampai: "2026-07-01", teks: "Juli 2025 – Juni 2026" });
  });
  it("hari_pertama_periode_masuk_periode_itu", () => {
    expect(periodeBerjalan("2026-07-01", 7).tahun).toBe(2026);
    expect(periodeBerjalan("2026-06-30", 7).tahun).toBe(2025);
  });
  it("hanya_bulan_1_sampai_12_yang_sah", () => {
    expect([0, 13, 1.5, "7", null].some(bulanMulaiSah)).toBe(false);
    expect([1, 12].every(bulanMulaiSah)).toBe(true);
  });
});
