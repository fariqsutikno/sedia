import { and, eq } from "drizzle-orm";
import { db } from "../src/db";
import { aggKunjunganMingguan, backtest, faktorKelompok, perkiraan } from "../src/db/schema/ai";
import { kelompokPenyakit } from "../src/db/schema/obat";
import { pengguna } from "../src/db/schema/orang";

/** Expected accuracy numbers every filled group carries (WAPE 0.11 / 0.23, 10 of 12 inside). */
export const AKURASI = { meleset: "±11%", caraLama: "±23%", diDalam: "10 dari 12 minggu" };

const senin = (i: number) => new Date(Date.UTC(2026, 5, 15 + 7 * i)).toISOString().slice(0, 10);

async function klinikSari() {
  const [sari] = await db.select({ klinikId: pengguna.klinikId }).from(pengguna).where(eq(pengguna.username, "sari"));
  return sari.klinikId;
}

export async function kosongkanPerkiraan() {
  const k = await klinikSari();
  for (const t of [perkiraan, backtest, faktorKelompok, aggKunjunganMingguan]) await db.delete(t).where(eq(t.klinikId, k));
}

/** Same row shape the worker writes (mirrors src/server/perkiraan/baca.test.ts). Group i gets its own reason and range. */
export async function isiPerkiraan() {
  await kosongkanPerkiraan();
  const k = await klinikSari();
  const kelompok = await db.select({ id: kelompokPenyakit.id }).from(kelompokPenyakit)
    .where(and(eq(kelompokPenyakit.klinikId, k), eq(kelompokPenyakit.aktif, true)));
  for (const [g, { id }] of kelompok.entries()) {
    await db.insert(aggKunjunganMingguan).values(Array.from({ length: 20 }, (_, i) =>
      ({ klinikId: k, kelompokId: id, minggu: senin(i), jumlah: 30 + i + 3 * g, hariBuka: 6, outlier: false })));
    await db.insert(perkiraan).values([1, 2, 3, 4].map((h) =>
      ({ klinikId: k, kelompokId: id, minggu: senin(19 + h), h, angka: String(50 + 3 * g), batasBawah: String(40 + 3 * g), batasAtas: String(60 + 3 * g), model: "glm", modelVersi: 1, kasar: false })));
    const dasar = { klinikId: k, kelompokId: id, pinball10: "1", pinball90: "1", nOrigin: 12, periode: "x", runDate: "2026-11-01" };
    await db.insert(backtest).values([
      { ...dasar, model: "glm", wape: "0.2", cakupanRentang: "0.8", wapeH112: "0.11", cakupanH112: 10, dipilih: true },
      { ...dasar, model: "snaive", wape: "0.3", cakupanRentang: "0.8", wapeH112: "0.23", cakupanH112: 8, dipilih: false },
    ]);
    await db.insert(faktorKelompok).values({
      klinikId: k, kelompokId: id, faktor: g % 2 ? "1.2" : "1", alasan: `Alasan ${g}`, tahap: "Perkiraan SEDIA", dihitungPada: new Date(),
    });
  }
}
