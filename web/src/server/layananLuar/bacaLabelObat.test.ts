import { afterEach, describe, expect, it, vi } from "vitest";
import { bacaLabelObat, bacaLabelTersedia } from "./bacaLabelObat";
import type { PermintaanModel } from "./modelTeks";

afterEach(() => vi.unstubAllEnvs());

const FOTO = { isi: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]), jenis: "image/jpeg" as const };
const GTIN_SAH = "8991234567891"; // digit cek benar
const dasar = { nama: " Amoxicillin 500 mg ", no_batch: " B123 ", ed: "DEC 27", barcode: GTIN_SAH };
const ocr = async () => ["AMOXICILLIN 500 MG", "Batch B123 | Exp DEC 27"];
const model = (v: unknown) => async () => (typeof v === "string" ? v : JSON.stringify(v));

describe("batas layanan luar bacaLabelObat", () => {
  it("jawaban sah: ED jadi ISO, barcode dinormalkan, teks dirapikan", async () => {
    expect(await bacaLabelObat(FOTO, { ocr, model: model(dasar) })).toEqual({ nama: "Amoxicillin 500 mg", noBatch: "B123", ed: "2027-12-31", barcode: "08991234567891" });
  });
  it("ED aneh jadi null dan barcode tak sah dibuang", async () => {
    expect(await bacaLabelObat(FOTO, { ocr, model: model({ ...dasar, ed: "segera", barcode: "ab" }) })).toMatchObject({ ed: null, barcode: "" });
  });
  it("hanya teks OCR dan petunjuk baku dikirim ke model, tanpa id klinik atau pengguna", async () => {
    let dikirim: PermintaanModel | undefined;
    await bacaLabelObat(FOTO, { ocr, model: async (p) => { dikirim = p; return JSON.stringify(dasar); } });
    expect(dikirim?.user).toBe("Teks OCR label:\nAMOXICILLIN 500 MG\nBatch B123 | Exp DEC 27");
    expect(dikirim?.system).toMatch(/nama pasien/);
    expect(JSON.stringify(dikirim)).not.toMatch(/klinik|penggunaId|pengguna_id|laila|wisnu/i);
  });
  it("OCR kosong, JSON rusak, bukan objek, dan layanan putus jadi BACA_FOTO_GAGAL berakhiran Isi manual.", async () => {
    for (const dep of [
      { ocr: async () => [], model: model(dasar) },
      { ocr, model: model("bukan json") },
      { ocr, model: model("[]") },
      { ocr, model: async () => { throw new Error("jaringan putus"); } },
      { ocr: async () => { throw new Error("worker mati"); }, model: model(dasar) },
    ]) {
      const e = await bacaLabelObat(FOTO, dep).catch((x: unknown) => x);
      expect(e).toMatchObject({ kode: "BACA_FOTO_GAGAL" });
      expect((e as Error).message).toMatch(/Isi manual\.$/);
    }
  });
  it("tanpa OCR dan model teks: nonaktif dengan alasan terbaca", async () => {
    vi.stubEnv("SEDIA_WORKER_URL", ""); vi.stubEnv("SEDIA_LLM_URL", ""); vi.stubEnv("SEDIA_LLM_MODEL", "");
    expect(bacaLabelTersedia()).toMatchObject({ siap: false, alasan: expect.stringContaining("worker OCR") });
    await expect(bacaLabelObat(FOTO)).rejects.toThrow(/worker OCR/);
  });
});
