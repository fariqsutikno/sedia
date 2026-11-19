import { describe, expect, it } from "vitest";
import { DAFTAR_TARIF, type TarifVersi } from "../acuanBiaya";
import { aturPeriode, kalimatTemuan, nilaiJasa, perKelompokKunjungan, perkiraanBiaya, ringkasBiaya, susunTemuan, tabelSilang, tarifPada, type BarisBiaya } from "./biaya";

const b = (id: string, tanggal: string, penanggung: BarisBiaya["penanggung"], obat: [string, number, number][], tindakan: string[] = []): BarisBiaya =>
  ({ id, tanggal, penanggung, obat: obat.map(([kelompok, jumlah, biaya]) => ({ kelompok, jumlah, biaya })), tindakan });
const BARIS = [b("1", "2026-11-03", "mahasiswi", [["Napas", 10, 1500], ["Nyeri", 6, 900]], ["Nebulizer"]), b("2", "2026-11-04", "pegawai", [["Napas", 5, 750]]), b("3", "2026-11-04", "mahasiswi", [])];

describe("biaya", () => {
  it("tarif berversi: kunjungan lama tetap memakai tarif lama", () => {
    const baru: TarifVersi = { ...DAFTAR_TARIF[0], berlakuMulai: "2026-11-05", bhp: { ...DAFTAR_TARIF[0].bhp, Nebulizer: 20000 } };
    const versi = [...DAFTAR_TARIF, baru];
    expect(tarifPada(versi, "2026-11-04").bhp.Nebulizer).toBe(9000);
    expect(tarifPada(versi, "2026-11-05").bhp.Nebulizer).toBe(20000);
    expect(ringkasBiaya([BARIS[0]], versi).layanan).toBe(9000);
    expect(nilaiJasa(BARIS[0], versi)).toBe(30000);
  });
  it("ringkasan: rata = (obat+layanan)/n, n nol → 0", () => {
    expect(ringkasBiaya(BARIS, DAFTAR_TARIF)).toMatchObject({ n: 3, obat: 3150, layanan: 9000 });
    expect(ringkasBiaya([], DAFTAR_TARIF).rata).toBe(0);
  });
  it("tabel silang: total sama dengan biaya obat, n per sel", () => {
    const t = tabelSilang(BARIS);
    expect(t.jumlah).toBe(3150);
    expect(t.baris[0]).toMatchObject({ kelompok: "Napas", total: 2250 });
    expect(t.baris[0].sel.mahasiswi).toEqual({ biaya: 1500, n: 1 });
  });
  it("periode dijepit", () => {
    expect(aturPeriode("2026-10-01", "2027-01-01", "2026-11-01", "2026-11-09")).toEqual({ dari: "2026-11-01", sampai: "2026-11-09" });
    expect(aturPeriode("2026-11-05", "2026-11-02", "2026-11-01", "2026-11-09")).toEqual({ dari: "2026-11-05", sampai: "2026-11-05" });
  });
  it("perkiraan: rentang dari laju bulan dan sepekan, Desember penuh", () => {
    const p = perkiraanBiaya({ sisaBulan: [{ tahun: 2026, bulan: 11 }, { tahun: 2026, bulan: 12 }], hari: 10, kunjunganBulanIni: 100, kunjungan7Hari: 49, rata: 5000 });
    expect(p.baris.map((x) => x.bulan)).toEqual([11, 12]);
    expect(p.baris[0].kunjungan).toEqual([140, 200]); // 20 hari sisa × 7 dan × 10 per hari
    expect(p.baris[1].kunjungan).toEqual([217, 310]);
    expect(p.total[1]).toBeGreaterThan(p.total[0]);
  });
  it("perkiraan tahun anggaran Juli–Juni: lewat pergantian tahun, Februari 2028 kabisat 29 hari", () => {
    const p = perkiraanBiaya({ sisaBulan: [{ tahun: 2027, bulan: 12 }, { tahun: 2028, bulan: 1 }, { tahun: 2028, bulan: 2 }], hari: 1, kunjunganBulanIni: 1, kunjungan7Hari: 1, rata: 1000 });
    expect(p.baris.map((x) => x.bulan)).toEqual([12, 1, 2]);
    expect(p.baris.map((x) => x.kunjungan[0])).toEqual([30, 31, 29]);
  });
  it("temuan: urut tingkat, kalimat ✦", () => {
    const rp = (n: number) => `Rp ${n}`;
    const t = susunTemuan({ bulanAkhir: "Desember", sisaAkhir: -2_000_000, adaAnggaran: true, utang: { total: 40500, n: 1 }, rata: 5000, rataLalu: 4000, cukupHari: 70, nilaiPersediaan: 9, rusak: 0, kelompokTerbesar: { kelompok: "Napas", persen: 40 }, rp, rpJt: rp });
    expect(t.map((x) => x.tingkat)).toEqual(["tindak", "tindak", "perhatikan", "perhatikan", "perhatikan"]);
    expect(kalimatTemuan(t)).toBe("2 perlu ditindak, 3 perlu diperhatikan, 0 baik. Paling dulu: anggaran bisa kurang.");
    const sehat = susunTemuan({ bulanAkhir: "Desember", sisaAkhir: 5, adaAnggaran: true, utang: { total: 0, n: 0 }, rata: 4000, rataLalu: 4000, cukupHari: 30, nilaiPersediaan: 9, rusak: 0, kelompokTerbesar: null, rp, rpJt: rp });
    const bedaStok = susunTemuan({ bulanAkhir: "Desember", sisaAkhir: 5, adaAnggaran: true, utang: { total: 0, n: 0 }, rata: 4000, rataLalu: 4000, cukupHari: 30, nilaiPersediaan: 9, rusak: 0, kelompokTerbesar: null, selisihPersediaan: -6200, rp, rpJt: rp });
    expect(bedaStok.find((x) => x.judul.startsWith("Selisih persediaan"))).toMatchObject({ tingkat: "perhatikan", aksi: { href: "/biaya?tab=lpj" } });
    expect(sehat.some((x) => x.judul.startsWith("Selisih persediaan"))).toBe(false);
    expect(kalimatTemuan(sehat)).toBe("0 perlu diperhatikan, 3 baik. Keuangan UKK sehat.");
  });
});

describe("perKelompokKunjungan", () => {
  it("tiap kunjungan masuk kelompok obat berbiaya terbesar; porsi dan rata-rata dihitung per kelompok", () => {
    const baris = [
      { id: "1", tanggal: "2026-11-01", penanggung: "mahasiswi" as const, tindakan: [], obat: [{ kelompok: "Kulit", jumlah: 1, biaya: 300 }, { kelompok: "Lambung", jumlah: 1, biaya: 100 }] },
      { id: "2", tanggal: "2026-11-02", penanggung: "mahasiswi" as const, tindakan: [], obat: [{ kelompok: "Kulit", jumlah: 1, biaya: 100 }] },
      { id: "3", tanggal: "2026-11-03", penanggung: "mahasiswi" as const, tindakan: [], obat: [{ kelompok: "Lambung", jumlah: 1, biaya: 50 }] },
    ];
    const r = perKelompokKunjungan(baris, () => 10);
    expect(r[0]).toMatchObject({ kelompok: "Kulit", n: 2, rata: 260 }); // (400+10 + 100+10) / 2 = 260
    expect(r[0].porsi).toBeCloseTo(2 / 3);
    expect(r[1]).toMatchObject({ kelompok: "Lambung", n: 1, rata: 60 });
  });
});
