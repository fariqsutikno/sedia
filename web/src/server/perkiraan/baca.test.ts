import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { aggKunjunganMingguan, backtest, faktorKelompok, modelRegistry, perkiraan } from "../../db/schema/ai";
import { klinik } from "../../db/schema/klinik";
import { kelompokPenyakit } from "../../db/schema/obat";
import { seed } from "../../db/seed";
import { izinEfektif } from "../auth/izin";
import type { SesiAktif } from "../auth/sesi";
import { wajibIzin } from "../http";
import { bacaPerkiraan } from "./baca";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-02T03:00:00Z");
class Rollback extends Error {}
async function dalamSeed(fn: (tx: Tx, k: string) => Promise<void>) {
  await tdb.transaction(async (tx) => {
    const { klinikId } = await seed(tx as unknown as Tx, SEKARANG);
    await fn(tx as unknown as Tx, klinikId);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

/** 20 weeks of history (Mon 2026-06-15 .. 2026-10-26) plus 4 forecast weeks. */
async function isiKelompok(tx: Tx, k: string, kid: string, adaSnaive: boolean) {
  const senin = (i: number) => new Date(Date.UTC(2026, 5, 15 + 7 * i)).toISOString().slice(0, 10);
  await tx.insert(aggKunjunganMingguan).values(Array.from({ length: 20 }, (_, i) =>
    ({ klinikId: k, kelompokId: kid, minggu: senin(i), jumlah: i === 19 ? null : 30 + i, hariBuka: 6, outlier: false })));
  await tx.insert(perkiraan).values([1, 2, 3, 4].map((h) =>
    ({ klinikId: k, kelompokId: kid, minggu: senin(19 + h), h, angka: "40", batasBawah: "34.4", batasAtas: "46.6", model: "glm", modelVersi: 1, kasar: false })));
  const dasar = { klinikId: k, kelompokId: kid, pinball10: "1", pinball90: "1", nOrigin: 12, periode: "x", runDate: "2026-11-01" };
  await tx.insert(backtest).values([
    { ...dasar, model: "glm", wape: "0.2", cakupanRentang: "0.8", wapeH112: "0.11", cakupanH112: 10, dipilih: true },
    ...(adaSnaive ? [{ ...dasar, model: "snaive", wape: "0.3", cakupanRentang: "0.8", wapeH112: "0.23", cakupanH112: 8, dipilih: false }] : []),
  ]);
  await tx.insert(faktorKelompok).values({ klinikId: k, kelompokId: kid, faktor: "1.2", alasan: "Musim hujan", tahap: "Perkiraan SEDIA", dihitungPada: SEKARANG });
}

describe("bacaPerkiraan", () => {
  it("hanya_lima_kelompok_layar", () => dalamSeed(async (_tx, k) => {
    const { kelompok } = await bacaPerkiraan(k, undefined, _tx);
    expect(kelompok.map((t) => t.nama)).toEqual(["Batuk pilek (ISPA)", "Lambung", "Diare", "Kulit", "Nyeri & demam"]);
  }));
  it("perkiraan_dari_tabel", () => dalamSeed(async (tx, k) => {
    const [{ id }] = (await bacaPerkiraan(k, undefined, tx)).kelompok;
    await isiKelompok(tx, k, id, true);
    const p = await bacaPerkiraan(k, id, tx);
    expect(p.kalimatRentang).toBe("Minggu depan biasanya 34–47 pasien.");
    expect(p.akurasi).toEqual({ meleset: 11, caraLama: 23, diDalam: 10, dari: 12 });
    expect(p.tahap).toBe("Perkiraan SEDIA");
    expect(p.ramalan).toHaveLength(4);
    expect(p.nyata).toHaveLength(12);
    expect(p.nyata.at(-1)!.jumlah).toBeNull();
    expect(p.bulanData).toBe(4); // 133 days / 30.44
    expect(p.faktor).toBe(1.2);
  }));

  it("mode_dari_registry_dan_dasar_bila_tak_ada", () => dalamSeed(async (tx, k) => {
    const [{ id }] = (await bacaPerkiraan(k, undefined, tx)).kelompok;
    await isiKelompok(tx, k, id, true);
    expect((await bacaPerkiraan(k, id, tx)).mode.mode).toBe("Dasar");
    await tx.insert(modelRegistry).values({
      klinikId: k, kelompokId: id, modelKode: "glm", params: {}, trainedAt: SEKARANG, dataFrom: "2026-06-15", dataTo: "2026-10-26", dataHash: "x",
      metrics: { mode: { mode: "AI", alasan: "Terbukti lebih tepat dari cara dasar (galat 11% vs 23%)." } }, dipilih: true, versi: 1,
    });
    expect((await bacaPerkiraan(k, id, tx)).mode).toEqual({ mode: "AI", alasan: "Terbukti lebih tepat dari cara dasar (galat 11% vs 23%)." });
  }));

  it("perkiraan_klinik_baru", () => dalamSeed(async (tx, k) => {
    const p = await bacaPerkiraan(k, undefined, tx);
    expect(p.tahap).toBe("Stok minimum");
    expect(p.ramalan).toEqual([]);
    expect(p.akurasi).toBeNull();
    expect(p.faktor).toBe(1);
  }));

  it("cara_lama_belum_cukup", () => dalamSeed(async (tx, k) => {
    const [{ id }] = (await bacaPerkiraan(k, undefined, tx)).kelompok;
    await isiKelompok(tx, k, id, false);
    expect((await bacaPerkiraan(k, id, tx)).akurasi).toMatchObject({ meleset: 11, caraLama: null });
  }));

  it("kelompok_tak_dikenal_404", () => dalamSeed(async (tx, k) => {
    await expect(bacaPerkiraan(k, crypto.randomUUID(), tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN", status: 404 });
  }));

  it("kelompok_klinik_lain_404", () => dalamSeed(async (tx, k) => {
    const lain = crypto.randomUUID();
    await tx.insert(klinik).values({ id: lain, klinikId: lain, nama: "Klinik lain", profilFasilitas: "klinik_pratama" });
    const [{ id }] = await tx.insert(kelompokPenyakit).values({ klinikId: lain, nama: "Milik lain" }).returning({ id: kelompokPenyakit.id });
    await expect(bacaPerkiraan(k, id, tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN", status: 404 });
  }));

  it("tanpa_izin_403", () => {
    const yoga = { izin: izinEfektif([], { pasien: "kerjakan" }) } as SesiAktif;
    expect(() => wajibIzin(yoga, "stok", "lihat")).toThrowError(expect.objectContaining({ kode: "TIDAK_ADA_IZIN", status: 403 }));
  });
});
