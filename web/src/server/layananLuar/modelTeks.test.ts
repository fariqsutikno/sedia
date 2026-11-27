import { afterEach, describe, expect, it, vi } from "vitest";
import { ambilJson, jawabJson } from "./modelTeks";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("batas layanan luar modelTeks", () => {
  it("ambilJson menembus pagar kode dan kalimat pembuka", () => {
    expect(ambilJson('Tentu!\n```json\n{"kunci":"obat"}\n```')).toEqual({ kunci: "obat" });
    expect(() => ambilJson("tanpa json")).toThrow();
  });
  it("mengirim ke /chat/completions endpoint env dengan kunci Bearer dan hanya petunjuk + teks", async () => {
    vi.stubEnv("SEDIA_LLM_URL", "http://localhost:20128/v1/");
    vi.stubEnv("SEDIA_LLM_MODEL", "gratis");
    vi.stubEnv("SEDIA_LLM_KEY", "rahasia");
    const ambil = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"a":1}' } }] })));
    vi.stubGlobal("fetch", ambil);
    expect(await jawabJson({ petunjuk: "P", teks: "T", maksToken: 10 })).toEqual({ a: 1 });
    const [url, init] = ambil.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:20128/v1/chat/completions");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer rahasia");
    expect(JSON.parse(init.body as string)).toMatchObject({ model: "gratis", messages: [{ role: "system", content: "P" }, { role: "user", content: "T" }] });
  });
  it("tanpa env dan tanpa pemanggil, melempar; status gagal juga melempar", async () => {
    await expect(jawabJson({ petunjuk: "P", teks: "T", maksToken: 10 })).rejects.toThrow();
    vi.stubEnv("SEDIA_LLM_URL", "http://x/v1"); vi.stubEnv("SEDIA_LLM_MODEL", "m");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 429 })));
    await expect(jawabJson({ petunjuk: "P", teks: "T", maksToken: 10 })).rejects.toThrow(/429/);
  });
});
