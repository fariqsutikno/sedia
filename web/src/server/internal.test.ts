import { afterEach, expect, it, vi } from "vitest";

vi.mock("./stok/sapu", () => ({ sapuSemuaKlinik: vi.fn(async () => {}) }));
import { sapuSemuaKlinik } from "./stok/sapu";
import { POST } from "../app/api/internal/sapu-batch/route";

const panggil = (token?: string) => POST(new Request("http://localhost:3000/api/internal/sapu-batch", { method: "POST", headers: token ? { "x-sedia-token": token } : {} }));
afterEach(() => { vi.unstubAllEnvs(); vi.mocked(sapuSemuaKlinik).mockClear(); });

it("tanpa token: 401", async () => {
  vi.stubEnv("SEDIA_WORKER_TOKEN", "rahasia");
  expect((await panggil()).status).toBe(401);
  expect(sapuSemuaKlinik).not.toHaveBeenCalled();
});
it("token salah: 401", async () => {
  vi.stubEnv("SEDIA_WORKER_TOKEN", "rahasia");
  expect((await panggil("rahasiA")).status).toBe(401);
  expect((await panggil("pendek")).status).toBe(401);
});
it("env tak diatur: 401 walau header kosong atau sama", async () => {
  vi.stubEnv("SEDIA_WORKER_TOKEN", "");
  expect((await panggil("")).status).toBe(401);
  expect((await panggil("x")).status).toBe(401);
});
it("token benar: menyapu", async () => {
  vi.stubEnv("SEDIA_WORKER_TOKEN", "rahasia");
  const r = await panggil("rahasia");
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual({ ok: true });
  expect(sapuSemuaKlinik).toHaveBeenCalledTimes(1);
});
