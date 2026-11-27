import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { MODEL_TEKS } from "../layananLuar/modelTeks";
import { petakanTanya } from "./tanya";

const jawab = (v: unknown) => async () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(v), citations: null }] }) as unknown as Anthropic.Message;

describe("Tanya laporan AI-7", () => {
  it("model memilih templat meski kata kuncinya tak dikenal", async () => {
    expect(await petakanTanya("penyakit apa yg sering muncul?? uji-1", jawab({ kunci: "penyakit" }))).toEqual({ kunci: "penyakit" });
    expect(await petakanTanya("berapa pasien tiap bulan dibanding thn kmrn uji-2", jawab({ kunci: "tren" }))).toEqual({ kunci: "tren" });
  });
  it("model menjawab tidak_ada: ditolak sopan", async () => {
    expect(await petakanTanya("cuaca besok uji-3", jawab({ kunci: "tidak_ada" }))).toEqual({ tolak: "tak_dikenal" });
  });
  it("pertanyaan menyebut kamar atau nama tidak pernah dikirim ke model", async () => {
    let dipanggil = false;
    const hasil = await petakanTanya("obat kamar B-12", async () => { dipanggil = true; throw new Error("tak boleh"); });
    expect(hasil).toEqual({ tolak: "orang" });
    expect(dipanggil).toBe(false);
  });
  it("model gagal atau menjawab kunci palsu: jatuh ke kata kunci", async () => {
    expect(await petakanTanya("obat paling banyak keluar uji-4", async () => { throw new Error("jaringan putus"); })).toEqual({ kunci: "obat" });
    expect(await petakanTanya("surat istirahat uji-5", jawab({ kunci: "gaji" }))).toEqual({ kunci: "surat" });
  });
  it("hanya pertanyaan dan katalog templat yang dikirim", async () => {
    let dikirim: Anthropic.MessageCreateParamsNonStreaming | undefined;
    await petakanTanya("obat terlaris uji-6", async (p) => { dikirim = p; return jawab({ kunci: "obat" })(); });
    expect(dikirim?.model).toBe(MODEL_TEKS);
    expect(dikirim?.messages).toEqual([{ role: "user", content: "obat terlaris uji-6" }]);
  });
});
