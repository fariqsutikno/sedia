import { and, desc, eq, inArray, max, min, sum } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { aggKunjunganMingguan, backtest, modelRegistry } from "../../db/schema/ai";
import { namaLayar, tebakanLampau, type KelompokHitung } from "../../lib/rumus/perkiraan";
import { bacaPerkiraan, type Perkiraan } from "./baca";
import { bacaCara, bacaResidu } from "./mode";

type Conn = Tx | typeof db;
const PERSEN = 100;

export type KelompokRingkas = {
  id: string;
  /** Nama di layar (Batuk pilek, Maag, ...). */
  nama: string;
  tahap: Perkiraan["tahap"];
  mode: Perkiraan["mode"];
  /** Nama awam cara terpilih, ditulis worker; null bila belum tercatat. */
  cara: string | null;
  kasar: boolean;
  faktor: number;
  alasan: string;
  akurasi: Perkiraan["akurasi"];
  /** null bila belum ada perkiraan (tahap Stok minimum atau data kurang). */
  hitung: KelompokHitung | null;
  mingguNyata: string[];
  mingguDepan: string[];
  /** Meleset (%) tiap cara pada 12 pekan terakhir, kode model worker → persen. */
  wape: Record<string, number>;
  kodeTerpilih: string | null;
};

export type Ringkasan = {
  kelompok: KelompokRingkas[];
  bulanData: number;
  awalData: string | null;
  akhirData: string | null;
  /** Jumlah kunjungan nyata semua pekan yang dipelajari, semua kelompok yang tampil. */
  kunjunganNyata: number;
};

/** Semua kelompok yang tampil, dengan perkiraan, ketepatan tiap cara, dan tebakan lampau. Semua dari tabel hasil worker. */
export async function bacaRingkasan(klinikId: string, conn: Conn = db): Promise<Ringkasan> {
  const pertama = await bacaPerkiraan(klinikId, undefined, conn);
  const semua = [pertama, ...(await Promise.all(pertama.kelompok.slice(1).map((k) => bacaPerkiraan(klinikId, k.id, conn))))];
  const ids = pertama.kelompok.map((k) => k.id);

  const [uji, terdaftar, [rentang]] = await Promise.all([
    conn.select().from(backtest).where(and(eq(backtest.klinikId, klinikId), inArray(backtest.kelompokId, ids))).orderBy(desc(backtest.runDate)),
    conn.select({ kelompokId: modelRegistry.kelompokId, modelKode: modelRegistry.modelKode, metrics: modelRegistry.metrics, versi: modelRegistry.versi })
      .from(modelRegistry).where(and(eq(modelRegistry.klinikId, klinikId), inArray(modelRegistry.kelompokId, ids), eq(modelRegistry.dipilih, true)))
      .orderBy(desc(modelRegistry.versi)),
    conn.select({ awal: min(aggKunjunganMingguan.minggu), akhir: max(aggKunjunganMingguan.minggu), total: sum(aggKunjunganMingguan.jumlah) })
      .from(aggKunjunganMingguan).where(and(eq(aggKunjunganMingguan.klinikId, klinikId), inArray(aggKunjunganMingguan.kelompokId, ids))),
  ]);

  const kelompok = semua.map((p): KelompokRingkas => {
    const baru = uji.filter((u) => u.kelompokId === p.dipilih);
    const hariRun = baru[0]?.runDate;
    const wape = Object.fromEntries(baru.filter((u) => u.runDate === hariRun).map((u) => [u.model, Math.round(Number(u.wapeH112) * PERSEN)]));
    const reg = terdaftar.find((r) => r.kelompokId === p.dipilih);
    const nyata = p.nyata.map((n) => n.jumlah);
    const nama = namaLayar(p.kelompok.find((k) => k.id === p.dipilih)!.nama);
    const ada = p.tahap !== "Stok minimum" && p.ramalan.length > 0;
    return {
      id: p.dipilih, nama, tahap: p.tahap, mode: p.mode,
      cara: bacaCara(reg?.metrics), kasar: p.kasar, faktor: p.faktor, alasan: p.alasan, akurasi: p.akurasi,
      hitung: ada ? {
        nama, nyata, tebak: tebakanLampau(nyata, bacaResidu(reg?.metrics)),
        depan: p.ramalan.map((r) => r.angka), bawah: p.ramalan.map((r) => r.bawah), atas: p.ramalan.map((r) => r.atas),
        faktor: p.faktor, meleset: p.akurasi?.meleset ?? null, lama: p.akurasi?.caraLama ?? null,
      } : null,
      mingguNyata: p.nyata.map((n) => n.minggu), mingguDepan: p.ramalan.map((r) => r.minggu),
      wape, kodeTerpilih: reg?.modelKode ?? null,
    };
  });
  return {
    kelompok, bulanData: pertama.bulanData, awalData: rentang?.awal ?? null, akhirData: rentang?.akhir ?? null,
    kunjunganNyata: Number(rentang?.total ?? 0),
  };
}
