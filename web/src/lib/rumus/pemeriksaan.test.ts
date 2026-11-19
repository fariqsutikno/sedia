import { describe, expect, it } from "vitest";
import { ACUAN_BAWAAN } from "../acuanPemeriksaan";
import { alergiKena, formatNomor, menitMenunggu, peringatanVital, tambahKata, tanpaAwalan, urutkanKode } from "./pemeriksaan";

describe("pemeriksaan", () => {
  it("nomor dua digit dan tanpa awalan", () => {
    expect(formatNomor("A", 7)).toBe("A-07");
    expect(tanpaAwalan("D-01")).toBe("01");
  });
  it("menunggu paling sedikit 1 menit", () => {
    const t = new Date("2026-11-09T02:16:00Z");
    expect(menitMenunggu(new Date("2026-11-09T01:52:00Z"), t)).toBe(24);
    expect(menitMenunggu(new Date("2026-11-09T02:16:10Z"), t)).toBe(1);
  });
  it("peringatan vital: demam, rujuk, tensi", () => {
    expect(peringatanVital({ suhu: "38,2" })).toEqual(["Suhu 38,2°C: demam"]);
    expect(peringatanVital({ suhu: "39,5", tensi: "150/95" })).toEqual(["Suhu 39,5°C: demam, pertimbangkan rujuk", "Tensi 150/95: tinggi"]);
    expect(peringatanVital({ tensi: "85/60" })).toEqual(["Tensi 85/60: rendah"]);
    expect(peringatanVital({ suhu: "36,8", tensi: "110/70" })).toEqual([]);
  });
  it("kode: kecocokan keluhan didahulukan, lalu kunjungan per bulan", () => {
    expect(urutkanKode(ACUAN_BAWAAN.penyakit, "").map((x) => x.kode.kode).slice(0, 2)).toEqual(["J06.9", "K30"]);
    expect(urutkanKode(ACUAN_BAWAAN.penyakit, "pusing sakit kepala")[0].kode.kode).toBe("R51");
    expect(urutkanKode(ACUAN_BAWAAN.penyakit, "", "R69")).toHaveLength(1);
  });
  it("chip dan alergi", () => {
    expect(tambahKata("", "demam")).toBe("demam");
    expect(tambahKata("batuk ", "pilek")).toBe("batuk, pilek");
    expect(alergiKena(["Amoksisilin"], "Amoksisilin 500 mg")).toBe("Amoksisilin");
    expect(alergiKena([], "Parasetamol")).toBeNull();
  });
});

import { bolehDiwakilkan, cariPengganti, saranPaket, type ObatKatalog } from "./pemeriksaan";
const ob = (nama: string, isi: string, stok: number, golongan: ObatKatalog["golongan"] = "bebas"): ObatKatalog => ({ id: nama, nama, isi, satuan: "tablet", golongan, stok });
const KATALOG = [ob("Parasetamol 500 mg", "para", 900), ob("Ambroksol 30 mg", "ambro", 300), ob("Setirizin 10 mg", "setirizin", 3), ob("Ozen 10 mg", "setirizin", 50),
  ob("Klorfeniramin (CTM) 4 mg", "ctm", 900), ob("Omeprazol 20 mg", "omep", 90, "keras"), ob("Mikonazol krim 2%", "miko", 12)];

describe("saran paket", () => {
  it("gabung per kode, lewati yang sudah di kartu", () => {
    const { saran } = saranPaket(ACUAN_BAWAAN.paket, ["J06.9"], KATALOG, [], []);
    expect(saran.map((s) => [s.obat.nama, s.jumlah])).toEqual([["Parasetamol 500 mg", 10], ["Ambroksol 30 mg", 10]]);
    expect(saranPaket(ACUAN_BAWAAN.paket, ["J06.9"], KATALOG, [], [KATALOG[0]]).saran).toHaveLength(1);
  });
  it("stok kurang: isi sama dipakai, tanpa itu stok disebut", () => {
    const s = saranPaket(ACUAN_BAWAAN.paket, ["T78.4"], KATALOG, [], []).saran[0];
    expect([s.obat.nama, s.catatan]).toEqual(["Ozen 10 mg", "isi sama, stok Setirizin kurang"]);
    const tanpa = saranPaket(ACUAN_BAWAAN.paket, ["T78.4"], KATALOG.filter((o) => o.nama !== "Ozen 10 mg"), [], []).saran[0];
    expect([tanpa.obat.nama, tanpa.catatan]).toEqual(["Setirizin 10 mg", "stok 3"]);
  });
  it("alergi: tidak disarankan, pengganti fungsi ditawarkan", () => {
    const { saran, kenaAlergi } = saranPaket(ACUAN_BAWAAN.paket, ["J06.9"], KATALOG, ["Parasetamol"], []);
    expect(saran.map((s) => s.obat.nama)).toEqual(["Ambroksol 30 mg"]);
    expect(kenaAlergi[0]).toMatchObject({ nama: "Parasetamol 500 mg", alergi: "Parasetamol", pengganti: [] });
  });
  it("diwakilkan: daftar perawat menentukan, obat keras tidak pernah", () => {
    const [para, ambro, , , , keras] = KATALOG;
    const terbatas = ob("Dekstrometorfan 15 mg", "dxm", 90, "bebas_terbatas");
    expect([para, terbatas, keras].map((o) => bolehDiwakilkan(o, null))).toEqual([true, false, false]);
    expect([para, terbatas, keras].map((o) => bolehDiwakilkan(o, [terbatas.id, keras.id]))).toEqual([false, true, false]);
    const saran = saranPaket(ACUAN_BAWAAN.paket, ["J06.9"], KATALOG, [], [], { diwakilkan: true, obatWakil: [ambro.id] }).saran;
    expect(saran.map((s) => s.obat.nama)).toEqual(["Ambroksol 30 mg"]);
  });
  it("pengganti: isi sama dulu lalu fungsi, hanya yang ada stok", () => {
    const p = cariPengganti(KATALOG[2], KATALOG, [], new Set());
    expect(p.map((x) => [x.obat.nama, x.isiSama])).toEqual([["Ozen 10 mg", true], ["Klorfeniramin (CTM) 4 mg", false]]);
  });
});

import { formatNomorSurat, namaSamar, ringkasVital } from "./pemeriksaan";
describe("surat", () => {
  it("nomor, nama samar, ringkas vital", () => {
    expect(formatNomorSurat("SK", "2026-11", 43)).toBe("SK-UKK/2026/11/0043");
    expect(formatNomorSurat("RJ", "2026-01", 1)).toBe("RJ-UKK/2026/01/0001");
    expect(namaSamar("Khadijah Fadilah")).toBe("Kha***");
    expect(ringkasVital({ suhu: "38", tensi: "120/80" })).toBe("Suhu 38 · Tensi 120/80");
    expect(ringkasVital({})).toBe("");
  });
});
