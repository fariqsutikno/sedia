import { describe, expect, it } from "vitest";
import { habisAtauLama, habisTeks, hariKeEd, risikoEd, statusStok } from "./stok";

const sekarang = new Date("2026-11-02T09:00:00+07:00");
const ed = (d: number) => new Date(sekarang.getTime() + d * 86_400_000).toISOString().slice(0, 10);
const b = (id: string, d: number, jumlah: number, hargaBeli: number) => ({ id, ed: ed(d), jumlah, hargaBeli });

describe("rumus stok", () => {
  it("habisTeks", () => {
    expect(habisTeks(0.36)).toBe("habis hari ini");
    expect(habisTeks(1.5)).toBe("habis besok");
    expect(habisTeks(9.8)).toBe("habis dalam 9 hari");
  });
  it("habisAtauLama", () => {
    expect(habisAtauLama(50, 0)).toBe("lebih dari setahun");
    expect(habisAtauLama(10, 28)).toBe("habis hari ini");
    expect(habisAtauLama(0, 50)).toBe("habis hari ini");
    expect(habisAtauLama(1000, 2)).toBe("lebih dari setahun");
  });
  it("risikoEd", () => {
    expect(risikoEd([b("a", 25, 100, 300), b("b", 330, 80, 300)], 10, sekarang).nilai).toBe(0);
    const v = risikoEd([b("a", 40, 1500, 100)], 12, sekarang);
    expect([v.sisa, v.nilai, v.perBatch.a]).toEqual([1020, 102000, 1020]);
    expect(risikoEd([b("a", 60, 1000, 80)], 6, sekarang).nilai).toBe(51200);
    const l = risikoEd([b("a", 50, 300, 1200)], 1, sekarang);
    expect([l.nilai, l.jarang]).toEqual([300000, false]);
    expect(risikoEd([b("a", 50, 300, 1200)], 0.4, sekarang).jarang).toBe(false);
    const j = risikoEd([b("a", 50, 300, 1200)], 0.1, sekarang);
    expect([j.jarang, j.nilai, j.sisa]).toEqual([true, 0, 295]);
  });
  it("statusStok", () => {
    expect(statusStok(10, 10, 0, false)).toBe("Hampir habis");
    expect(statusStok(80, 30, 102000, false)).toBe("Perlu dipakai dulu");
    expect(statusStok(80, 30, 0, false)).toBe("Cukup");
  });
  it("hariKeEd_zona_jakarta", () => {
    expect(hariKeEd("2026-11-03", new Date("2026-11-02T16:30:00Z"))).toBe(1);
  });
});
