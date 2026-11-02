import { describe, expect, it } from "vitest";
import { bersihkanIzin, izinEfektif, KUNCI_IZIN, menuTerlihat, type IzinPaket } from "./izin";

const apoteker: IzinPaket = { resep: "kerjakan", stok: "kerjakan", terima: "kerjakan", opname: "kerjakan", pesanan: "kerjakan" };
const kasir: IzinPaket = { kasir: "kerjakan", resep: "lihat" };
const pemilik: IzinPaket = { persetujuan_pesanan: "setujui", selisih_stok: "setujui", laporan: "kerjakan", stok: "lihat", kasir: "lihat", pengaturan: "kerjakan" };

describe("izinEfektif", () => {
  it("rina_apoteker_kasir", () => {
    const i = izinEfektif([apoteker, kasir], {}, "klinik_pratama");
    expect(i.resep).toBe("kerjakan");
    expect(i.kasir).toBe("kerjakan");
    expect(i.persetujuan_pesanan).toBe("none");
    expect(Object.keys(i).sort()).toEqual([...KUNCI_IZIN].sort());
  });

  it("gabung_ambil_level_tertinggi", () => {
    expect(izinEfektif([{ stok: "lihat" }, { stok: "kerjakan" }], {}, "klinik_pratama").stok).toBe("kerjakan");
    expect(izinEfektif([{ stok: "kerjakan" }, { stok: "lihat" }], {}, "klinik_pratama").stok).toBe("kerjakan");
  });

  it("override_menggantikan_hasil_gabungan", () => {
    const i = izinEfektif([apoteker], { resep: "lihat", laporan: "lihat" }, "klinik_pratama");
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

describe("menuTerlihat", () => {
  it("sari_pemilik_klinik_pratama", () => {
    const m = menuTerlihat(izinEfektif([pemilik], {}, "klinik_pratama"), "klinik_pratama");
    expect(m).toEqual(expect.arrayContaining(["persetujuan", "laporan", "catatan", "stok", "perkiraan", "pengaturan", "hariini", "cara"]));
    expect(m).not.toContain("resep");
    expect(m).not.toContain("terima");
  });

  it("laila_pos_perawat_menu_dimatikan_profil", () => {
    const semua = izinEfektif([{ pasien: "kerjakan", pemeriksaan: "kerjakan", resep: "kerjakan", kasir: "kerjakan", stok: "kerjakan", opname: "kerjakan", pesanan: "kerjakan" }], {}, "pos_perawat");
    const m = menuTerlihat(semua, "pos_perawat");
    for (const x of ["antrean", "kasir", "tagihan", "resep"] as const) expect(m).not.toContain(x);
    expect(m).toEqual(expect.arrayContaining(["pasien", "periksa", "stok", "opname", "usulan"]));
  });

  it("ukk_tanpa_tagihan", () => {
    const m = menuTerlihat(izinEfektif([kasir], {}, "ukk"), "ukk");
    expect(m).toContain("kasir");
    expect(m).not.toContain("tagihan");
  });

  it("urutan_sesuai_grup_dan_hanya_lihat_ke_atas", () => {
    const m = menuTerlihat(izinEfektif([{ stok: "none", resep: "lihat", laporan: "lihat" }], {}, "klinik_pratama"), "klinik_pratama");
    expect(m).toEqual(["hariini", "resep", "laporan", "catatan", "cara"]);
  });

  it("admin_dengan_pengaturan_kerjakan_melihat_catatan", () => {
    const m = menuTerlihat(izinEfektif([{ pengaturan: "kerjakan" }], {}, "klinik_pratama"), "klinik_pratama");
    expect(m).toEqual(["hariini", "catatan", "pengaturan", "cara"]);
  });
});
