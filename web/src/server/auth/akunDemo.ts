import { asc, eq } from "drizzle-orm";
import { db } from "../../db";
import { pengguna } from "../../db/schema/orang";
import { GalatSedia } from "../galat";
import { sandiDemo } from "../konfigurasi";
import { masuk, type SesiBaru } from "./sesi";

export type AkunDemo = { username: string; nama: string; jabatan: string };

const BATAS_AKUN_DEMO = 8;

/** Pilihan akun di halaman masuk; kosong bila mode demo mati. */
export async function daftarAkunDemo(conn: typeof db = db): Promise<AkunDemo[]> {
  if (!sandiDemo()) return [];
  const baris = await conn.select({ username: pengguna.username, nama: pengguna.nama, namaPendek: pengguna.namaPendek, jabatan: pengguna.jabatan })
    .from(pengguna).where(eq(pengguna.aktif, true)).orderBy(asc(pengguna.username)).limit(BATAS_AKUN_DEMO);
  return baris.map((b) => ({ username: b.username, nama: b.namaPendek ?? b.nama, jabatan: b.jabatan ?? "" }));
}

/** Masuk lewat `masuk()` yang sama (batas laju, kunci akun, audit); hanya sandinya diambil dari env di server. */
export function masukDemo(username: string, device: string, ip: string, conn: typeof db = db): Promise<SesiBaru> {
  const sandi = sandiDemo();
  if (!sandi) throw new GalatSedia("TIDAK_DITEMUKAN");
  return masuk(username, sandi, device, ip, conn);
}
