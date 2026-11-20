import { and, asc, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { antrean } from "../../db/schema/pasien";
import { klinik } from "../../db/schema/klinik";
import { pasien } from "../../db/schema/pasien";
import { inisialNama } from "../../lib/pengaturan";
import { bacaNilai } from "../pengaturan/baca";
import { formatNomor } from "../../lib/rumus/pemeriksaan";
import { hariIni } from "../../lib/rumus/stok";
import type { GeserHijriah } from "../../lib/rumus/hijriah";
import { SERI_DARURAT } from "../pemeriksaan/antrean";

type Conn = Tx | typeof db;
const BERIKUTNYA_MAKS = 5;

/** Isi Layar TV: nomor, judul, teks berjalan; inisial dua huruf hanya bila diatur. Tidak pernah nama, NIM, kamar, keperluan, atau keluhan (konsep §8). */
export type Layar = {
  unit: string; cara: "masuk" | "nomor"; teksJalan: string; hijriah: { tampil: boolean; geser: GeserHijriah };
  dipanggil: { nomor: string; darurat: boolean; kali: number; inisial?: string } | null; berikutnya: { nomor: string; darurat: boolean; inisial?: string }[]; menunggu: number;
};
export async function bacaLayar(conn: Conn, klinikId: string, sekarang: Date): Promise<Layar> {
  const tanggal = hariIni(sekarang);
  const [[k], rows, nilai] = await Promise.all([
    conn.select({ nama: klinik.nama }).from(klinik).where(eq(klinik.id, klinikId)),
    conn.select({ seri: antrean.seri, urut: antrean.urut, status: antrean.status, kali: antrean.kaliPanggil, nama: pasien.nama }).from(antrean).innerJoin(pasien, eq(pasien.id, antrean.pasienId)).where(and(eq(antrean.klinikId, klinikId), eq(antrean.tanggal, tanggal))).orderBy(asc(antrean.posisi)),
    bacaNilai(conn, klinikId),
  ]);
  const { antre } = nilai;
  // Nama dibaca hanya untuk dua huruf inisial; tidak pernah ikut ke hasil.
  const inisial = (nama: string) => (antre.tampil === "inisial" ? { inisial: inisialNama(nama) } : {});
  const sedang = rows.find((r) => r.status === "dipanggil");
  const tunggu = rows.filter((r) => r.status === "menunggu");
  return {
    unit: antre.judulTv || (k?.nama ?? ""), cara: antre.cara, teksJalan: antre.teksJalan, hijriah: { tampil: nilai.kalender.tampil, geser: nilai.kalender.geser }, menunggu: tunggu.length,
    dipanggil: sedang ? { nomor: formatNomor(sedang.seri, sedang.urut), darurat: sedang.seri === SERI_DARURAT, kali: sedang.kali, ...inisial(sedang.nama) } : null,
    berikutnya: tunggu.slice(0, BERIKUTNYA_MAKS).map((r) => ({ nomor: formatNomor(r.seri, r.urut), darurat: r.seri === SERI_DARURAT, ...inisial(r.nama) })),
  };
}
