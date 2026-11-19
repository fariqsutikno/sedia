import { and, asc, count, desc, eq, gte, max, min } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { aggPemakaianHarian, jobRun, kalenderKejadian, riwayatKunjungan } from "../../db/schema/ai";
import { ZONA_KLINIK } from "../../lib/zona";

type Conn = Tx | typeof db;
const MAKS_KEJADIAN = 6;
const KODE_JOB_PERKIRAAN = "perkiraan"; // worker jadwal_job.JOB

export type Sumber = {
  /** Kapan job perkiraan terakhir berhasil selesai; null bila belum pernah. */
  dihitungPada: Date | null;
  kejadian: { nama: string; mulai: string; selesai: string; kode: string }[];
  jumlahKejadian: number;
  riwayat: { baris: number; sumber: string[] };
  pemakaian: { baris: number; awal: string; akhir: string } | null;
};

/** Hari kalender klinik "hari ini" sebagai YYYY-MM-DD. */
const hariKlinik = (sekarang: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_KLINIK }).format(sekarang);

/** Asal angka perkiraan untuk pita info dan "Rincian sumber": semua dari tabel, tidak ada teks tetap. */
export async function bacaSumber(klinikId: string, sekarang: Date, conn: Conn = db): Promise<Sumber> {
  const hariIni = hariKlinik(sekarang);
  const [job, kejadian, [jumlahKejadian], [riwayat], sumberRiwayat, [pemakaian]] = await Promise.all([
    conn.select({ selesai: jobRun.selesai }).from(jobRun)
      .where(and(eq(jobRun.klinikId, klinikId), eq(jobRun.job, KODE_JOB_PERKIRAAN), eq(jobRun.status, "berhasil")))
      .orderBy(desc(jobRun.selesai)).limit(1),
    conn.select({ nama: kalenderKejadian.nama, mulai: kalenderKejadian.mulai, selesai: kalenderKejadian.selesai, kode: kalenderKejadian.kodeJenis })
      .from(kalenderKejadian).where(and(eq(kalenderKejadian.klinikId, klinikId), gte(kalenderKejadian.selesai, hariIni)))
      .orderBy(asc(kalenderKejadian.mulai)).limit(MAKS_KEJADIAN),
    conn.select({ n: count() }).from(kalenderKejadian).where(and(eq(kalenderKejadian.klinikId, klinikId), gte(kalenderKejadian.selesai, hariIni))),
    conn.select({ n: count() }).from(riwayatKunjungan).where(eq(riwayatKunjungan.klinikId, klinikId)),
    conn.selectDistinct({ sumber: riwayatKunjungan.sumber }).from(riwayatKunjungan).where(eq(riwayatKunjungan.klinikId, klinikId)),
    conn.select({ n: count(), awal: min(aggPemakaianHarian.tanggal), akhir: max(aggPemakaianHarian.tanggal) })
      .from(aggPemakaianHarian).where(eq(aggPemakaianHarian.klinikId, klinikId)),
  ]);
  return {
    dihitungPada: job[0]?.selesai ?? null,
    kejadian, jumlahKejadian: jumlahKejadian.n,
    riwayat: { baris: riwayat.n, sumber: sumberRiwayat.map((s) => s.sumber) },
    pemakaian: pemakaian.n > 0 ? { baris: pemakaian.n, awal: pemakaian.awal!, akhir: pemakaian.akhir! } : null,
  };
}
