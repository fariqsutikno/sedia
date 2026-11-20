import { and, asc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { nota } from "../../db/schema/belanja";
import { pengaturanVersi } from "../../db/schema/pengaturan";
import { anggaranVersi, awalTahunAnggaran, danaMasuk, lpjBulanan } from "../../db/schema/uang";
import { awalBerlakuPeriode, tahunAnggaranMemuat, type TahunAnggaran, type VersiPeriode } from "../../lib/rumus/periode";

type Conn = Tx | typeof db;

/** Riwayat bulan mulai tahun anggaran, versi terlama dulu; kosong = selalu Januari. */
export async function bacaVersiPeriode(conn: Conn, klinikId: string): Promise<VersiPeriode[]> {
  const rows = await conn.select({ berlakuMulai: pengaturanVersi.berlakuMulai, isi: pengaturanVersi.isi }).from(pengaturanVersi)
    .where(and(eq(pengaturanVersi.klinikId, klinikId), eq(pengaturanVersi.kunci, "periode"))).orderBy(asc(pengaturanVersi.nomor));
  return rows.map((r) => ({ berlakuMulai: r.berlakuMulai, bulanMulai: (r.isi as { bulanMulai: number }).bulanMulai }));
}

/** Tahun anggaran itu belum berisi anggaran, nota, pencairan, atau LPJ: bulan mulai baru boleh langsung berlaku tanpa menggeser data. */
export async function tahunAnggaranKosong(conn: Conn, klinikId: string, ta: TahunAnggaran): Promise<boolean> {
  const ada = async (q: Promise<unknown[]>) => (await q).length > 0;
  const adaData = await Promise.all([
    ada(conn.select({ id: anggaranVersi.id }).from(anggaranVersi).where(and(eq(anggaranVersi.klinikId, klinikId), sql`${awalTahunAnggaran} = ${ta.mulai}::date`)).limit(1)),
    ada(conn.select({ id: nota.id }).from(nota).where(and(eq(nota.klinikId, klinikId), gte(nota.tanggal, ta.mulai), lt(nota.tanggal, ta.sampai))).limit(1)),
    ada(conn.select({ id: danaMasuk.id }).from(danaMasuk).where(and(eq(danaMasuk.klinikId, klinikId), gte(danaMasuk.tanggal, ta.mulai), lt(danaMasuk.tanggal, ta.sampai))).limit(1)),
    ada(conn.select({ id: lpjBulanan.id }).from(lpjBulanan).where(and(eq(lpjBulanan.klinikId, klinikId), inArray(lpjBulanan.tahun, ta.bulan.map((b) => b.tahun)))).limit(1)),
  ]);
  return !adaData.some(Boolean);
}

/**
 * Tanggal berlaku bulan mulai baru: awal tahun anggaran berikutnya, atau (`sekarang`) awal periode baru yang memuat hari ini
 * (tidak lebih awal dari tahun berjalan) bila tahun berjalan masih kosong; selain itu `null` = tidak boleh langsung.
 */
export async function tanggalBerlakuPeriode(conn: Conn, klinikId: string, hari: string, bulanMulaiBaru: number, sekarang: boolean): Promise<string | null> {
  const versi = await bacaVersiPeriode(conn, klinikId);
  if (!sekarang) return awalBerlakuPeriode(hari, versi);
  const ta = tahunAnggaranMemuat(hari, versi);
  if (!(await tahunAnggaranKosong(conn, klinikId, ta))) return null;
  const alami = tahunAnggaranMemuat(hari, [{ berlakuMulai: "0001-01-01", bulanMulai: bulanMulaiBaru }]).mulai;
  return alami < ta.mulai ? ta.mulai : alami;
}

/** Tahun anggaran berjalan dan, bila bulan mulai sudah diubah, tahun anggaran berikutnya yang bentuknya lain (bulan mulai atau panjangnya); untuk Pengaturan. */
export async function bacaPeriodeBerjalan(conn: Conn, klinikId: string, hari: string): Promise<{ berjalan: TahunAnggaran; berikut: TahunAnggaran | null; bolehSekarang: boolean }> {
  const versi = await bacaVersiPeriode(conn, klinikId);
  const berjalan = tahunAnggaranMemuat(hari, versi);
  const berikut = tahunAnggaranMemuat(berjalan.sampai, versi);
  const sama = berikut.bulan[0].bulan === berjalan.bulan[0].bulan && berikut.bulan.length === berjalan.bulan.length;
  return { berjalan, berikut: sama ? null : berikut, bolehSekarang: await tahunAnggaranKosong(conn, klinikId, berjalan) };
}

/** Tahun anggaran yang memuat `hari`, menurut bulan mulai yang berlaku saat tahun itu dimulai: pembaca uang memakai ini, bukan tahun kalender. */
export async function bacaTahunAnggaran(conn: Conn, klinikId: string, hari: string): Promise<TahunAnggaran> {
  return tahunAnggaranMemuat(hari, await bacaVersiPeriode(conn, klinikId));
}
