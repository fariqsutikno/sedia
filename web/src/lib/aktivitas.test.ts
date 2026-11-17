import { describe, expect, it } from "vitest";
import { jenisTulisDari, kunciJenis, rentangCepat, teksNilai } from "./aktivitas";

describe("aktivitas", () => {
  it("pengelompokan jenis", () => {
    expect(kunciJenis("Talangan")).toBe("talangan");
    expect(kunciJenis("Pembatalan")).toBe("kunjungan");
    expect(kunciJenis("Masuk/keluar")).toBe("akses");
    expect(kunciJenis("jenis baru")).toBe("pengaturan");
    expect(jenisTulisDari("opname")).toContain("Stok opname");
  });
  it("teks nilai", () => {
    expect([teksNilai(null), teksNilai("a"), teksNilai({ stok: 5 }), teksNilai(["x", "y"]), teksNilai([])]).toEqual(["—", "a", "stok: 5", "x, y", "—"]);
  });
  it("rentang cepat", () => {
    expect(rentangCepat("hari", "2026-11-09")).toEqual({ dari: "2026-11-09", sampai: "2026-11-09" });
    expect(rentangCepat("7", "2026-11-09")).toEqual({ dari: "2026-11-03", sampai: "2026-11-09" });
    expect(rentangCepat("30", "2026-11-09")).toEqual({ dari: "2026-10-11", sampai: "2026-11-09" });
    expect(rentangCepat("semua", "2026-11-09")).toEqual({ dari: "", sampai: "" });
  });
});
