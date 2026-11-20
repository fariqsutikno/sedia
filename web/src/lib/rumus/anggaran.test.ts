import { describe, expect, it } from "vitest";
import { AMBANG_PERINGATAN_BAWAAN, jatahKumulatif, jatahPerBulan, keteranganPencairan, perkirakanSisaTahun, perluPersetujuanPimpinan, persenCair, rekapBulanKas, sisaMenipis, susunBukuKas } from "./anggaran";

// Contoh seed 9 Nov di PRD anggaran.md §8.
const BELANJA_JAN_OKT = [650_000, 1_220_000, 1_185_000, 910_000, 940_000, 560_000, 610_000, 1_105_000, 1_303_900, 1_120_000];
const TALANGAN_NOV = 40_500;
const JAN_DES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const JUL_JUN = [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6];

describe("perkirakanSisaTahun", () => {
  const nyata = [...BELANJA_JAN_OKT, TALANGAN_NOV, 0];
  const terpakai = BELANJA_JAN_OKT.reduce((s, x) => s + x, 0) + TALANGAN_NOV;
  const p = perkirakanSisaTahun({ belanjaPerBulan: nyata, bulan: JAN_DES, urut: 11, sisa: 15_000_000 - terpakai });

  it("rata-rata dari bulan tertutup, perkiraan Nov dan Des mengikuti bobot", () => {
    expect(p.rata).toBeCloseTo(960_390, 0);
    expect(p.perBulan).toEqual([1_200_488, 1_056_429]);
  });
  it("kebutuhan = Nov dikurangi yang sudah dibelanjakan + Des; akhir 3.139.183 → cukup", () => {
    expect(p.butuh).toBe(2_216_417);
    expect(p.akhir).toBe(3_139_183);
    expect(p.cukup).toBe(true);
  });
  it("tidak cukup bila sisa lebih kecil dari kebutuhan", () => {
    expect(perkirakanSisaTahun({ belanjaPerBulan: nyata, bulan: JAN_DES, urut: 11, sisa: 1_000_000 }).cukup).toBe(false);
  });
  it("Januari: belum ada bulan tertutup, tanpa perkiraan", () => {
    const j = perkirakanSisaTahun({ belanjaPerBulan: Array(12).fill(0), bulan: JAN_DES, urut: 1, sisa: 5 });
    expect(j.butuh).toBe(0);
    expect(j.cukup).toBe(true);
  });
  it("mulai Juli: bobot mengikuti bulan kalender, bulan ke-5 (Nov) memperkirakan Nov-Jun", () => {
    const belanja = [610_000, 1_105_000, 1_303_900, 1_120_000, 40_500, 0, 0, 0, 0, 0, 0, 0]; // Jul-Nov
    const j = perkirakanSisaTahun({ belanjaPerBulan: belanja, bulan: JUL_JUN, urut: 5, sisa: 10_000_000 });
    expect(j.rata).toBeCloseTo((610_000 + 1_105_000 + 1_303_900 + 1_120_000) / 4, 0);
    expect(j.perBulan).toHaveLength(8);
    expect(j.perBulan[0]).toBe(Math.round(j.rata * 1.25)); // November
    expect(j.perBulan[2]).toBe(Math.round(j.rata * 0.7)); // Januari
  });
});

describe("jatah", () => {
  it("rata: anggaran dibagi 12; pola: jumlah sama dengan anggaran", () => {
    expect(jatahPerBulan(12_000_000, "rata", JAN_DES)[3]).toBe(1_000_000);
    expect(jatahKumulatif(15_000_000, "pola", JAN_DES).at(-1)).toBeCloseTo(15_000_000, 3);
  });
  it("mulai Juli: pola mengikuti bobot bulan kalender, jumlah tetap anggaran; tahun peralihan 6 bulan dibagi rata 6", () => {
    const j = jatahPerBulan(12_000_000, "pola", JUL_JUN);
    expect(j.reduce((a, b) => a + b, 0)).toBeCloseTo(12_000_000, 3);
    expect(j[0] / j[5]).toBeCloseTo(0.6 / 1.1, 6); // Juli : Desember
    expect(jatahPerBulan(6_000_000, "rata", [1, 2, 3, 4, 5, 6])).toEqual(Array(6).fill(1_000_000));
  });
});

describe("buku kas", () => {
  const kas = susunBukuKas([
    { tanggal: "2026-10-05", ket: "Belanja", sub: "", masuk: 0, keluar: 300 },
    { tanggal: "2026-10-05", ket: "Pencairan", sub: "", masuk: 1000, keluar: 0 },
    { tanggal: "2026-11-02", ket: "Belanja", sub: "", masuk: 0, keluar: 200 },
  ]);
  it("masuk dulu bila tanggal sama; saldo kumulatif", () => {
    expect(kas.map((b) => b.saldo)).toEqual([1000, 700, 500]);
  });
  it("rekap bulan: saldo awal dari bulan sebelumnya", () => {
    expect(rekapBulanKas(kas, 2026, 11)).toMatchObject({ saldoAwal: 700, masuk: 0, keluar: 200, saldoAkhir: 500 });
    expect(rekapBulanKas(kas, 2026, 10)).toMatchObject({ saldoAwal: 0, masuk: 1000, keluar: 300, saldoAkhir: 700 });
  });
  it("rekap Desember berakhir di awal Januari berikutnya", () => {
    const akhirTahun = susunBukuKas([{ tanggal: "2026-12-31", ket: "Belanja", sub: "", masuk: 0, keluar: 5 }, { tanggal: "2027-01-01", ket: "Belanja", sub: "", masuk: 0, keluar: 7 }]);
    expect(rekapBulanKas(akhirTahun, 2026, 12)).toMatchObject({ keluar: 5 });
  });
});

describe("kecil-kecil", () => {
  it("persen cair satu desimal dan dibatasi anggaran", () => {
    expect(persenCair(12_000_000, 15_000_000)).toBe(80);
    expect(persenCair(20_000_000, 15_000_000)).toBe(100);
  });
  it("keterangan pencairan berikutnya", () => {
    expect(keteranganPencairan(3)).toBe("Pencairan keempat");
    expect(keteranganPencairan(9)).toBe("Pencairan berikutnya");
  });
});

describe("batas persetujuan", () => {
  it("pimpinan_hanya_bila_nilai_di_atas_batas", () => {
    expect(perluPersetujuanPimpinan(5_000_000, null)).toBe(false);
    expect(perluPersetujuanPimpinan(1_000_000, 1_000_000)).toBe(false);
    expect(perluPersetujuanPimpinan(1_000_001, 1_000_000)).toBe(true);
  });
  it("peringatan_sisa_di_bawah_ambang_dan_hanya_bila_anggaran_ada", () => {
    expect(sisaMenipis(999_999, AMBANG_PERINGATAN_BAWAAN, true)).toBe(true);
    expect(sisaMenipis(1_000_000, AMBANG_PERINGATAN_BAWAAN, true)).toBe(false);
    expect(sisaMenipis(-1, AMBANG_PERINGATAN_BAWAAN, true)).toBe(true);
    expect(sisaMenipis(0, AMBANG_PERINGATAN_BAWAAN, false)).toBe(false);
  });
});
