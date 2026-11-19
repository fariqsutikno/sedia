import { describe, expect, it } from "vitest";
import {
  dasarKelompok, faktorObat, gabung, labelPekan, musimHujanBelumTerbukti, namaLayar, noPekan, penyebabFaktor, persenTeks, perubahanDariPekanLalu, rentangPekan,
  tambahanFaktor, tebakanLampau, tingkatPanas, tingkatTepat, yangMenonjol, type KelompokHitung,
} from "./perkiraan";
import { hitungSebaran, kelompokDariKode, type Kedatangan } from "./perkiraanSebaran";
import { hitungKebutuhan } from "./perkiraanKebutuhan";

const kel = (o: Partial<KelompokHitung> = {}): KelompokHitung => ({
  nama: "A", nyata: [10, 12], tebak: [null, 11], depan: [20, 20, 20, 20], bawah: [16, 16, 16, 16], atas: [24, 24, 24, 24],
  faktor: 1.25, meleset: 30, lama: 40, ...o,
});

describe("pekan ISO", () => {
  it("nomor_dan_rentang", () => {
    expect(noPekan("2026-11-09")).toBe(46);
    expect(noPekan("2026-12-28")).toBe(53);
    expect(noPekan("2027-01-04")).toBe(1);
    expect(rentangPekan("2026-11-09")).toBe("9–15 Nov");
    expect(rentangPekan("2026-11-30")).toBe("30 Nov–6 Des");
    expect(labelPekan("2026-11-09")).toBe("Pekan 46 (9–15 Nov)");
  });
  it("persen_pakai_minus_sebenarnya", () => {
    expect(persenTeks(0.274)).toBe("+27%");
    expect(persenTeks(-0.12)).toBe("−12%");
  });
});

describe("tambahan faktor", () => {
  it("nilai_dikurangi_nilai_per_faktor", () => {
    expect(dasarKelompok(kel())).toBe(16);
    expect(tambahanFaktor(kel())).toBe(4);
    expect(tambahanFaktor(kel({ faktor: 0.8 }))).toBe(-5);
    expect(tambahanFaktor(kel({ faktor: 1 }))).toBe(0);
  });
  it("musim_hujan_dan_penyebab", () => {
    expect(penyebabFaktor("Kasus batuk pilek diperkirakan naik 23% (musim hujan)")).toBe("Musim hujan");
    expect(penyebabFaktor("Kasus diare stabil")).toBeNull();
    expect(musimHujanBelumTerbukti("naik 23% (musim hujan)")).toBe(true);
    expect(musimHujanBelumTerbukti("naik 10% (ujian)")).toBe(false);
  });
});

describe("gabung", () => {
  it("satu_kelompok_sama_persis", () => {
    const g = gabung("A", [kel()]);
    expect(g.depan).toEqual([20, 20, 20, 20]);
    expect(g.bawah).toEqual([16, 16, 16, 16]);
    expect(g.atas).toEqual([24, 24, 24, 24]);
    expect(g.dasar).toBe(16);
  });
  it("jumlah_beberapa_kelompok", () => {
    const g = gabung("Semua", [kel(), kel({ nyata: [null, 5], tebak: [null, null], meleset: 20, lama: null })]);
    expect(g.depan[0]).toBe(40);
    expect(g.nyata).toEqual([10, 17]);
    expect(g.tebak).toEqual([null, 11]);
    expect(g.dasar).toBe(32);
    expect(g.meleset).toBe(25);
    expect(g.lama).toBe(40);
    expect(g.bawah[0]).toBeCloseTo(40 - Math.sqrt(32), 5); // kuadratur, bukan jumlah batas (32)
    expect(g.bawah[0]).toBeGreaterThan(32);
  });
});

describe("perubahan dari pekan lalu", () => {
  it("terhadap_pekan_nyata_terakhir_yang_terisi", () => {
    expect(perubahanDariPekanLalu([40, 50, null], [60, 70])).toBeCloseTo(0.2, 10);
    expect(perubahanDariPekanLalu([null], [60])).toBe(0);
    expect(perubahanDariPekanLalu([50], [25])).toBe(-0.5);
  });
});

describe("faktorObat", () => {
  it("rata_perkiraan_per_rata_empat_nyata_terakhir", () => {
    expect(faktorObat([60, 60, 60, 60], [1, 2, 40, 50, 50, 40])).toBe(60 / 45);
    expect(faktorObat([10, 10], [null, null])).toBe(1);
    expect(faktorObat([10, 10], [0, 0])).toBe(1);
  });
});

describe("tebakanLampau", () => {
  it("membalik_residu_relatif", () => {
    // y=60, ŷ=50 → r=(60-50)/50=0.2; y=40, ŷ=0.5 → r=(40-0.5)/1=39.5
    expect(tebakanLampau([60, 40], [0.2, 39.5])).toEqual([50, 0.5]);
  });
  it("sejajar_dari_belakang_dan_lewati_null", () => {
    expect(tebakanLampau([5, 60, null, 60], [0.2, 0.2])).toEqual([null, 50, null, 50]);
  });
  it("tanpa_residu_semua_null", () => {
    expect(tebakanLampau([1, 2], undefined)).toEqual([null, null]);
    expect(tebakanLampau([1, 2], [])).toEqual([null, null]);
  });
});

describe("peta panas", () => {
  it("tingkat_lima_dan_batas", () => {
    expect(tingkatPanas(10, 10, 20)).toBe(0);
    expect(tingkatPanas(20, 10, 20)).toBe(4);
    expect(tingkatPanas(15, 10, 20)).toBe(2);
    expect(tingkatPanas(5, 5, 5)).toBe(0); // semua sama: pembagi dipaksa 1
  });
  it("tingkat_tepat", () => {
    expect(tingkatTepat(20)).toBe(4);
    expect(tingkatTepat(50)).toBe(0);
    expect(tingkatTepat(5)).toBe(4);
    expect(tingkatTepat(80)).toBe(0);
  });
});

describe("yang menonjol", () => {
  const minggu = ["2026-09-07", "2026-09-14", "2026-09-21", "2026-09-28", "2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26"];
  it("naik_beruntun_puncak_lonjakan", () => {
    const r = yangMenonjol([
      { nama: "Batuk pilek", nilai: [50, 40, 38, 41, 45, 52, 58, 63] },
      { nama: "Maag", nilai: [30, 30, 30, 70, 30, 30, 30, 30] },
      { nama: "Diare", nilai: [20, 21, 20, 19, 20, 21, 20, 40] },
      { nama: "Kulit", nilai: [10, 10, 10, 10, 10, 10, 10, 10] },
    ], minggu);
    expect(r).toEqual([
      { nama: "Batuk pilek", teks: "terus naik sejak pekan 39" },
      { nama: "Maag", teks: "memuncak pekan 40" },
      { nama: "Diare", teks: "melonjak pekan 44" },
    ]);
  });
  it("kosong_bila_tak_ada_atau_ada_null", () => {
    expect(yangMenonjol([{ nama: "X", nilai: [5, 5, 5, 5, 5, 5, 5, 5] }, { nama: "Y", nilai: [1, null, 3, 4, 5, 6, 7, 8] }], minggu)).toEqual([]);
  });
});

describe("namaLayar", () => {
  it("peta_dan_cadangan", () => {
    expect(namaLayar("Lambung")).toBe("Maag");
    expect(namaLayar("Penyakit kronis")).toBe("Penyakit kronis");
  });
});

describe("sebaran anonim", () => {
  const baris = (n: number, f: (i: number) => Partial<Kedatangan> = () => ({})): Kedatangan[] =>
    Array.from({ length: n }, (_, i) => ({ pasienId: `p${i}`, tanggal: "2026-10-05", angkatan: 2025, mahasiswi: true, ...f(i) }));

  it("null_bila_kurang_dari_30_kunjungan", () => {
    expect(hitungSebaran(baris(29))).toBeNull();
  });
  it("angkatan_hari_dan_persen", () => {
    // 2026-10-05 = Senin, 2026-10-06 = Selasa
    const s = hitungSebaran(baris(40, (i) => ({ angkatan: i < 20 ? 2025 : i < 30 ? 2024 : 2023, tanggal: i < 10 ? "2026-10-06" : "2026-10-05" })))!;
    expect(s.total).toBe(40);
    expect(s.angkatan).toEqual([{ label: "2025", persen: 50 }, { label: "2024", persen: 25 }, { label: "2023", persen: 25 }]);
    expect(s.hari).toEqual([75, 25, 0, 0, 0, 0, 0]);
  });
  it("angkatan_kecil_digabung_dan_bukan_mahasiswi", () => {
    const s = hitungSebaran(baris(40, (i) => (i < 3 ? { angkatan: 2019 } : i < 10 ? { mahasiswi: false, angkatan: null } : {})))!;
    expect(s.angkatan.map((a) => a.label)).toEqual(["2025", "Bukan mahasiswi", "Lainnya"]);
    expect(s.angkatan.at(-1)).toEqual({ label: "Lainnya", persen: 8 });
  });
  it("berulang_dalam_30_hari_dan_disaring_kelompok_kecil", () => {
    const dua = (n: number) => Array.from({ length: n }, (_, i) => [
      { pasienId: `u${i}`, tanggal: "2026-10-01", angkatan: 2025, mahasiswi: true },
      { pasienId: `u${i}`, tanggal: "2026-10-30", angkatan: 2025, mahasiswi: true },
    ]).flat();
    const lain = baris(30, (i) => ({ pasienId: `x${i}` }));
    expect(hitungSebaran([...dua(5), ...lain])!.berulang).toBe(5);
    expect(hitungSebaran([...dua(4), ...lain])!.berulang).toBeNull(); // empat orang: terlalu sedikit untuk ditampilkan
    const jauh = [{ pasienId: "j", tanggal: "2026-08-01", angkatan: 2025, mahasiswi: true }, { pasienId: "j", tanggal: "2026-10-01", angkatan: 2025, mahasiswi: true }];
    expect(hitungSebaran([...jauh, ...lain, ...dua(5).slice(0, 0)])!.berulang).toBeNull(); // 61 hari: bukan berulang
  });
  it("tanpa_identitas_di_keluaran", () => {
    expect(JSON.stringify(hitungSebaran(baris(40)))).not.toContain("p1");
  });
  it("kode_icd_awalan_terpanjang", () => {
    const peta = [{ id: "a", prefiks: ["K"] }, { id: "b", prefiks: ["K30", "R10"] }];
    expect(kelompokDariKode("K30", peta)).toBe("b");
    expect(kelompokDariKode("K29.7", peta)).toBe("a");
    expect(kelompokDariKode("Z99", peta)).toBeNull();
  });
});

describe("kebutuhan obat", () => {
  const obat = { harian: 8, sdHarian: 3, stok: 300, lamaKirim: 2, stokMinimum: 0 };
  it("faktor_naik_menaikkan_kebutuhan_dan_kurang", () => {
    const biasa = hitungKebutuhan(obat, 1);
    const naik = hitungKebutuhan(obat, 1.5);
    expect(naik.perHari).toBe(12);
    expect(naik.butuh).toBeGreaterThan(biasa.butuh);
    expect(naik.pakai).toBe(Math.ceil(12 * (32 + 3 + 2 + 1))); // jarak + (setuju 3 + kirim 2 + cek 1) = 38 hari
    expect(naik.butuh).toBe(naik.pakai + naik.cadangan);
    expect(naik.cadangan).toBeGreaterThan(0);
  });
  it("kurang_nol_bila_stok_cukup_dan_kelipatan_sepuluh", () => {
    expect(hitungKebutuhan({ ...obat, stok: 100_000 }, 1).kurang).toBe(0);
    const k = hitungKebutuhan({ ...obat, stok: 10 }, 1);
    expect(k.kurang).toBeGreaterThan(0);
    expect(k.kurang % 10).toBe(0);
    expect(k.cukupHari).toBe(1);
  });
  it("tanpa_pemakaian_cukup_selamanya", () => {
    expect(hitungKebutuhan({ ...obat, harian: 0, sdHarian: 0 }, 1.4).cukupHari).toBe(Infinity);
  });
});
