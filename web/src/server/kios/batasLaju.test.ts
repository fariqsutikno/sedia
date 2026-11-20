import { describe, expect, it } from "vitest";
import { batasiCariKios, BATAS_CARI_KIOS, JENDELA_CARI_KIOS_MS, jumlahKunciBatasLaju } from "./batasLaju";

const AWAL = new Date("2026-11-09T02:00:00Z");
const setelah = (ms: number) => new Date(AWAL.getTime() + ms);

describe("batas laju cari kios", () => {
  it("percobaan_ke_21_dalam_jendela_ditolak_lalu_pulih_setelah_jendela", () => {
    for (let i = 0; i < BATAS_CARI_KIOS; i++) batasiCariKios("u1|ip", setelah(i));
    expect(() => batasiCariKios("u1|ip", setelah(BATAS_CARI_KIOS))).toThrowError(expect.objectContaining({ kode: "TERLALU_SERING" }));
    expect(() => batasiCariKios("u1|ip", setelah(JENDELA_CARI_KIOS_MS + BATAS_CARI_KIOS))).not.toThrow();
  });

  it("kunci_berbeda_dihitung_sendiri", () => {
    for (let i = 0; i < BATAS_CARI_KIOS; i++) batasiCariKios("u2|ip", AWAL);
    expect(() => batasiCariKios("u3|ip", AWAL)).not.toThrow();
  });

  it("entri_kedaluwarsa_dibersihkan", () => {
    const dasar = setelah(JENDELA_CARI_KIOS_MS * 10);
    for (let i = 0; i < 5; i++) batasiCariKios(`sapu${i}|ip`, dasar);
    const sebelum = jumlahKunciBatasLaju();
    batasiCariKios("pemicu|ip", new Date(dasar.getTime() + JENDELA_CARI_KIOS_MS * 2));
    expect(jumlahKunciBatasLaju()).toBe(1);
    expect(sebelum).toBeGreaterThanOrEqual(5);
  });
});
