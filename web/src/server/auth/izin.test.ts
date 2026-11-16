import { describe, expect, it } from "vitest";
import { bersihkanIzin, izinEfektif, KUNCI_IZIN, type IzinPaket } from "./izin";

const apoteker: IzinPaket = { resep: "kerjakan", stok: "kerjakan", terima: "kerjakan", opname: "kerjakan", pesanan: "kerjakan" };
const kasir: IzinPaket = { kasir: "kerjakan", resep: "lihat" };

describe("izinEfektif", () => {
  it("rina_apoteker_kasir", () => {
    const i = izinEfektif([apoteker, kasir], {});
    expect(i.resep).toBe("kerjakan");
    expect(i.kasir).toBe("kerjakan");
    expect(i.persetujuan_pesanan).toBe("none");
    expect(Object.keys(i).sort()).toEqual([...KUNCI_IZIN].sort());
  });

  it("gabung_ambil_level_tertinggi", () => {
    expect(izinEfektif([{ stok: "lihat" }, { stok: "kerjakan" }], {}).stok).toBe("kerjakan");
    expect(izinEfektif([{ stok: "kerjakan" }, { stok: "lihat" }], {}).stok).toBe("kerjakan");
  });

  it("override_menggantikan_hasil_gabungan", () => {
    const i = izinEfektif([apoteker], { resep: "lihat", laporan: "lihat" });
    expect(i.resep).toBe("lihat"); // override may lower too
    expect(i.laporan).toBe("lihat");
    expect(i.stok).toBe("kerjakan");
  });

  it("json_tersimpan_dibersihkan", () => {
    expect(bersihkanIzin({ stok: "kerjakan", resep: "dewa", asing: "setujui" })).toEqual({ stok: "kerjakan" });
    expect(bersihkanIzin(null)).toEqual({});
    expect(bersihkanIzin(["stok"])).toEqual({});
  });
});
