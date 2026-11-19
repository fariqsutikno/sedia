import { and, desc, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { paket, pengguna } from "../../db/schema/orang";
import { bersihkanIzin, izinEfektif, type IzinPenuh } from "../auth/izin";

type Conn = Tx | typeof db;
export type DataPengguna = {
  pengguna: { id: string; nama: string; peran: string; paketId: string | null; aktif: boolean }[];
  peran: { id: string; nama: string; izin: IzinPenuh }[];
};

/** Pengguna klinik dan hak tiap peran. Tanpa nama pengguna masuk, sandi, PIN, atau nomor telepon. */
export async function bacaPengguna(conn: Conn, klinikId: string): Promise<DataPengguna> {
  const [orang, daftarPeran] = await Promise.all([
    conn.select({ id: pengguna.id, nama: pengguna.nama, aktif: pengguna.aktif, paketId: pengguna.paketId }).from(pengguna).where(eq(pengguna.klinikId, klinikId)).orderBy(pengguna.nama),
    conn.select({ id: paket.id, nama: paket.nama, izin: paket.izin }).from(paket).where(and(eq(paket.klinikId, klinikId))).orderBy(paket.createdAt, desc(paket.nama)), // dibuat bersamaan: Perawat sebelum Keuangan, seperti prototipe
  ]);
  const peran = daftarPeran.map((p) => ({ id: p.id, nama: p.nama, izin: izinEfektif([bersihkanIzin(p.izin)], {}) }));
  return { pengguna: orang.map((o) => ({ id: o.id, nama: o.nama, aktif: o.aktif, paketId: o.paketId, peran: peran.find((p) => p.id === o.paketId)?.nama ?? "—" })), peran };
}

/** Nama pengguna aktif yang memegang satu hak (lewat peran), untuk pesan "hanya X yang bisa". Kosong bila tak ada. */
export const namaPemegangHak = (daftar: DataPengguna, dipegang: (izin: IzinPenuh) => boolean): string[] => {
  const peranBoleh = new Set(daftar.peran.filter((p) => dipegang(p.izin)).map((p) => p.id));
  return daftar.pengguna.filter((o) => o.aktif && o.paketId && peranBoleh.has(o.paketId)).map((o) => o.nama);
};
