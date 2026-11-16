import { describe, expect, it } from "vitest";
import { bulanLpj, jatahKumulatif, jatahPerBulan, keteranganPencairan, perkirakanSisaTahun, persenCair, rekapBulanKas, susunBukuKas } from "./anggaran";

// Contoh seed 9 Nov di PRD anggaran.md §8.
const BELANJA_JAN_OKT = [650_000, 1_220_000, 1_185_000, 910_000, 940_000, 560_000, 610_000, 1_105_000, 1_303_900, 1_120_000];
const TALANGAN_NOV = 40_500;

describe("perkirakanSisaTahun", () => {
  const nyata = [...BELANJA_JAN_OKT, TALANGAN_NOV, 0];
  const terpakai = BELANJA_JAN_OKT.reduce((s, x) => s + x, 0) + TALANGAN_NOV;
  const p = perkirakanSisaTahun({ belanjaPerBulan: nyata, bulanBerjalan: 11, sisa: 15_000_000 - terpakai });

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
    expect(perkirakanSisaTahun({ belanjaPerBulan: nyata, bulanBerjalan: 11, sisa: 1_000_000 }).cukup).toBe(false);
  });
  it("Januari: belum ada bulan tertutup, tanpa perkiraan", () => {
    const j = perkirakanSisaTahun({ belanjaPerBulan: Array(12).fill(0), bulanBerjalan: 1, sisa: 5 });
    expect(j.butuh).toBe(0);
    expect(j.cukup).toBe(true);
  });
});

describe("jatah", () => {
  it("rata: anggaran dibagi 12; pola: jumlah sama dengan anggaran", () => {
    expect(jatahPerBulan(12_000_000, "rata")[3]).toBe(1_000_000);
    expect(jatahKumulatif(15_000_000, "pola").at(-1)).toBeCloseTo(15_000_000, 3);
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
});

describe("kecil-kecil", () => {
  it("bulan LPJ terbaru di atas, hanya bulan tertutup", () => {
    expect(bulanLpj(11)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(bulanLpj(1)).toEqual([]);
  });
  it("persen cair satu desimal dan dibatasi anggaran", () => {
    expect(persenCair(12_000_000, 15_000_000)).toBe(80);
    expect(persenCair(20_000_000, 15_000_000)).toBe(100);
  });
  it("keterangan pencairan berikutnya", () => {
    expect(keteranganPencairan(3)).toBe("Pencairan keempat");
    expect(keteranganPencairan(9)).toBe("Pencairan berikutnya");
  });
});
