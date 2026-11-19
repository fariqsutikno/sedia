import { and, eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { antrean, kunjungan } from "../../db/schema/pasien";
import { rekapKunjungan, type BarisKunjungan, type RekapKunjungan } from "../../lib/rumus/laporan";
import { urutBulan, type TahunAnggaran } from "../../lib/rumus/periode";
import { ZONA_KLINIK } from "../../lib/zona";
import { bacaStokObat, hampirHabis, nilaiStok } from "../stok/baca";
import { opnameTerakhir } from "../stok/opname";

type Conn = Tx | typeof db;
const HARGA = sql`coalesce(${batch.hargaBeli}, ${obat.hargaBeliAcuan}, 0)`;
// Zona dari konstanta (bukan masukan pengguna), ditulis literal supaya SELECT dan GROUP BY memakai ekspresi yang sama.
const tanggalKunjungan = sql`(coalesce(${kunjungan.selesai}, ${kunjungan.mulai}) AT TIME ZONE ${sql.raw(`'${ZONA_KLINIK}'`)})::date`;

/** Kunjungan selesai dalam rentang tanggal (kalender klinik); diwakilkan = nomor antrean seri W. */
export async function rekapRentang(conn: Conn, klinikId: string, dari: string, sampai: string): Promise<RekapKunjungan> {
  const rows = await conn.select({ k: kunjungan, seri: antrean.seri }).from(kunjungan).leftJoin(antrean, eq(antrean.id, kunjungan.antreanId))
    .where(and(eq(kunjungan.klinikId, klinikId), eq(kunjungan.status, "selesai"), sql`${tanggalKunjungan} >= ${dari}::date`, sql`${tanggalKunjungan} <= ${sampai}::date`));
  const baris: BarisKunjungan[] = rows.map(({ k, seri }) => ({ kode: k.kodePenyakit?.[0] ?? null, hasil: k.hasil, hariSurat: k.hariSurat, diwakilkan: seri === "W" }));
  return rekapKunjungan(baris);
}

/** Jumlah kunjungan selesai per bulan tahun anggaran itu (indeks 0 = bulan mulai). */
export async function kunjunganPerBulan(conn: Conn, klinikId: string, ta: TahunAnggaran): Promise<number[]> {
  const tahun = sql<number>`extract(year from ${tanggalKunjungan})::int`;
  const bulan = sql<number>`extract(month from ${tanggalKunjungan})::int`;
  const rows = await conn.select({ tahun, bulan, n: sql<number>`count(*)::int` }).from(kunjungan)
    .where(and(eq(kunjungan.klinikId, klinikId), eq(kunjungan.status, "selesai"), sql`${tanggalKunjungan} >= ${ta.mulai}::date`, sql`${tanggalKunjungan} < ${ta.sampai}::date`)).groupBy(tahun, bulan);
  const hasil = Array<number>(ta.bulan.length).fill(0);
  for (const r of rows) hasil[urutBulan(ta, `${r.tahun}-${String(r.bulan).padStart(2, "0")}-01`) - 1] = r.n;
  return hasil;
}

export type ObatKeluar = { obatId: string; nama: string; satuan: string; jumlah: number; nilai: number };
/** Pemakaian obat: jumlah keluar × harga beli batch yang diambil, terbesar nilainya dulu. */
export async function obatKeluar(conn: Conn, klinikId: string, dari: string, sampai: string): Promise<ObatKeluar[]> {
  const tanggal = sql`(${mutasiStok.waktu} AT TIME ZONE ${ZONA_KLINIK})::date`;
  const rows = await conn.select({ obatId: obat.id, nama: obat.nama, satuan: obat.satuanJual, jumlah: sql<string>`sum(-${mutasiStok.jumlah})`, nilai: sql<string>`sum(-${mutasiStok.jumlah} * ${HARGA})` })
    .from(mutasiStok).innerJoin(batch, eq(batch.id, mutasiStok.batchId)).innerJoin(obat, eq(obat.id, batch.obatId))
    .where(and(eq(mutasiStok.klinikId, klinikId), sql`${mutasiStok.jenis} in ('keluar_resep', 'keluar_ruang')`, sql`${tanggal} >= ${dari}::date`, sql`${tanggal} <= ${sampai}::date`))
    .groupBy(obat.id).orderBy(sql`sum(-${mutasiStok.jumlah} * ${HARGA}) desc`);
  return rows.map((r) => ({ obatId: r.obatId, nama: r.nama, satuan: r.satuan, jumlah: Number(r.jumlah), nilai: Number(r.nilai) }));
}

export type KeadaanStok = { nilai: number; hampirHabis: string[]; lewatEd: { batch: number; nilai: number }; opname: { tanggal: string; selisih: number; nilai: number } | null };
/** Stok hidup hari ini: nilai di lemari, obat hampir habis (ROP), batch lewat ED yang masih berisi. */
export async function keadaanStok(conn: Conn, klinikId: string, sekarang: Date): Promise<KeadaanStok> {
  const [stok, opname] = await Promise.all([bacaStokObat(klinikId, sekarang, conn), opnameTerakhir(conn, klinikId)]);
  const [lewat] = await conn.select({ banyak: sql<number>`count(*)::int`, nilai: sql<string>`coalesce(sum(s.isi * ${HARGA}), 0)` })
    .from(batch).innerJoin(obat, eq(obat.id, batch.obatId))
    .innerJoin(sql`(select batch_id, sum(jumlah) as isi from mutasi_stok group by batch_id having sum(jumlah) > 0) s`, sql`s.batch_id = ${batch.id}`)
    .where(and(eq(batch.klinikId, klinikId), eq(batch.status, "KEDALUWARSA")));
  return {
    nilai: nilaiStok(stok),
    hampirHabis: stok.filter(hampirHabis).map((o) => o.nama), lewatEd: { batch: lewat.banyak, nilai: Number(lewat.nilai) }, opname,
  };
}
