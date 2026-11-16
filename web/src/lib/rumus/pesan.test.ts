import { describe, expect, it } from "vitest";
import { batasAjukanHari, eoq, jumlahSaran, kelasAbc, titikPesanDanIsiSampai, type KelasVen } from "./pesan";

// Harapan = keluaran worker/sedia_worker/simulasi.py:titik_pesan_dan_isi(d, sd, L + HARI_CEK_STOK, σL, T, Z_VEN[ven], stok_minimum),
// dijalankan 16 Nov 2026 (uv run python). Tuple: [d, sd, L, σL, T, ven, stokMinimum] -> [titik pesan, isi-sampai].
const DARI_WORKER: [[number, number, number, number, number, KelasVen, number], [number, number]][] = [
  [[10, 3, 3, 0, 30, "V", 0], [53.95808724424504, 353.95808724424506]],
  [[10, 3, 3, 1.5, 30, "V", 0], [77.58330010131073, 377.5833001013107]],
  [[10, 3, 3, 1.5, 30, "E", 0], [73.17932906867594, 373.17932906867594]],
  [[10, 3, 3, 0, 30, "E", 0], [52.322493463790934, 352.3224934637909]],
  [[10, 3, 3, 1.5, 30, "N", 0], [66.57342359423983, 366.57342359423984]],
  [[4, 2, 5, 0, 32, "N", 0], [32.05810417519467, 160.05810417519467]],
  [[4, 2, 5, 2.5, 32, "N", 0], [42.316314812424224, 170.31631481242422]],
  // obat jarang (d·(T+L) < 10): kuantil Poisson
  [[0.1, 0.3, 3, 1.5, 30, "V", 0], [2, 8]],
  [[0.1, 0.3, 3, 1.5, 30, "E", 0], [2, 8]],
  [[0.1, 0.3, 3, 1.5, 30, "N", 0], [2, 7]],
  [[0, 0, 3, 1.5, 30, "V", 2], [2, 2]], // lantai stok minimum, tanpa pemakaian
  [[0.2, 0.5, 3, 0, 30, "N", 5], [5, 11]],
];

describe("titikPesanDanIsiSampai", () => {
  it.each(DARI_WORKER)("%j", ([d, sd, lama, sdLama, jarak, ven, stokMinimum], [rop, isi]) => {
    const h = titikPesanDanIsiSampai({ d, sd, lama, sdLama, jarak, ven, stokMinimum });
    expect(h.titikPesan).toBeCloseTo(rop, 9);
    expect(h.isiSampai).toBeCloseTo(isi, 9);
  });

  it("ketidakpastian lead time menaikkan titik pesan; VEN V > E > N", () => {
    const dasar = { d: 10, sd: 3, lama: 3, jarak: 30 };
    const rop = (sdLama: number, ven: KelasVen) => titikPesanDanIsiSampai({ ...dasar, sdLama, ven }).titikPesan;
    expect(rop(1.5, "N")).toBeGreaterThan(rop(0, "N"));
    expect(rop(0, "V")).toBeGreaterThan(rop(0, "E"));
    expect(rop(0, "E")).toBeGreaterThan(rop(0, "N"));
  });
});

describe("jumlahSaran", () => {
  // Kelipatan 10 dan isi-sampai - stok mengikuti baris usulan _putar worker (ISI_PEMASOK dianggap 1).
  // Batas ED mengikuti PRD §3.4 (d·365 - stok), bukan worker (d·365 saja), dengan lantai kebutuhan sampai titik pesan.
  it("kelipatan kemasan dari isi-sampai dikurangi stok", () => {
    expect(jumlahSaran({ isiSampai: 353.958, titikPesan: 54, stokTersedia: 100, d: 10 })).toBe(260);
  });
  it("batas ED memotong jumlah: terpakai sebelum ED dikurangi stok", () => {
    expect(jumlahSaran({ isiSampai: 100, titikPesan: 5, stokTersedia: 0, d: 0.1 })).toBe(40); // 36,5 -> 40
  });
  it("stok 3000, d=10, kelas A: EOQ 1000 dipotong batas ED 650", () => {
    expect(jumlahSaran({ isiSampai: 3100, titikPesan: 54, stokTersedia: 3000, d: 10, kelas: "A", eoq: 1000 })).toBe(650);
  });
  it("obat vital tanpa pemakaian, stok minimum 2, stok 0: saran tidak nol", () => {
    const { titikPesan, isiSampai } = titikPesanDanIsiSampai({ d: 0, sd: 0, lama: 3, sdLama: 1.5, jarak: 30, ven: "V", stokMinimum: 2 });
    expect(jumlahSaran({ isiSampai, titikPesan, stokTersedia: 0, d: 0 })).toBe(10);
  });
  it("stok sudah di atas isi-sampai: nol", () => {
    expect(jumlahSaran({ isiSampai: 50, titikPesan: 20, stokTersedia: 80, d: 10 })).toBe(0);
  });
  it("berkas yang belum diterima ikut dikurangi", () => {
    expect(jumlahSaran({ isiSampai: 353.958, titikPesan: 54, stokTersedia: 100, sudahDipesan: 100, d: 10 })).toBe(160);
  });
  // EOQ dan kelas A tidak ada di worker; angka dari PRD §3.4: √(2·3650·25000 ÷ (5000·0,2)) = 427,2.
  it("EOQ menaikkan jumlah kelas A saja", () => {
    const e = eoq(3650, 25_000, 5000);
    expect(e).toBeCloseTo(427.2, 1);
    const m = { isiSampai: 120, titikPesan: 30, stokTersedia: 100, d: 10, eoq: e };
    expect(jumlahSaran({ ...m, kelas: "A" })).toBe(430);
    expect(jumlahSaran({ ...m, kelas: "B" })).toBe(20);
  });
});

describe("batas Poisson dan normal", () => {
  const dasar = { sd: 0, lama: 3, sdLama: 2, jarak: 32, ven: "N" as KelasVen }; // L' = 4, d·(T+L') = 36·d
  const rop = (d: number, sd = 0) => titikPesanDanIsiSampai({ ...dasar, d, sd }).titikPesan;
  it("tepat di bawah dan di atas BATAS_POISSON: tidak turun tajam", () => {
    // Worker (Poisson saja): d=0,26 -> 3 lalu d=0,28 -> 2,04 (tebing). Di sini max(Poisson, normal): 3 vs 2,04 (jalur normal tetap).
    expect(rop(0.27)).toBeCloseTo(3, 9);
    expect(rop(0.28)).toBeCloseTo(0.28 * 4 + 1.6448536269514715 * 0.28 * 2, 9);
  });
  it("jalur normal dengan σd = 0 hanya memakai σL", () => {
    expect(rop(10)).toBeCloseTo(10 * 4 + 1.6448536269514715 * 10 * 2, 9);
  });
  it("d = 0 tanpa lantai: nol", () => {
    expect(titikPesanDanIsiSampai({ ...dasar, d: 0 })).toEqual({ titikPesan: 0, isiSampai: 0 });
  });
});

describe("batasAjukanHari dan kelasAbc", () => {
  it("batas ajukan = hari sampai stok menyentuh titik pesan", () => {
    expect(batasAjukanHari(100, 54, 10)).toBe(4);
    expect(batasAjukanHari(50, 54, 10)).toBe(0);
    expect(batasAjukanHari(50, 5, 0)).toBe(Infinity);
  });
  it("ABC: kumulatif <= 70% A, <= 90% B, sisanya C", () => {
    const k = kelasAbc([{ id: "c", biaya: 5 }, { id: "a", biaya: 60 }, { id: "b", biaya: 25 }, { id: "d", biaya: 10 }]);
    expect([k.get("a"), k.get("b"), k.get("d"), k.get("c")]).toEqual(["A", "B", "C", "C"]);
  });
});
