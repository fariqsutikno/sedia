import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { aggKunjunganMingguan, backtest, faktorKelompok, jobRun, kalenderKejadian, modelRegistry, perkiraan } from "../../db/schema/ai";
import { klinik } from "../../db/schema/klinik";
import { kelompokPenyakit, obat } from "../../db/schema/obat";
import { kunjungan, pasien } from "../../db/schema/pasien";
import { seed } from "../../db/seed";
import { bacaPerkiraan } from "./baca";
import { bacaKebutuhan } from "./kebutuhan";
import { bacaRingkasan } from "./ringkasan";
import { bacaSebaran } from "./sebaran";
import { bacaSumber } from "./sumber";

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
const senin = (i: number) => new Date(Date.UTC(2026, 5, 15 + 7 * i)).toISOString().slice(0, 10);

async function isiKelompok(tx: Tx, k: string, kid: string, wape: Record<string, number>, residu?: number[]) {
  await tx.insert(aggKunjunganMingguan).values(Array.from({ length: 20 }, (_, i) =>
    ({ klinikId: k, kelompokId: kid, minggu: senin(i), jumlah: 30 + i, hariBuka: 6, outlier: false })));
  await tx.insert(perkiraan).values([1, 2, 3, 4].map((h) =>
    ({ klinikId: k, kelompokId: kid, minggu: senin(19 + h), h, angka: "50", batasBawah: "40", batasAtas: "60", model: "glm", modelVersi: 1, kasar: false })));
  const dasar = { klinikId: k, kelompokId: kid, pinball10: "1", pinball90: "1", nOrigin: 12, periode: "x", runDate: "2026-11-01", cakupanRentang: "0.8", cakupanH112: 10 };
  await tx.insert(backtest).values(Object.entries(wape).map(([model, w]) => ({ ...dasar, model, wape: String(w), wapeH112: String(w), dipilih: model === "glm" })));
  await tx.insert(modelRegistry).values({
    klinikId: k, kelompokId: kid, modelKode: "glm", params: {}, trainedAt: SEKARANG, dataFrom: senin(0), dataTo: senin(19), dataHash: "x", dipilih: true, versi: 1,
    metrics: { mode: { mode: "AI", cara: "Ikut kalender", alasan: "Terbukti." }, ...(residu ? { residu: { "1": residu } } : {}) },
  });
  await tx.insert(faktorKelompok).values({ klinikId: k, kelompokId: kid, faktor: "1.25", alasan: "Kasus naik 25% (musim hujan)", tahap: "Perkiraan SEDIA", dihitungPada: SEKARANG });
}

describe("bacaRingkasan", () => {
  it("kelompok_dengan_cara_ketepatan_dan_tebakan_lampau", () => dalamSeed(async (tx, k) => {
    const [{ id }] = (await bacaPerkiraan(k, undefined, tx)).kelompok;
    const residu = Array.from({ length: 20 }, () => 0.25); // ŷ = y / 1,25
    await isiKelompok(tx, k, id, { glm: 0.11, snaive: 0.23, ma: 0.2 }, residu);
    const r = await bacaRingkasan(k, tx);
    expect(r.kelompok).toHaveLength(5);
    const a = r.kelompok.find((x) => x.id === id)!;
    expect(a.cara).toBe("Ikut kalender");
    expect(a.wape).toEqual({ glm: 11, snaive: 23, ma: 20 });
    expect(a.kodeTerpilih).toBe("glm");
    expect(a.hitung!.depan).toEqual([50, 50, 50, 50]);
    expect(a.hitung!.nyata).toHaveLength(12);
    expect(a.hitung!.tebak.at(-1)).toBe(Math.round(((30 + 19) / 1.25) * 10) / 10);
    expect(a.hitung!.meleset).toBe(11);
    expect(a.hitung!.lama).toBe(23);
    expect(r.kunjunganNyata).toBe(Array.from({ length: 20 }, (_, i) => 30 + i).reduce((s, v) => s + v, 0));
    expect(r.awalData).toBe(senin(0));
    expect(r.akhirData).toBe(senin(19));
    const lain = r.kelompok.find((x) => x.id !== id)!;
    expect(lain.hitung).toBeNull(); // tanpa perkiraan: tahap Stok minimum
    expect(lain.tahap).toBe("Stok minimum");
  }));

  it("tanpa_residu_tidak_ada_tebakan_lampau", () => dalamSeed(async (tx, k) => {
    const [{ id }] = (await bacaPerkiraan(k, undefined, tx)).kelompok;
    await isiKelompok(tx, k, id, { glm: 0.11 });
    const a = (await bacaRingkasan(k, tx)).kelompok.find((x) => x.id === id)!;
    expect(a.hitung!.tebak.every((v) => v === null)).toBe(true);
  }));

  it("klinik_lain_tidak_terlihat", () => dalamSeed(async (tx, k) => {
    const lain = crypto.randomUUID();
    await tx.insert(klinik).values({ id: lain, klinikId: lain, nama: "Klinik lain", profilFasilitas: "klinik_pratama" });
    const [{ id }] = await tx.insert(kelompokPenyakit).values({ klinikId: lain, nama: "Batuk pilek (ISPA)" }).returning({ id: kelompokPenyakit.id });
    await isiKelompok(tx, lain, id, { glm: 0.5 });
    const r = await bacaRingkasan(k, tx);
    expect(r.kelompok.map((x) => x.id)).not.toContain(id);
    expect(r.kunjunganNyata).toBe(0);
    expect(r.awalData).toBeNull();
  }));
});

describe("bacaSumber", () => {
  it("job_kejadian_dan_riwayat_dari_tabel", () => dalamSeed(async (tx, k) => {
    const kosong = await bacaSumber(k, SEKARANG, tx);
    expect(kosong.dihitungPada).toBeNull();
    expect(kosong.pemakaian).toBeNull();
    await tx.insert(jobRun).values({ klinikId: k, job: "perkiraan", runDate: "2026-11-01", status: "berhasil", mulai: SEKARANG, selesai: SEKARANG, baris: 4 });
    await tx.insert(jobRun).values({ klinikId: k, job: "perkiraan", runDate: "2026-11-02", status: "gagal", mulai: new Date(SEKARANG.getTime() + 1000), selesai: new Date(SEKARANG.getTime() + 2000) });
    await tx.insert(kalenderKejadian).values([
      { klinikId: k, nama: "UAS lama", kodeJenis: "ujian", mulai: "2026-01-01", selesai: "2026-01-10", berulang: false },
      { klinikId: k, nama: "UAS ganjil", kodeJenis: "ujian", mulai: "2026-11-21", selesai: "2026-12-04", berulang: false },
    ]);
    const s = await bacaSumber(k, SEKARANG, tx);
    expect(s.dihitungPada).toEqual(SEKARANG); // hanya yang berhasil
    expect(s.kejadian.map((e) => e.nama)).toEqual(["UAS ganjil"]); // yang sudah lewat tidak ikut
    expect(s.jumlahKejadian).toBe(1);
  }));
});

describe("bacaSebaran", () => {
  async function pasienBaru(tx: Tx, k: string, n: number, angkatan: number) {
    return (await tx.insert(pasien).values(Array.from({ length: n }, (_, i) =>
      ({ klinikId: k, jenis: "mahasiswi" as const, nomorIdentitas: `${k.slice(0, 4)}-${angkatan}-${i}`, nama: `Nama ${i}`, unit: "Prodi", angkatan, sumber: "manual" as const })))
      .returning({ id: pasien.id })).map((p) => p.id);
  }
  const jenis = (pasienId: string, k: string, mulai: string, kode: string, status: "selesai" | "batal" = "selesai") =>
    ({ klinikId: k, pasienId, mulai: new Date(mulai), kodePenyakit: [kode], status });

  it("agregat_anonim_per_kelompok_dan_klinik_lain_tak_terlihat", () => dalamSeed(async (tx, k) => {
    const tabs = (await bacaPerkiraan(k, undefined, tx)).kelompok;
    const ispa = tabs.find((t) => t.nama === "Batuk pilek (ISPA)")!.id;
    const ids = await pasienBaru(tx, k, 40, 2025);
    // 2026-10-26 = Senin (WIB). Semua kunjungan ISPA; dua orang pertama datang dua kali dalam 30 hari.
    await tx.insert(kunjungan).values([
      ...ids.map((p) => jenis(p, k, "2026-10-26T02:00:00Z", "J06.9")),
      ...ids.slice(0, 5).map((p) => jenis(p, k, "2026-10-28T02:00:00Z", "J06.9")),
      jenis(ids[39], k, "2026-10-27T02:00:00Z", "K30"), // kelompok lain
      jenis(ids[38], k, "2026-10-27T02:00:00Z", "J06.9", "batal"), // batal tidak dihitung
    ]);
    const lain = crypto.randomUUID();
    await tx.insert(klinik).values({ id: lain, klinikId: lain, nama: "Klinik lain", profilFasilitas: "klinik_pratama" });
    const [pLain] = await pasienBaru(tx, lain, 1, 2020);
    await tx.insert(kunjungan).values(Array.from({ length: 50 }, () => jenis(pLain, lain, "2026-10-26T02:00:00Z", "J06.9")));

    const s = (await bacaSebaran(k, [ispa], SEKARANG, tx))!;
    // Seed sudah punya beberapa kunjungan ISPA: total ≥ 45 milik kita, dan jauh di bawah 50 kunjungan klinik lain.
    expect(s.total).toBeGreaterThanOrEqual(45);
    expect(s.total).toBeLessThan(50);
    expect(s.hari[0]).toBeGreaterThanOrEqual(80);
    expect(s.angkatan[0]).toEqual({ label: "2025", persen: expect.any(Number) });
    expect(s.berulang).toBeGreaterThanOrEqual(5);
    expect(JSON.stringify(s)).not.toMatch(/Nama|nomor/);
    expect(await bacaSebaran(k, [tabs.find((t) => t.nama === "Diare")!.id], SEKARANG, tx)).toBeNull(); // terlalu sedikit
    expect((await bacaSebaran(lain, [ispa], SEKARANG, tx))).toBeNull(); // kelompok milik klinik lain tidak cocok
  }));
});

describe("bacaKebutuhan", () => {
  it("kurang_cukup_dan_keras_dengan_faktor", () => dalamSeed(async (tx, k) => {
    const tabs = (await bacaPerkiraan(k, undefined, tx)).kelompok;
    const semua = new Map(tabs.map((t) => [t.id, 1]));
    const biasa = await bacaKebutuhan(k, semua, SEKARANG, tx);
    const naik = await bacaKebutuhan(k, new Map(tabs.map((t) => [t.id, 3])), SEKARANG, tx);
    expect(biasa.kurang.length + biasa.cukup.length + biasa.tanpaPemakaian + biasa.keras.length).toBeGreaterThan(0);
    expect(biasa.keras).toContain("Amoksisilin 500 mg");
    expect([...biasa.kurang, ...biasa.cukup].map((b) => b.nama)).not.toContain("Amoksisilin 500 mg");
    expect(naik.kurang.length).toBeGreaterThanOrEqual(biasa.kurang.length);
    const hari = biasa.kurang.map((b) => b.kebutuhan.cukupHari);
    expect(hari).toEqual([...hari].sort((a, b) => a - b));
    expect(biasa.nilaiBelanja).toBe(biasa.kurang.reduce((n, b) => n + b.kebutuhan.kurang * b.harga, 0));
    expect(biasa.kurang.every((b) => b.kebutuhan.kurang > 0)).toBe(true);
    expect(biasa.cukup.every((b) => b.kebutuhan.kurang === 0)).toBe(true);
  }));

  it("tanpa_kelompok_kosong_dan_klinik_lain_tak_terlihat", () => dalamSeed(async (tx, k) => {
    expect(await bacaKebutuhan(k, new Map(), SEKARANG, tx)).toMatchObject({ kurang: [], cukup: [], keras: [], nilaiBelanja: 0 });
    const lain = crypto.randomUUID();
    await tx.insert(klinik).values({ id: lain, klinikId: lain, nama: "Klinik lain", profilFasilitas: "klinik_pratama" });
    const [{ id }] = await tx.insert(kelompokPenyakit).values({ klinikId: lain, nama: "Milik lain" }).returning({ id: kelompokPenyakit.id });
    await tx.update(obat).set({ kelompokPenyakitId: id }).where(eq(obat.klinikId, lain));
    const r = await bacaKebutuhan(k, new Map([[id, 1]]), SEKARANG, tx);
    expect([...r.kurang, ...r.cukup, ...r.keras]).toHaveLength(0);
  }));
});
