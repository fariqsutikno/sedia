import { describe, expect, it } from "vitest";
import { tahunAnggaranMemuat } from "./periode";
import { bedaTeks, bentukPeriode, daftarPeriode, keCsv, nomorLaporan, pembandingOtomatis, petakanPertanyaan, rekapKunjungan, saringKelompokKecil, selisih } from "./laporan";

describe("periode", () => {
  const T2026 = tahunAnggaranMemuat("2026-11-19");
  const T2025 = tahunAnggaranMemuat("2025-11-19");
  const JULI = [{ berlakuMulai: "2000-07-01", bulanMulai: 7 }];
  it("bulan, triwulan, tahun; bulan sesudah berjalan dibuang", () => {
    expect(bentukPeriode("bulan", T2026, 11, 11, true)).toMatchObject({ nama: "November 2026 (berjalan)", dari: "2026-11-01", sampai: "2026-11-30" });
    const q4 = bentukPeriode("triwulan", T2026, 4, 11, true);
    expect([q4.posisi, q4.nama]).toEqual([[10, 11], "Triwulan IV (Okt–Nov), berjalan"]);
    expect(bentukPeriode("tahun", T2026, 1, 11, true).nama).toBe("2026 (Jan–Nov)");
    expect(daftarPeriode("bulan", T2026, 3).map((p) => p.indeks)).toEqual([1, 2, 3]);
    expect(daftarPeriode("triwulan", T2026, 11)).toHaveLength(4);
  });
  it("pembanding otomatis: sebelumnya, melewati Januari, tahun lalu", () => {
    expect(pembandingOtomatis(bentukPeriode("bulan", T2026, 10, 11, true), T2025).nama).toBe("September 2026");
    expect(pembandingOtomatis(bentukPeriode("bulan", T2026, 1, 11, true), T2025).nama).toBe("Desember 2025");
    expect(pembandingOtomatis(bentukPeriode("triwulan", T2026, 1, 11, true), T2025).nama).toBe("Triwulan IV (Okt–Des)");
    const t = pembandingOtomatis(bentukPeriode("tahun", T2026, 1, 11, true), T2025);
    expect([t.nama, t.sampai]).toEqual(["2025 (Jan–Nov)", "2025-11-30"]);
  });
  it("tahun anggaran Juli: periode memakai bulan kalender aslinya, lintas tahun dan kabisat", () => {
    const ta = tahunAnggaranMemuat("2028-02-10", JULI); // Jul 2027 – Jun 2028, bulan berjalan ke-8
    const sebelum = tahunAnggaranMemuat("2027-06-30", JULI);
    expect(bentukPeriode("bulan", ta, 8, 8, true)).toMatchObject({ nama: "Februari 2028 (berjalan)", dari: "2028-02-01", sampai: "2028-02-29" });
    expect(bentukPeriode("triwulan", ta, 3, 8, true)).toMatchObject({ nama: "Triwulan III (Jan–Feb), berjalan", dari: "2028-01-01", sampai: "2028-02-29", posisi: [7, 8] });
    expect(bentukPeriode("tahun", ta, 1, 8, true)).toMatchObject({ nama: "2027/2028 (Jul–Feb)", dari: "2027-07-01", sampai: "2028-02-29" });
    expect(pembandingOtomatis(bentukPeriode("tahun", ta, 1, 8, true), sebelum)).toMatchObject({ nama: "2026/2027 (Jul–Feb)", dari: "2026-07-01", sampai: "2027-02-28" });
    expect(pembandingOtomatis(bentukPeriode("bulan", ta, 1, 8, true), sebelum).nama).toBe("Juni 2027");
    expect(daftarPeriode("triwulan", ta, 8).map((p) => p.nama)).toEqual(["Triwulan I (Jul–Sep)", "Triwulan II (Okt–Des)", "Triwulan III (Jan–Feb), berjalan"]);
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
