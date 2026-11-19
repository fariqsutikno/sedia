import { describe, expect, it } from "vitest";
import { teksBiasa, hariCukupTeks, hijriah, jamPuncak, kalimatKeuangan, kalimatPerawat, persenNaik, persenSisa, sapaanWaktu, selisihHari, sisaRendah, tenggatTeks, tinggiBatang } from "./beranda";

describe("beranda", () => {
  it("salam menurut jam", () => {
    expect([5, 12, 16, 20, 2].map(sapaanWaktu)).toEqual(["Selamat pagi", "Selamat siang", "Selamat sore", "Selamat malam", "Selamat malam"]);
  });
  it("teks hari cukup dan tenggat", () => {
    expect(hariCukupTeks(0.4)).toBe("habis hari ini");
    expect(hariCukupTeks(6.5)).toBe("cukup ±6 hari");
    expect(tenggatTeks(0, "2026-11-09")).toBe("Batas ajukan hari ini, supaya barang datang sebelum stok habis");
    expect(tenggatTeks(2, "2026-11-11")).toBe("Paling lambat Rab, 11 Nov · 2 hari lagi, supaya barang datang sebelum stok habis");
    expect(selisihHari("2026-11-09", "2026-11-11")).toBe(2);
  });
  it("batang, persen sisa, kuning di bawah 40", () => {
    expect(tinggiBatang(12, 12)).toBe(64);
    expect(tinggiBatang(0, 12)).toBe(4);
    expect(persenSisa(1_250_000, 2_000_000)).toBe(63);
    expect(sisaRendah(36)).toBe(true);
    expect(sisaRendah(62)).toBe(false);
  });
  it("jam puncak tiga jam berurutan dan kenaikan butuh dasar", () => {
    const perJam = new Map([[7, 3], [8, 9], [9, 12], [10, 5], [11, 0]]);
    expect(jamPuncak(perJam)).toEqual({ dari: 8, sampai: 10 });
    expect(jamPuncak(new Map())).toBeNull();
    expect(persenNaik(13, 10)).toBe(30);
    expect(persenNaik(5, 2)).toBeNull();
  });
  it("kalimat ✦ dari aturan, jujur bila data kurang", () => {
    expect(teksBiasa(kalimatPerawat({ dari: 8, sampai: 10 }, 30, ["Parasetamol", "Ambroksol"]))).toBe("Jam 08–10 paling ramai. Batuk pilek naik 30% minggu ini, siapkan Parasetamol dan Ambroksol.");
    expect(teksBiasa(kalimatPerawat(null, 10, []))).toBe("Belum cukup data kunjungan untuk saran.");
    expect(kalimatPerawat({ dari: 8, sampai: 10 }, 30, [{ jenis: "obat", id: "x", nama: "Ambroksol" }]).some((t) => typeof t !== "string" && t.id === "x")).toBe(true);
    expect(kalimatKeuangan(true, "2026", 3_139_183, "Desember", (n) => `Rp ${n}`)).toContain("cukup sampai Desember");
    expect(kalimatKeuangan(true, "2026/2027", 1, "Juni", (n) => `Rp ${n}`)).toBe("Dengan laju belanja sekarang, anggaran 2026/2027 cukup sampai Juni, sisa sekitar Rp 1.");
    expect(kalimatKeuangan(true, "2026", -500, "Desember", (n) => `Rp ${n}`)).toContain("kurang sekitar Rp 500");
    expect(kalimatKeuangan(false, "2026", 0, "Desember", String)).toBe("Anggaran 2026 belum ditetapkan.");
  });
  it("hijriah memakai kalender Umm al-Qura", () => {
    expect(hijriah(new Date("2026-11-09T03:00:00Z"), "Asia/Jakarta")).toMatch(/^\d+ \S+ 144\d H$/);
  });
});
