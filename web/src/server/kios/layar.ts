import { and, asc, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { antrean } from "../../db/schema/pasien";
import { klinik } from "../../db/schema/klinik";
import { formatNomor } from "../../lib/rumus/pemeriksaan";
import { hariIni } from "../../lib/rumus/stok";
import { SERI_DARURAT } from "../pemeriksaan/antrean";

type Conn = Tx | typeof db;
const BERIKUTNYA_MAKS = 5;

/** Isi Layar TV: hanya nomor dan nama unit. Tidak pernah nama, NIM, kamar, keperluan, atau keluhan (konsep §8). */
export type Layar = {
  unit: string; dipanggil: { nomor: string; darurat: boolean; kali: number } | null; berikutnya: { nomor: string; darurat: boolean }[]; menunggu: number;
};
export async function bacaLayar(conn: Conn, klinikId: string, sekarang: Date): Promise<Layar> {
  const tanggal = hariIni(sekarang);
  const [[k], rows] = await Promise.all([
    conn.select({ nama: klinik.nama }).from(klinik).where(eq(klinik.id, klinikId)),
    conn.select({ seri: antrean.seri, urut: antrean.urut, status: antrean.status, kali: antrean.kaliPanggil }).from(antrean).where(and(eq(antrean.klinikId, klinikId), eq(antrean.tanggal, tanggal))).orderBy(asc(antrean.posisi)),
  ]);
  const sedang = rows.find((r) => r.status === "dipanggil");
  const tunggu = rows.filter((r) => r.status === "menunggu");
  return {
    unit: k?.nama ?? "", menunggu: tunggu.length,
    dipanggil: sedang ? { nomor: formatNomor(sedang.seri, sedang.urut), darurat: sedang.seri === SERI_DARURAT, kali: sedang.kali } : null,
    berikutnya: tunggu.slice(0, BERIKUTNYA_MAKS).map((r) => ({ nomor: formatNomor(r.seri, r.urut), darurat: r.seri === SERI_DARURAT })),
  };
}
