import { describe, expect, it } from "vitest";
import { awalBerlakuPeriode, bulanMulaiSah, bulanSelesai, tahunAnggaranMemuat, urutBulan, type VersiPeriode } from "./periode";

const JULI: VersiPeriode[] = [{ berlakuMulai: "2000-07-01", bulanMulai: 7 }];

describe("tahunAnggaranMemuat", () => {
  it("januari_tetap_tahun_kalender_bernama_tahunnya", () => {
    const t = tahunAnggaranMemuat("2026-11-20");
    expect(t).toMatchObject({ mulai: "2026-01-01", sampai: "2027-01-01", tahun: 2026, nama: "2026", teks: "Januari 2026 – Desember 2026" });
    expect(t.bulan).toHaveLength(12);
  });
  it("juli_melewati_pergantian_tahun_bernama_dua_tahun", () => {
    const t = tahunAnggaranMemuat("2026-11-20", JULI);
    expect(t).toMatchObject({ mulai: "2026-07-01", sampai: "2027-07-01", tahun: 2026, nama: "2026/2027", teks: "Juli 2026 – Juni 2027" });
    expect(t.bulan.map((b) => b.bulan)).toEqual([7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6]);
    expect(t.bulan[6]).toEqual({ tahun: 2027, bulan: 1 });
  });
  it("tepi_tahun_menentukan_tahun_mulai", () => {
    expect(tahunAnggaranMemuat("2027-06-30", JULI).mulai).toBe("2026-07-01");
    expect(tahunAnggaranMemuat("2027-07-01", JULI).mulai).toBe("2027-07-01");
    expect(tahunAnggaranMemuat("2026-12-31").sampai).toBe("2027-01-01");
    expect(tahunAnggaranMemuat("2027-01-01").mulai).toBe("2027-01-01");
  });
  it("desember_sebagai_bulan_mulai_berakhir_november", () => {
    const t = tahunAnggaranMemuat("2026-12-01", [{ berlakuMulai: "2000-12-01", bulanMulai: 12 }]);
    expect(t).toMatchObject({ mulai: "2026-12-01", sampai: "2027-12-01", nama: "2026/2027", teks: "Desember 2026 – November 2027" });
  });
  it("tahun_kabisat_29_februari_ada_di_tahun_anggarannya", () => {
    expect(tahunAnggaranMemuat("2028-02-29")).toMatchObject({ mulai: "2028-01-01", nama: "2028" });
    expect(tahunAnggaranMemuat("2028-02-29", JULI)).toMatchObject({ mulai: "2027-07-01", sampai: "2028-07-01", nama: "2027/2028" });
  });
  it("perubahan_januari_ke_juli_menghasilkan_tahun_peralihan_pendek_sesudah_tahun_berjalan", () => {
    const versi: VersiPeriode[] = [{ berlakuMulai: "2027-01-01", bulanMulai: 7 }];
    expect(tahunAnggaranMemuat("2026-11-20", versi)).toMatchObject({ mulai: "2026-01-01", sampai: "2027-01-01", nama: "2026" });
    const peralihan = tahunAnggaranMemuat("2027-03-10", versi);
    expect(peralihan).toMatchObject({ mulai: "2027-01-01", sampai: "2027-07-01", nama: "2027", teks: "Januari 2027 – Juni 2027" });
    expect(peralihan.bulan).toHaveLength(6);
    expect(tahunAnggaranMemuat("2027-07-01", versi)).toMatchObject({ mulai: "2027-07-01", sampai: "2028-07-01", nama: "2027/2028" });
  });
  it("perubahan_juli_ke_januari_peralihan_juli_sampai_desember", () => {
    const versi: VersiPeriode[] = [{ berlakuMulai: "2000-07-01", bulanMulai: 7 }, { berlakuMulai: "2027-07-01", bulanMulai: 1 }];
    expect(tahunAnggaranMemuat("2027-06-30", versi)).toMatchObject({ mulai: "2026-07-01", sampai: "2027-07-01" });
    expect(tahunAnggaranMemuat("2027-09-01", versi)).toMatchObject({ mulai: "2027-07-01", sampai: "2028-01-01", nama: "2027" });
    expect(tahunAnggaranMemuat("2028-01-01", versi)).toMatchObject({ mulai: "2028-01-01", sampai: "2029-01-01" });
  });
  it("versi_dengan_tanggal_sama_terbaru_menang_dan_kembali_ke_bulan_semula_tidak_mengubah_apa_pun", () => {
    const versi: VersiPeriode[] = [{ berlakuMulai: "2027-01-01", bulanMulai: 7 }, { berlakuMulai: "2027-01-01", bulanMulai: 1 }];
    expect(tahunAnggaranMemuat("2027-03-10", versi)).toMatchObject({ mulai: "2027-01-01", sampai: "2028-01-01" });
  });
});

describe("awalBerlakuPeriode", () => {
  it("perubahan_berlaku_di_awal_tahun_anggaran_berikutnya", () => {
    expect(awalBerlakuPeriode("2026-11-20", [])).toBe("2027-01-01");
    expect(awalBerlakuPeriode("2026-11-20", JULI)).toBe("2027-07-01");
    expect(awalBerlakuPeriode("2026-11-20", [{ berlakuMulai: "2027-01-01", bulanMulai: 7 }])).toBe("2027-01-01");
  });
});

describe("urutBulan dan bulanSelesai", () => {
  it("urutan_menghitung_dari_bulan_mulai", () => {
    const t = tahunAnggaranMemuat("2026-11-20", JULI);
    expect(urutBulan(t, "2026-11-20")).toBe(5);
    expect(urutBulan(t, "2027-01-02")).toBe(7);
    expect(urutBulan(t, "2027-07-01")).toBe(0);
    expect(urutBulan(tahunAnggaranMemuat("2026-01-05"), "2026-01-05")).toBe(1);
  });
  it("bulan_selesai_terbaru_dulu_dan_kosong_di_bulan_pertama", () => {
    const t = tahunAnggaranMemuat("2026-11-20", JULI);
    expect(bulanSelesai(t, 5)).toEqual([10, 9, 8, 7]);
    expect(bulanSelesai(t, 8)).toEqual([1, 12, 11, 10, 9, 8, 7]);
    expect(bulanSelesai(t, 1)).toEqual([]);
    expect(bulanSelesai(tahunAnggaranMemuat("2026-11-20"), 11)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });
});

describe("bulanMulaiSah", () => {
  it("hanya_bulan_1_sampai_12_yang_sah", () => {
    expect([0, 13, 1.5, "7", null].some(bulanMulaiSah)).toBe(false);
    expect([1, 12].every(bulanMulaiSah)).toBe(true);
  });
});
