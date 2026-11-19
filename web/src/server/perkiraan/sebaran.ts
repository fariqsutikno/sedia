import { and, eq, gte, ne, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { kelompokPenyakit } from "../../db/schema/obat";
import { kunjungan, pasien } from "../../db/schema/pasien";
import { hitungSebaran, kelompokDariKode, type Kedatangan, type Sebaran } from "../../lib/rumus/perkiraanSebaran";
import { MINGGU_PANAS } from "../../lib/rumus/perkiraan";
import { ZONA_KLINIK } from "../../lib/zona";

type Conn = Tx | typeof db;
const HARI_PER_PEKAN = 7;
const MS_PER_HARI = 86_400_000;

/**
 * Sebaran angkatan, hari datang, dan datang berulang untuk kunjungan 8 pekan terakhir dari kelompok-kelompok ini.
 * Dihitung langsung dari kunjungan dan pasien; yang keluar hanya agregat (lihat hitungSebaran). null bila data kurang.
 */
export async function bacaSebaran(klinikId: string, kelompokIds: readonly string[], sekarang: Date, conn: Conn = db): Promise<Sebaran | null> {
  const dari = new Date(sekarang.getTime() - MINGGU_PANAS * HARI_PER_PEKAN * MS_PER_HARI);
  const [kelompok, baris] = await Promise.all([
    conn.select({ id: kelompokPenyakit.id, prefiks: kelompokPenyakit.kodeIcd10Prefixes }).from(kelompokPenyakit)
      .where(and(eq(kelompokPenyakit.klinikId, klinikId), eq(kelompokPenyakit.aktif, true))),
    conn.select({
      pasienId: kunjungan.pasienId, kode: kunjungan.kodePenyakit, angkatan: pasien.angkatan, jenis: pasien.jenis,
      tanggal: sql<string>`(${kunjungan.mulai} AT TIME ZONE ${ZONA_KLINIK})::date::text`,
    }).from(kunjungan).innerJoin(pasien, and(eq(pasien.klinikId, kunjungan.klinikId), eq(pasien.id, kunjungan.pasienId)))
      .where(and(eq(kunjungan.klinikId, klinikId), ne(kunjungan.status, "batal"), gte(kunjungan.mulai, dari))),
  ]);
  const rows: Kedatangan[] = [];
  for (const b of baris) {
    const kode = b.kode?.[0];
    const kelompokId = kode ? kelompokDariKode(kode, kelompok) : null;
    if (kelompokId && kelompokIds.includes(kelompokId)) rows.push({ pasienId: b.pasienId, tanggal: b.tanggal, angkatan: b.angkatan, mahasiswi: b.jenis === "mahasiswi" });
  }
  return hitungSebaran(rows);
}
