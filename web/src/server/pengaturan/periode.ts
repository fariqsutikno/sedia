import { asc, and, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { pengaturanVersi } from "../../db/schema/pengaturan";
import { tahunAnggaranMemuat, type TahunAnggaran, type VersiPeriode } from "../../lib/rumus/periode";

type Conn = Tx | typeof db;

/** Riwayat bulan mulai tahun anggaran, versi terlama dulu; kosong = selalu Januari. */
export async function bacaVersiPeriode(conn: Conn, klinikId: string): Promise<VersiPeriode[]> {
  const rows = await conn.select({ berlakuMulai: pengaturanVersi.berlakuMulai, isi: pengaturanVersi.isi }).from(pengaturanVersi)
    .where(and(eq(pengaturanVersi.klinikId, klinikId), eq(pengaturanVersi.kunci, "periode"))).orderBy(asc(pengaturanVersi.nomor));
  return rows.map((r) => ({ berlakuMulai: r.berlakuMulai, bulanMulai: (r.isi as { bulanMulai: number }).bulanMulai }));
}

/** Tahun anggaran berjalan dan, bila bulan mulai sudah diubah, tahun anggaran berikutnya yang bentuknya lain (bulan mulai atau panjangnya); untuk Pengaturan. */
export async function bacaPeriodeBerjalan(conn: Conn, klinikId: string, hari: string): Promise<{ berjalan: TahunAnggaran; berikut: TahunAnggaran | null }> {
  const versi = await bacaVersiPeriode(conn, klinikId);
  const berjalan = tahunAnggaranMemuat(hari, versi);
  const berikut = tahunAnggaranMemuat(berjalan.sampai, versi);
  const sama = berikut.bulan[0].bulan === berjalan.bulan[0].bulan && berikut.bulan.length === berjalan.bulan.length;
  return { berjalan, berikut: sama ? null : berikut };
}

/** Tahun anggaran yang memuat `hari`, menurut bulan mulai yang berlaku saat tahun itu dimulai: pembaca uang memakai ini, bukan tahun kalender. */
export async function bacaTahunAnggaran(conn: Conn, klinikId: string, hari: string): Promise<TahunAnggaran> {
  return tahunAnggaranMemuat(hari, await bacaVersiPeriode(conn, klinikId));
}
