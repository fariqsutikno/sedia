import { describe, expect, it } from "vitest";
import type { PermintaanModel } from "../layananLuar/modelTeks";
import type { AlasanUtama } from "../../lib/rumus/narasiUsulan";
import { tulisNarasi } from "./narasi";

const jawab = (v: unknown) => async () => JSON.stringify(v);
const alasan = (persen: number): AlasanUtama[] => [{ jenis: "kelompok_naik", kelompok: "Batuk pilek", persen, penyebab: null }];

describe("tulisNarasi", () => {
  it("tanpa alasan tidak ada kotak", async () => {
    expect(await tulisNarasi([], jawab({ paragraf: "x" }))).toBeNull();
  });
  it("memakai paragraf model bila lolos cek", async () => {
    expect(await tulisNarasi(alasan(21), jawab({ paragraf: "Kasus batuk pilek naik 21%, jadi obatnya perlu lebih banyak." }))).toMatch(/naik 21%, jadi/);
  });
  it("angka karangan, JSON salah bentuk, atau model gagal: pakai templat", async () => {
    const templat = "Kasus Batuk pilek diperkirakan naik 22%.";
    expect(await tulisNarasi(alasan(22), jawab({ paragraf: "Kasus naik 99%." }))).toBe(templat);
    expect(await tulisNarasi(alasan(22), jawab({ lain: 1 }))).toBe(templat);
    expect(await tulisNarasi(alasan(22), async () => { throw new Error("waktu habis"); })).toBe(templat);
  });
  it("model hanya menerima fakta, tanpa data pasien", async () => {
    let dikirim: PermintaanModel | undefined;
    await tulisNarasi(alasan(23), async (p) => { dikirim = p; return jawab({ paragraf: "ok 23%" })(); });
    expect(dikirim?.user).toBe(JSON.stringify(alasan(23)));
  });
});
