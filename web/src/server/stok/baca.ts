import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { ZONA_KLINIK } from "../../lib/zona";
import { db, type Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { pemasok } from "../../db/schema/pengadaan";
import { JARAK_BELANJA_HARI, lamaTungguAwal, sdLamaAwal, titikPesanDanIsiSampai } from "../../lib/rumus/pesan";
import type { GolonganObat } from "../../lib/katalog";
import { hariIni, hariKeEd, risikoEd, statusStok, type BatchHitung } from "../../lib/rumus/stok";

export type StokObat = {
  obatId: string; nama: string; isi: string; golongan: string; satuan: string;
  stok: number; harian: number; hariCukup: number; edTerdekatHari: number | null;
  nilaiBerisiko: number; jarang: boolean; lamaKirim: number; status: string; batches: BatchHitung[];
  /** Rantai pesan PRD §3.3-3.4; dasar saran Belanja. */
  titikPesan: number; isiSampai: number;
  golonganObat: GolonganObat; rak: string | null;
  /** Jumlah di batch yang sudah lewat ED tapi belum dikeluarkan dari lemari (tidak ikut `stok`). */
  lewatEd: number;
  /** Nomor semua batch yang masih ada isinya (termasuk lewat ED), untuk pencarian. */
  noBatches: string[];
};
type Conn = Tx | typeof db;

export const isiObat = (o: { zatAktif: string | null; kekuatan: string | null; bentuk: string | null }) =>
  [o.zatAktif, o.kekuatan, o.bentuk].filter(Boolean).join(" ");

/** Hampir habis menurut ROP (keputusan pemilik): ada pemakaian dan stok tersedia ≤ titik pesan. Satu aturan untuk Beranda dan Laporan. */
export const hampirHabis = (o: Pick<StokObat, "harian" | "stok" | "titikPesan">): boolean => o.harian > 0 && o.stok <= o.titikPesan;

/** Nilai stok tersedia = Σ jumlah × harga beli batch. Satu hitungan untuk Biaya, Laporan, dan opname. */
export const nilaiStok = (stok: readonly Pick<StokObat, "batches">[]): number =>
  stok.reduce((n, o) => n + o.batches.reduce((m, b) => m + b.jumlah * b.hargaBeli, 0), 0);

export const BATCH_TERSEDIA = ["SIAP_PAKAI", "PERLU_DIPAKAI_DULU"] as const;

const HARI_DASAR = 90;

/** §7.3 kebutuhan_nyata_harian, 90 days: mean d and population σd over all 90 days (zero days count, as numpy std in the worker).
 * [ASUMSI] tak_terlayani dan pengganti ditambahkan di Rencana 3 saat tabelnya ada */
export async function statistikHarianPerObat(conn: Conn, klinikId: string, sekarang: Date): Promise<Map<string, { d: number; sd: number }>> {
  const dari = new Date(sekarang.getTime() - HARI_DASAR * 86_400_000);
  const tanggal = sql<string>`(${mutasiStok.waktu} AT TIME ZONE ${ZONA_KLINIK})::date`;
  const rows = await conn
    .select({ obatId: batch.obatId, total: sql<string>`sum(-${mutasiStok.jumlah})` })
    .from(mutasiStok)
    .innerJoin(batch, eq(batch.id, mutasiStok.batchId))
    .where(and(
      eq(mutasiStok.klinikId, klinikId),
      inArray(mutasiStok.jenis, ["keluar_resep", "keluar_ruang"]),
      gte(mutasiStok.waktu, dari),
    ))
    .groupBy(batch.obatId, tanggal);
  const jumlah = new Map<string, { total: number; kuadrat: number }>();
  for (const r of rows) {
    const t = jumlah.get(r.obatId) ?? { total: 0, kuadrat: 0 };
    t.total += Number(r.total);
    t.kuadrat += Number(r.total) ** 2;
    jumlah.set(r.obatId, t);
  }
  return new Map([...jumlah].map(([id, t]) => {
    const d = t.total / HARI_DASAR;
    return [id, { d, sd: Math.sqrt(Math.max(0, t.kuadrat / HARI_DASAR - d * d)) }];
  }));
}

export async function harianPerObat(conn: Conn, klinikId: string, sekarang: Date): Promise<Map<string, number>> {
  return new Map([...(await statistikHarianPerObat(conn, klinikId, sekarang))].map(([id, s]) => [id, s.d]));
}

export async function bacaStokObat(klinikId: string, sekarang: Date, conn: Conn = db): Promise<StokObat[]> {
  const [obats, batches, harian] = await Promise.all([
    conn.select({ o: obat, lamaKirim: pemasok.lamaKirimHari }).from(obat)
      .leftJoin(pemasok, eq(pemasok.id, obat.pemasokUtamaId))
      .where(and(eq(obat.klinikId, klinikId), eq(obat.aktif, true))),
    conn.select({
      id: batch.id, obatId: batch.obatId, status: batch.status, noBatch: batch.noBatch, ed: batch.ed, hargaBeli: batch.hargaBeli,
      jumlah: sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)`,
    }).from(batch).leftJoin(mutasiStok, eq(mutasiStok.batchId, batch.id))
      .where(and(eq(batch.klinikId, klinikId), inArray(batch.status, [...BATCH_TERSEDIA, "KEDALUWARSA"])))
      .groupBy(batch.id),
    statistikHarianPerObat(conn, klinikId, sekarang),
  ]);
  const hariLaluBatas = hariIni(sekarang);
  return obats.map(({ o, lamaKirim }) => {
    const isi = batches.filter((b) => b.obatId === o.id && Number(b.jumlah) > 0);
    // A batch past ED is out of stock even if the daily sweep has not flipped its status yet (reads stay side-effect-free).
    const lewat = isi.filter((b) => b.ed < hariLaluBatas);
    const bs: BatchHitung[] = isi
      .filter((b) => b.ed >= hariLaluBatas && b.status !== "KEDALUWARSA")
      .map((b) => ({ id: b.id, ed: b.ed, jumlah: Number(b.jumlah), hargaBeli: b.hargaBeli ?? o.hargaBeliAcuan ?? 0 })); // [ASUMSI] Q29
    const stok = bs.reduce((s, b) => s + b.jumlah, 0);
    const { d: h, sd: sdHarian } = harian.get(o.id) ?? { d: 0, sd: 0 };
    const hariCukup = h > 0 ? stok / h : Infinity;
    const r = risikoEd(bs, h, sekarang);
    const lk = lamaKirim ?? 0;
    const lama = lamaTungguAwal(lk);
    // [ASUMSI] kelas VEN dan riwayat σL belum ada di data: VEN bawaan, σL awal (PRD §3.2).
    const { titikPesan, isiSampai } = titikPesanDanIsiSampai({
      d: h, sd: sdHarian, lama, sdLama: sdLamaAwal(lama), jarak: JARAK_BELANJA_HARI, stokMinimum: Number(o.stokMinimum),
    });
    return {
      obatId: o.id, nama: o.nama, isi: isiObat(o),
      golongan: o.golongan, satuan: o.satuanJual, stok, harian: h, hariCukup,
      edTerdekatHari: bs.length ? Math.min(...bs.map((b) => hariKeEd(b.ed, sekarang))) : null,
      nilaiBerisiko: r.nilai, jarang: r.jarang, lamaKirim: lk,
      status: statusStok(stok, titikPesan, r.nilai, r.jarang), batches: bs, titikPesan, isiSampai,
      golonganObat: o.golonganObat, rak: o.rak, lewatEd: lewat.reduce((n, b) => n + Number(b.jumlah), 0), noBatches: isi.map((b) => b.noBatch),
    };
  });
}
