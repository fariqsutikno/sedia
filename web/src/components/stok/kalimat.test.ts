import { describe, expect, it } from "vitest";
import { cocokCari, cocokTampil, golonganRak, ringkasStok, type BarisStok } from "./kalimat";

const sekarang = new Date("2026-11-02T09:00:00+07:00");
const dasar: BarisStok = {
  obatId: "o", nama: "Parasetamol", isi: "", golongan: "biasa", satuan: "tablet", stok: 100, harian: 5, hariCukup: 20,
  edTerdekatHari: 400, jarang: false, lamaKirim: 0, status: "Cukup", batches: [{ ed: "2027-12-31", jumlah: 100 }],
  golonganObat: "keras", rak: null, lewatEd: 0, noBatches: ["B-1"], barcode: ["08991234567891"],
};

describe("ringkasStok", () => {
  it("hampir habis menyebut sisa hari", () => {
    expect(ringkasStok({ ...dasar, status: "Hampir habis", hariCukup: 4.7 }, sekarang)).toMatchObject({ tag: "Hampir habis", kalimat: "Habis ±4 hari lagi" });
  });
  it("pakai dulu menyebut batch ED terdekat dalam 90 hari", () => {
    const s = { ...dasar, status: "Perlu dipakai dulu", batches: [{ ed: "2027-12-31", jumlah: 9 }, { ed: "2026-12-31", jumlah: 40 }] };
    expect(ringkasStok(s, sekarang).kalimat).toBe("40 tablet kedaluwarsa Des 2026");
  });
  it("lewat ED menyebut jumlah yang masih di lemari", () => {
    expect(ringkasStok({ ...dasar, lewatEd: 15, satuan: "sachet" }, sekarang)).toMatchObject({ tag: "Lewat ED", kalimat: "15 sachet masih di lemari" });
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

describe("lewat ED, golongan, dan cari batch", () => {
  it("lewat ED ikut perlu ditindak dan punya chip sendiri", () => {
    const s = { ...dasar, lewatEd: 3 };
    expect(cocokTampil(s, "lewat")).toBe(true);
    expect(cocokTampil(s, "tindak")).toBe(true);
    expect(cocokTampil(dasar, "lewat")).toBe(false);
  });
  it("golongan diikuti rak hanya bila rak ada", () => {
    expect(golonganRak(dasar)).toBe("Obat keras");
    expect(golonganRak({ ...dasar, rak: "Lemari A" })).toBe("Obat keras · Lemari A");
  });
  it("cari mencocokkan nomor batch", () => {
    expect(cocokCari(dasar, "b-1")).toBe(true);
    expect(cocokCari(dasar, "zzz")).toBe(false);
  });
  it("cari mencocokkan barcode kemasan, juga dalam bentuk 13 digit", () => {
    expect(cocokCari(dasar, "8991234567891")).toBe(true);
    expect(cocokCari(dasar, "96385074")).toBe(false);
  });
});
