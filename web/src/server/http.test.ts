import { describe, expect, it } from "vitest";
import { bacaJson } from "./http";

const post = (body: string, headers: Record<string, string> = {}) => new Request("http://x/", { method: "POST", body, headers });

describe("bacaJson", () => {
  it("membaca_json_sah", async () => expect(await bacaJson(post('{"a":1}'), 100)).toEqual({ a: 1 }));
  it("content_length_terlalu_besar_ditolak", async () =>
    expect(bacaJson(post("{}", { "content-length": "999" }), 100)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH", status: 400 }));
  it("isi_melebihi_batas_saat_dibaca_ditolak", async () =>
    expect(bacaJson(post(JSON.stringify({ a: "x".repeat(200) })), 100)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" }));
  it("bukan_json_dan_tubuh_kosong_ditolak", async () => {
    await expect(bacaJson(post("{bukan"), 100)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    await expect(bacaJson(new Request("http://x/", { method: "POST" }), 100)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
  });
});
