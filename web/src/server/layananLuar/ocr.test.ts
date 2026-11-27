import { afterEach, describe, expect, it, vi } from "vitest";
import { bacaTeksFoto } from "./ocr";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const FOTO = { isi: new Uint8Array([1, 2, 3]), jenis: "image/png" as const };

describe("batas layanan luar ocr", () => {
  it("mengirim byte foto ke /ocr worker dengan token dan mengembalikan baris", async () => {
    vi.stubEnv("SEDIA_WORKER_URL", "http://127.0.0.1:8001/"); vi.stubEnv("SEDIA_WORKER_TOKEN", "rahasia");
    const ambil = vi.fn(async () => new Response(JSON.stringify({ baris: ["APOTEK", "CTM | 50"] })));
    vi.stubGlobal("fetch", ambil);
    expect(await bacaTeksFoto(FOTO)).toEqual(["APOTEK", "CTM | 50"]);
    const [url, init] = ambil.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:8001/ocr");
    expect(init.headers).toMatchObject({ "x-sedia-token": "rahasia", "content-type": "image/png" });
  });
  it("tanpa env, status gagal, dan bentuk jawaban salah semuanya melempar", async () => {
    vi.stubEnv("SEDIA_WORKER_URL", ""); vi.stubEnv("SEDIA_WORKER_TOKEN", "");
    await expect(bacaTeksFoto(FOTO)).rejects.toThrow();
    vi.stubEnv("SEDIA_WORKER_URL", "http://x"); vi.stubEnv("SEDIA_WORKER_TOKEN", "t");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 401 })));
    await expect(bacaTeksFoto(FOTO)).rejects.toThrow(/401/);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ baris: [1] }))));
    await expect(bacaTeksFoto(FOTO)).rejects.toThrow();
  });
});
