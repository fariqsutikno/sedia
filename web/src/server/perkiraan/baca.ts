import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { aggKunjunganMingguan, backtest, faktorKelompok, modelRegistry, perkiraan, type tahapPerkiraan } from "../../db/schema/ai";
import { kelompokPenyakit } from "../../db/schema/obat";
import { GalatSedia } from "../galat";
import { bacaMode, type ModePerkiraan } from "./mode";

export type Tahap = (typeof tahapPerkiraan.enumValues)[number];
/** Backtest window behind the accuracy card; mirrors worker backtest.N_ORIGIN_KARTU. */
export const MINGGU_KARTU_AKURASI = 12;
export type Perkiraan = {
  kelompok: { id: string; nama: string }[];
  dipilih: string;
  tahap: Tahap;
  mode: ModePerkiraan;
  bulanData: number;
  nyata: { minggu: string; jumlah: number | null }[];
  ramalan: { minggu: string; angka: number; bawah: number; atas: number }[];
  kasar: boolean;
  faktor: number;
  alasan: string;
  kalimatRentang: string;
  akurasi: { meleset: number; caraLama: number | null; diDalam: number; dari: number } | null;
};

const MINGGU_NYATA = 12;
const HARI_PER_BULAN = 30.44; // mirrors worker faktor.HARI_PER_BULAN
const HARI_PER_MINGGU = 7;
const MS_PER_HARI = 86_400_000;
/** Kelompok yang tampil di layar (Q68); mirrors worker tampilan.KELOMPOK_LAYAR. Kelompok lain tidak muncul. */
export const KELOMPOK_TAMPIL = ["Batuk pilek (ISPA)", "Nyeri & demam", "Lambung", "Diare", "Kulit"];
const PERSEN = 100;
const persen = (wape: string) => Math.round(Number(wape) * PERSEN);

/** Weeks of history behind the forecast, from the first to the end of the last aggregated week. */
function bulanDariRentang(awal: string, akhir: string): number {
  const hari = (Date.parse(akhir) - Date.parse(awal)) / MS_PER_HARI + HARI_PER_MINGGU;
  return Math.floor(hari / HARI_PER_BULAN);
}

/** Read model for the Perkiraan page: everything comes from the worker's tables. */
export async function bacaPerkiraan(klinikId: string, kelompokId: string | undefined, conn: Tx | typeof db = db): Promise<Perkiraan> {
  const tabs = await conn.select({ id: kelompokPenyakit.id, nama: kelompokPenyakit.nama }).from(kelompokPenyakit)
    .where(and(eq(kelompokPenyakit.klinikId, klinikId), eq(kelompokPenyakit.aktif, true), inArray(kelompokPenyakit.nama, KELOMPOK_TAMPIL)))
    .orderBy(asc(kelompokPenyakit.urutan), asc(kelompokPenyakit.createdAt), asc(kelompokPenyakit.id));
  const dipilih = kelompokId ?? tabs[0]?.id;
  if (!dipilih || !tabs.some((t) => t.id === dipilih)) throw new GalatSedia("TIDAK_DITEMUKAN");

  const milik = <T extends { klinikId: unknown; kelompokId: unknown }>(t: T) => and(eq(t.klinikId as never, klinikId), eq(t.kelompokId as never, dipilih));
  const agg = await conn.select().from(aggKunjunganMingguan).where(milik(aggKunjunganMingguan)).orderBy(asc(aggKunjunganMingguan.minggu));
  const [fk] = await conn.select().from(faktorKelompok).where(milik(faktorKelompok));
  const hasil = await conn.select().from(perkiraan).where(milik(perkiraan)).orderBy(asc(perkiraan.h));
  const [terdaftar] = await conn.select({ metrics: modelRegistry.metrics }).from(modelRegistry)
    .where(and(milik(modelRegistry), eq(modelRegistry.dipilih, true))).orderBy(desc(modelRegistry.versi)).limit(1);

  const dasar = {
    kelompok: tabs, dipilih, mode: bacaMode(terdaftar?.metrics, agg.length),
    bulanData: agg.length === 0 ? 0 : bulanDariRentang(agg[0].minggu, agg.at(-1)!.minggu),
    nyata: agg.slice(-MINGGU_NYATA).map((a) => ({ minggu: a.minggu, jumlah: a.jumlah })),
    faktor: fk ? Number(fk.faktor) : 1, alasan: fk?.alasan ?? "",
  };
  const tahap: Tahap = fk?.tahap ?? "Stok minimum"; // the worker writes a faktor_kelompok row for every kelompok after each run
  if (tahap === "Stok minimum" || hasil.length === 0) {
    return { ...dasar, tahap, ramalan: [], kasar: false, kalimatRentang: "", akurasi: null };
  }

  const ramalan = hasil.map((r) => ({ minggu: r.minggu, angka: Number(r.angka), bawah: Number(r.batasBawah), atas: Number(r.batasAtas) }));
  const h1 = ramalan[0];
  const bt = await conn.select().from(backtest).where(and(milik(backtest), eq(backtest.dipilih, true))).orderBy(desc(backtest.runDate)).limit(1);
  let akurasi: Perkiraan["akurasi"] = null;
  if (bt[0]) {
    const [lama] = await conn.select().from(backtest)
      .where(and(milik(backtest), eq(backtest.model, "snaive"), eq(backtest.runDate, bt[0].runDate)));
    akurasi = { meleset: persen(bt[0].wapeH112), caraLama: lama ? persen(lama.wapeH112) : null, diDalam: bt[0].cakupanH112, dari: MINGGU_KARTU_AKURASI };
  }
  return {
    ...dasar, tahap, ramalan, kasar: hasil[0].kasar, akurasi,
    kalimatRentang: `Minggu depan biasanya ${Math.round(h1.bawah)}–${Math.round(h1.atas)} pasien.`,
  };
}
