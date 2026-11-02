import { describe, expect, it } from "vitest";
import { redaksiRupiah } from "./redaksi";

const sesi = (modelLayanan: "umum" | "lembaga" | null, lihatRupiah: boolean) => ({ modelLayanan, flags: { dokter: false, apotekerPj: false, lihatRupiah } });
const baris = { nama: "Paracetamol", nilai_berisiko: 0 };

describe("redaksiRupiah", () => {
  it("lembaga_tanpa_lihat_rupiah_menghapus_kunci_bukan_mengosongkan", () => {
    const hasil = redaksiRupiah(sesi("lembaga", false), baris, ["nilai_berisiko"]);
    expect("nilai_berisiko" in hasil).toBe(false);
    expect(JSON.stringify(hasil)).toBe('{"nama":"Paracetamol"}');
    expect(baris.nilai_berisiko).toBe(0); // input untouched
  });
  it("lembaga_dengan_lihat_rupiah_tetap_ada", () => expect(redaksiRupiah(sesi("lembaga", true), baris, ["nilai_berisiko"])).toHaveProperty("nilai_berisiko", 0));
  it.each(["umum", null] as const)("bukan_lembaga_(%s)_tetap_ada", (m) => expect(redaksiRupiah(sesi(m, false), baris, ["nilai_berisiko"])).toHaveProperty("nilai_berisiko", 0));
});
