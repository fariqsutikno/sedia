import { describe, expect, it } from "vitest";
import { cocokTampil, ringkasStok, type BarisStok } from "./kalimat";

const sekarang = new Date("2026-11-02T09:00:00+07:00");
const dasar: BarisStok = {
  obatId: "o", nama: "Parasetamol", isi: "", golongan: "biasa", satuan: "tablet", stok: 100, harian: 5, hariCukup: 20,
  edTerdekatHari: 400, jarang: false, lamaKirim: 0, status: "Cukup", batches: [{ ed: "2027-12-31", jumlah: 100 }],
};

describe("ringkasStok", () => {
  it("hampir habis menyebut sisa hari", () => {
    expect(ringkasStok({ ...dasar, status: "Hampir habis", hariCukup: 4.7 }, sekarang)).toMatchObject({ tag: "Hampir habis", kalimat: "Habis ±4 hari lagi" });
  });
  it("pakai dulu menyebut batch ED terdekat dalam 90 hari", () => {
    const s = { ...dasar, status: "Perlu dipakai dulu", batches: [{ ed: "2027-12-31", jumlah: 9 }, { ed: "2026-12-31", jumlah: 40 }] };
    expect(ringkasStok(s, sekarang).kalimat).toBe("40 tablet kedaluwarsa Des 2026");
  });
  it("tanpa pemakaian: cukup tanpa angka hari", () => {
    expect(ringkasStok({ ...dasar, hariCukup: Infinity }, sekarang).kalimat).toBe("Cukup");
  });
});

describe("cocokTampil", () => {
  it("perlu ditindak = semua selain Cukup", () => {
    expect(cocokTampil(dasar, "tindak")).toBe(false);
    expect(cocokTampil({ ...dasar, status: "Perlu dipakai dulu" }, "tindak")).toBe(true);
    expect(cocokTampil({ ...dasar, status: "Perlu dipakai dulu" }, "habis")).toBe(false);
  });
});
