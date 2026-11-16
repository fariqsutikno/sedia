import { describe, expect, it } from "vitest";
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
    expect(urutkanKode("").map((x) => x.kode.kode).slice(0, 2)).toEqual(["J06.9", "K30"]);
    expect(urutkanKode("pusing sakit kepala")[0].kode.kode).toBe("R51");
    expect(urutkanKode("", "R69")).toHaveLength(1);
  });
  it("chip dan alergi", () => {
    expect(tambahKata("", "demam")).toBe("demam");
    expect(tambahKata("batuk ", "pilek")).toBe("batuk, pilek");
    expect(alergiKena(["Amoksisilin"], "Amoksisilin 500 mg")).toBe("Amoksisilin");
    expect(alergiKena([], "Parasetamol")).toBeNull();
  });
});
