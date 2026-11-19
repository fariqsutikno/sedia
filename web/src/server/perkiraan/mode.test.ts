import { describe, expect, it } from "vitest";
import { bacaCara, bacaMode, bacaResidu } from "./mode";

const ALASAN_AI = "Terbukti lebih tepat dari cara dasar (galat 11% vs 23%).";

describe("bacaMode", () => {
  it("ai_memakai_alasan_worker", () => {
    expect(bacaMode({ mode: { mode: "AI", alasan: ALASAN_AI } }, 20)).toEqual({ mode: "AI", alasan: ALASAN_AI });
  });
  it("dasar_memakai_alasan_worker", () => {
    expect(bacaMode({ mode: { mode: "Dasar", alasan: "Data baru 9 minggu. X" } }, 20)).toEqual({ mode: "Dasar", alasan: "Data baru 9 minggu. X" });
  });
  it("mode_hilang_jadi_dasar_dengan_teks_prd", () => {
    for (const metrics of [{}, null, undefined, { mode: null }]) {
      const m = bacaMode(metrics, 20);
      expect(m.mode).toBe("Dasar");
      expect(m.alasan).toMatch(/^Data baru 20 minggu\. Untuk kelompok ini, perkiraan AI belum terbukti/);
    }
  });
  it("mode_tak_dikenal_jadi_dasar", () => {
    expect(bacaMode({ mode: { mode: "GPT", alasan: "x" } }, 5).mode).toBe("Dasar");
    expect(bacaMode({ mode: "AI" }, 5).mode).toBe("Dasar");
  });
  it("ai_tanpa_alasan_tetap_ai", () => {
    expect(bacaMode({ mode: { mode: "AI" } }, 5)).toEqual({ mode: "AI", alasan: "Terbukti lebih tepat dari cara dasar." });
  });
});

describe("bacaCara dan bacaResidu", () => {
  it("membaca_bila_ada_dan_aman_bila_tidak", () => {
    expect(bacaCara({ mode: { cara: "Ikut kalender" } })).toBe("Ikut kalender");
    for (const m of [{}, null, { mode: { cara: 3 } }]) expect(bacaCara(m)).toBeNull();
    expect(bacaResidu({ residu: { "1": [0.1, "x", -0.2] } })).toEqual([0.1, -0.2]);
    for (const m of [{}, null, { residu: { "1": "x" } }]) expect(bacaResidu(m)).toEqual([]);
  });
});
