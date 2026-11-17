import { describe, expect, it } from "vitest";
import { bedaTeks, bentukPeriode, daftarPeriode, keCsv, nomorLaporan, pembandingOtomatis, petakanPertanyaan, rekapKunjungan, saringKelompokKecil, selisih } from "./laporan";

describe("periode", () => {
  it("bulan, triwulan, tahun; bulan sesudah berjalan dibuang", () => {
    expect(bentukPeriode("bulan", 2026, 11, 11, 2026)).toMatchObject({ nama: "November 2026 (berjalan)", dari: "2026-11-01", sampai: "2026-11-30" });
    const q4 = bentukPeriode("triwulan", 2026, 4, 11, 2026);
    expect([q4.bulan, q4.nama]).toEqual([[10, 11], "Triwulan IV (Okt–Nov), berjalan"]);
    expect(bentukPeriode("tahun", 2026, 1, 11, 2026).nama).toBe("2026 (Jan–Nov)");
    expect(daftarPeriode("bulan", 2026, 3).map((p) => p.indeks)).toEqual([1, 2, 3]);
    expect(daftarPeriode("triwulan", 2026, 11)).toHaveLength(4);
  });
  it("pembanding otomatis: sebelumnya, melewati Januari, tahun lalu", () => {
    expect(pembandingOtomatis(bentukPeriode("bulan", 2026, 10, 11, 2026), 11).nama).toBe("September 2026");
    expect(pembandingOtomatis(bentukPeriode("bulan", 2026, 1, 11, 2026), 11).nama).toBe("Desember 2025");
    expect(pembandingOtomatis(bentukPeriode("triwulan", 2026, 1, 11, 2026), 11).nama).toBe("Triwulan IV (Okt–Des)");
    const t = pembandingOtomatis(bentukPeriode("tahun", 2026, 1, 11, 2026), 11);
    expect([t.nama, t.sampai]).toEqual(["2025 (Jan–Nov)", "2025-11-30"]);
  });
});

describe("perbandingan dan rekap", () => {
  it("beda dan selisih", () => {
    expect(bedaTeks(231, 205)).toBe("naik 13% dari");
    expect(bedaTeks(100, 100)).toBe("sama dengan");
    expect(bedaTeks(90, 100)).toBe("turun 10% dari");
    expect(bedaTeks(5, 0)).toBeNull();
    expect(selisih(231, 205)).toEqual({ teks: "+26", arah: "naik" });
    expect(selisih(3, 3).arah).toBe("tetap");
  });
  it("rekap kunjungan dan penyaringan kelompok kecil", () => {
    const baris = [
      { kode: "J06.9", hasil: "istirahat", hariSurat: 2, diwakilkan: false }, { kode: "J06.9", hasil: "rujuk", hariSurat: null, diwakilkan: false },
      { kode: "K30", hasil: "kembali", hariSurat: null, diwakilkan: true }, { kode: null, hasil: "cukup", hariSurat: null, diwakilkan: true },
    ];
    const r = rekapKunjungan(baris);
    expect(r).toMatchObject({ n: 4, istirahat: 1, hariIstirahat: 2, rujuk: 1, diwakilkan: 2 });
    expect(r.penyakit).toEqual([{ kode: "J06.9", kasus: 2 }, { kode: "K30", kasus: 1 }]);
    expect(saringKelompokKecil(r.penyakit, null)).toEqual(r.penyakit);
    expect(saringKelompokKecil(r.penyakit, 2)).toEqual([{ kode: "J06.9", kasus: 2 }, { kode: "—", kasus: 1 }]);
  });
});

describe("tanya laporan", () => {
  it("memetakan pertanyaan dan menolak yang menunjuk orang", () => {
    expect(petakanPertanyaan("10 besar penyakit")).toEqual({ kunci: "penyakit" });
    expect(petakanPertanyaan("obat paling banyak keluar bulan ini")).toEqual({ kunci: "obat" });
    expect(petakanPertanyaan("surat istirahat dan rujukan")).toEqual({ kunci: "surat" });
    expect(petakanPertanyaan("kunjungan per bulan")).toEqual({ kunci: "tren" });
    expect(petakanPertanyaan("kamar B-12")).toEqual({ tolak: "orang" });
    expect(petakanPertanyaan("siapa yang sering sakit")).toEqual({ tolak: "orang" });
    expect(petakanPertanyaan("cuaca besok")).toEqual({ tolak: "tak_dikenal" });
  });
  it("csv dan nomor dokumen", () => {
    expect(keCsv(["A", "B"], [["x\"y", 2]])).toBe('﻿"A";"B"\r\n"x""y";"2"');
    expect(nomorLaporan(2026, 10, "obat")).toBe("LP-UKK/2026/10/02");
  });
});
