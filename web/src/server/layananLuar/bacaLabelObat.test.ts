import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { bacaLabelObat, bacaLabelTersedia } from "./bacaLabelObat";
import { MODEL_BACA_NOTA } from "./bacaNota";

const FOTO = { isi: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]), jenis: "image/jpeg" as const };
const jawaban = (isi: Partial<Anthropic.Message>) => ({ stop_reason: "end_turn", content: [], ...isi }) as Anthropic.Message;
const teksJson = (v: unknown) => jawaban({ content: [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v), citations: null }] });
const GTIN_SAH = "8991234567891"; // digit cek benar
const dasar = { nama: " Amoxicillin 500 mg ", no_batch: " B123 ", ed: "DEC 27", barcode: GTIN_SAH };

describe("batas layanan luar bacaLabelObat", () => {
  it("jawaban sah: ED jadi ISO, barcode dinormalkan, teks dirapikan", async () => {
    const hasil = await bacaLabelObat(FOTO, async () => teksJson(dasar));
    expect(hasil).toEqual({ nama: "Amoxicillin 500 mg", noBatch: "B123", ed: "2027-12-31", barcode: "08991234567891" });
  });
  it("ED aneh jadi null dan barcode tak sah dibuang", async () => {
    const hasil = await bacaLabelObat(FOTO, async () => teksJson({ ...dasar, ed: "segera", barcode: "ab" }));
    expect(hasil).toMatchObject({ ed: null, barcode: "" });
  });
  it("hanya gambar dan petunjuk dikirim ke model, tanpa id klinik atau pengguna", async () => {
    let dikirim: Anthropic.MessageCreateParamsNonStreaming | undefined;
    await bacaLabelObat(FOTO, async (p) => { dikirim = p; return teksJson(dasar); });
    expect(dikirim?.model).toBe(MODEL_BACA_NOTA);
    const kirim = JSON.stringify(dikirim);
    expect(kirim).toContain("json_schema");
    expect(kirim).toMatch(/nama pasien/);
    expect(kirim).not.toMatch(/klinik|penggunaId|pengguna_id|laila|wisnu/i);
    expect(dikirim?.messages[0].content).toHaveLength(2);
  });
  it("penolakan, JSON rusak, dan jaringan putus jadi BACA_FOTO_GAGAL berakhiran Isi manual.", async () => {
    for (const panggil of [
      async () => jawaban({ stop_reason: "refusal" }),
      async () => teksJson("bukan json"),
      async () => teksJson("[]"),
      async () => { throw new Error("jaringan putus"); },
    ]) {
      const e = await bacaLabelObat(FOTO, panggil).catch((x: unknown) => x);
      expect(e).toMatchObject({ kode: "BACA_FOTO_GAGAL" });
      expect((e as Error).message).toMatch(/Isi manual\.$/);
    }
  });
  it("tanpa kunci: nonaktif dengan alasan terbaca", async () => {
    const awal = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    try {
      expect(bacaLabelTersedia()).toMatchObject({ siap: false, alasan: expect.stringContaining("kunci layanan") });
      await expect(bacaLabelObat(FOTO)).rejects.toThrow(/kunci layanan/);
    } finally { if (awal === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = awal; }
  });
});
