import { describe, expect, it } from "vitest";
import { desimal, stokKeWire } from "./wire";

describe("wire stok", () => {
  it("jumlah_string_desimal_dan_snake_case", () => {
    expect(desimal(10)).toBe("10");
    expect(desimal(0.5)).toBe("0.5");
    expect(desimal(0.1 + 0.2)).toBe("0.3");
    const w = stokKeWire({
      obatId: "x", nama: "n", isi: "i", golongan: "biasa", satuan: "tablet", stok: 10, harian: 0.5, hariCukup: Infinity,
      edTerdekatHari: null, nilaiBerisiko: 1500, jarang: false, lamaKirim: 2, status: "Cukup", titikPesan: 5, isiSampai: 50,
      golonganObat: "bebas", rak: null, lewatEd: 0, noBatches: [],
    });
    expect(w).toMatchObject({ obat_id: "x", stok: "10", harian: "0.5", hari_cukup: null, ed_terdekat_hari: null, nilai_berisiko: 1500, lama_kirim: 2 });
  });
});
