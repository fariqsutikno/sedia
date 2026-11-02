import { describe, expect, it } from "vitest";
import { izinEfektif } from "../auth/izin";
import type { SesiAktif } from "../auth/sesi";
import { wajibIzin } from "../http";

const sesi = (izin: Parameters<typeof izinEfektif>[1]) => ({ izin: izinEfektif([], izin) }) as SesiAktif;

describe("wajibIzin stok:lihat (dipakai kedua route stok)", () => {
  it("tanpa_izin_stok_403", () => {
    expect(() => wajibIzin(sesi({ pasien: "kerjakan" }), "stok", "lihat")).toThrowError(expect.objectContaining({ kode: "TIDAK_ADA_IZIN", status: 403 }));
    expect(() => wajibIzin(null, "stok", "lihat")).toThrow();
  });
  it("lihat_cukup", () => expect(() => wajibIzin(sesi({ stok: "lihat" }), "stok", "lihat")).not.toThrow());
});
