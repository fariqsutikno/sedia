import { and, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { paket, pengguna } from "../../db/schema/orang";
import { bersihkanIzin, izinEfektif, type IzinPenuh } from "../auth/izin";

type Conn = Tx | typeof db;
export type DataPengguna = {
  pengguna: { id: string; nama: string; peran: string; aktif: boolean }[];
  peran: { id: string; nama: string; izin: IzinPenuh }[];
};

/** Pengguna klinik dan hak tiap peran. Tanpa nama pengguna, sandi, PIN, atau nomor telepon. */
export async function bacaPengguna(conn: Conn, klinikId: string): Promise<DataPengguna> {
  const [orang, daftarPeran] = await Promise.all([
    conn.select({ id: pengguna.id, nama: pengguna.nama, aktif: pengguna.aktif, paketId: pengguna.paketId }).from(pengguna).where(eq(pengguna.klinikId, klinikId)).orderBy(pengguna.nama),
    conn.select({ id: paket.id, nama: paket.nama, izin: paket.izin }).from(paket).where(and(eq(paket.klinikId, klinikId))).orderBy(paket.nama),
  ]);
  const peran = daftarPeran.map((p) => ({ id: p.id, nama: p.nama, izin: izinEfektif([bersihkanIzin(p.izin)], {}) }));
  return { pengguna: orang.map((o) => ({ id: o.id, nama: o.nama, aktif: o.aktif, peran: peran.find((p) => p.id === o.paketId)?.nama ?? "—" })), peran };
}
