import { describe, expect, it } from "vitest";
import { PAKET_BAWAAN } from "../db/seed/data";
import { bersihkanHalaman, HALAMAN, menuDalamPaket } from "./halaman";
import { inisialDari } from "./nama";
import { tumpukBaru } from "./tumpukLaci";

const urutan = (kunci: string) => menuDalamPaket(PAKET_BAWAAN[kunci].halaman);
const grupTerlihat = (kunci: string) => urutan(kunci).filter((h) => h.judulGrup).map((h) => h.judulGrup);

describe("menu per paket (kerangka.md §3.1)", () => {
  it("memuat 14 halaman dengan id unik", () => {
    expect(HALAMAN).toHaveLength(14);
    expect(new Set(HALAMAN.map((h) => h.id)).size).toBe(14);
  });
  it("perawat: 13 item, lima judul grup", () => {
    expect(urutan("perawat")).toHaveLength(13);
    expect(grupTerlihat("perawat")).toEqual(["Pelayanan", "Obat & uang", "Data", "Sistem", "Layar depan · buka di tab sendiri juga bisa"]);
  });
  it("keuangan: 10 item, tanpa judul Pelayanan (Stok tanpa judul)", () => {
    const m = urutan("keuangan");
    expect(m.map((h) => h.id)).toEqual(["beranda", "stok", "belanja", "anggaran", "biaya", "perkiraan", "laporan", "katalog", "aktivitas", "pengaturan"]);
    expect(grupTerlihat("keuangan")).toEqual(["Obat & uang", "Data", "Sistem"]);
  });
  it("menu HP: empat jalan pintas yang ada di halaman paket", () => {
    for (const p of Object.values(PAKET_BAWAAN)) {
      expect(p.menuHp).toHaveLength(4);
      for (const id of p.menuHp) expect(p.halaman).toContain(id);
    }
  });
  it("json tersimpan dibersihkan dari id asing", () => {
    expect(bersihkanHalaman(["stok", "hari-ini", 3])).toEqual(["stok"]);
    expect(bersihkanHalaman(null)).toEqual([]);
  });
});

describe("inisialDari", () => {
  it("tanpa gelar depan", () => {
    expect(inisialDari("Ns. Laila Rahmawati, S.Kep.")).toBe("LR");
    expect(inisialDari("Wisnu Jatmiko, S.E., M.M.")).toBe("WJ");
  });
});

describe("tumpukBaru", () => {
  const a = { jenis: "obat", id: "1", nama: "A" } as const, b = { ...a, id: "2", nama: "B" }, c = { ...a, id: "3", nama: "C" };
  it("dari halaman = laci baru; dari laci = tumpuk; ketiga menggantikan kedua", () => {
    expect(tumpukBaru([a], b, false)).toEqual([b]);
    expect(tumpukBaru([a], b, true)).toEqual([a, b]);
    expect(tumpukBaru([a, b], c, true)).toEqual([a, c]);
  });
});
