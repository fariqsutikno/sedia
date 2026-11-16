import { describe, expect, it } from "vitest";
import { hitungPutusan, jumlahDisetujui, kurangiBawaan, nilaiSetuju, nilaiUsulan, ringkasUang, type BarisUang } from "./belanja";

const baris = (qty: number, qtyDisetujui: number, putusan: BarisUang["putusan"], harga: number): BarisUang => ({ qty, qtyDisetujui, putusan, harga });

describe("nilai berkas", () => {
  const b = [baris(100, 100, "setuju", 650), baris(50, 20, "kurang", 300), baris(40, 40, "tunda", 1000)];
  it("usulan menghitung semua baris, disetujui melewati yang ditunda", () => {
    expect(nilaiUsulan(b)).toBe(65_000 + 15_000 + 40_000);
    expect(nilaiSetuju(b)).toBe(65_000 + 6_000);
  });
});

describe("keputusan", () => {
  it("kurangi bawaan = setengah, kelipatan kemasan", () => {
    expect(kurangiBawaan(100)).toBe(50);
    expect(kurangiBawaan(90)).toBe(50); // 45 → 4,5 kemasan → 5 kemasan
    expect(kurangiBawaan(10)).toBe(10);
    expect(kurangiBawaan(0)).toBe(0);
  });
  it("jumlah disetujui dijepit 0..usulan; setuju dan tunda memakai usulan", () => {
    expect(jumlahDisetujui("setuju", 80)).toBe(80);
    expect(jumlahDisetujui("tunda", 80)).toBe(80);
    expect(jumlahDisetujui("kurang", 80)).toBe(40);
    expect(jumlahDisetujui("kurang", 80, 25)).toBe(25);
    expect(jumlahDisetujui("kurang", 80, 999)).toBe(80);
    expect(jumlahDisetujui("kurang", 80, -5)).toBe(0);
  });
  it("hitung putusan", () => expect(hitungPutusan([baris(1, 1, "setuju", 1), baris(1, 1, "tunda", 1), baris(1, 1, "setuju", 1)])).toEqual({ setuju: 2, kurang: 0, tunda: 1 }));
});

describe("ringkasUang (angka data awal belanja.md §3.1)", () => {
  it("terpakai Rp 9.644.400, komitmen 0 → sisa Rp 5.355.600, cukup ±5,6 bulan, batang 64,3%", () => {
    const r = ringkasUang({ anggaran: 15_000_000, terpakai: 9_644_400, komitmen: 0, bulanBerjalan: 10 });
    expect(r.sisa).toBe(5_355_600);
    expect(r.rata).toBeCloseTo(964_440);
    expect(r.bulanCukup).toBe(5.6);
    expect(r.persenTerpakai).toBe(64.3);
  });
  it("komitmen mengurangi sisa; tanpa pemakaian tidak ada perkiraan bulan", () => {
    expect(ringkasUang({ anggaran: 1000, terpakai: 100, komitmen: 300, bulanBerjalan: 2 }).sisa).toBe(600);
    expect(ringkasUang({ anggaran: 1000, terpakai: 0, komitmen: 0, bulanBerjalan: 2 }).bulanCukup).toBeNull();
    expect(ringkasUang({ anggaran: 0, terpakai: 0, komitmen: 0, bulanBerjalan: 1 }).persenTerpakai).toBe(0);
  });
});
