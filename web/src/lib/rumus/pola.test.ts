import { describe, expect, it } from "vitest";
import { polaHarga, polaKoreksi, polaSelisih, urutkanPola } from "./pola";

const s = (opnameId: string, delta: number) => ({ opnameId, obatId: "pct", obat: "Parasetamol 500 mg", satuan: "tablet", delta });

describe("pola tidak biasa", () => {
  it("selisih: kurang di 3 opname berturut-turut, ringkasan dari yang terlama", () => {
    const p = polaSelisih(["c", "b", "a"], [s("a", -12), s("b", -8), s("c", -10)]);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ tingkat: "tinggi", obyek: "Parasetamol 500 mg", kunci: "pct:c", ringkasan: "Kurang di 3 opname terakhir: −12, −8, −10 tablet." });
  });
  it("selisih: satu opname cocok/lebih memutus rangkaian; kurang dari 3 opname tidak ditandai", () => {
    expect(polaSelisih(["c", "b", "a"], [s("a", -12), s("b", 2), s("c", -10)])).toEqual([]);
    expect(polaSelisih(["c", "b", "a"], [s("a", -12), s("c", -10)])).toEqual([]);
    expect(polaSelisih(["b", "a"], [s("a", -1), s("b", -1)])).toEqual([]);
  });
  it("harga: baru ≥ +30% dari median sebelumnya, hanya yang baru", () => {
    const r = (id: string, harga: number, mulai: string) => ({ id, obatId: "ora", obat: "Oralit", harga, mulai, dibuat: 0 });
    const p = polaHarga("2026-11-09", [r("1", 3000, "2026-09-01"), r("2", 3000, "2026-10-01"), r("3", 4500, "2026-11-08")]);
    expect(p[0]).toMatchObject({ pola: "harga", kunci: "3", ringkasan: "Rp 4.500 per satuan; biasanya Rp 3.000 (+50%)." });
    expect(polaHarga("2026-11-09", [r("1", 3000, "2026-09-01"), r("3", 3500, "2026-11-08")])).toEqual([]); // +17%
    expect(polaHarga("2026-12-30", [r("1", 3000, "2026-09-01"), r("3", 4500, "2026-11-08")])).toEqual([]); // sudah lama
    expect(polaHarga("2026-11-09", [r("3", 4500, "2026-11-08")])).toEqual([]); // tanpa pembanding
  });
  it("koreksi: dua atau lebih oleh satu pelaku", () => {
    const k = (id: string, penggunaId: string) => ({ id, penggunaId, nama: `N${penggunaId}` });
    expect(polaKoreksi([k("1", "a"), k("2", "a"), k("3", "b")]).map((p) => p.obyek)).toEqual(["Na"]);
  });
  it("urut Tinggi dulu", () => {
    const [a] = polaSelisih(["c", "b", "a"], [s("a", -1), s("b", -1), s("c", -1)]);
    const [b] = polaKoreksi([{ id: "1", penggunaId: "a", nama: "x" }, { id: "2", penggunaId: "a", nama: "x" }]);
    expect(urutkanPola([b, a]).map((p) => p.pola)).toEqual(["selisih", "koreksi"]);
  });
});
