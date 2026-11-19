import { and, asc, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { obat } from "../../db/schema/obat";

export type ObatWakil = { id: string; nama: string; golongan: "bebas" | "bebas_terbatas" | "keras" };

/** Obat aktif milik klinik beserta golongannya: sumber daftar "Obat yang boleh" dan validasinya (obat keras tidak pernah boleh). */
export async function bacaObatWakil(conn: Tx | typeof db, klinikId: string): Promise<ObatWakil[]> {
  return conn.select({ id: obat.id, nama: obat.nama, golongan: obat.golonganObat }).from(obat)
    .where(and(eq(obat.klinikId, klinikId), eq(obat.aktif, true))).orderBy(asc(obat.nama));
}
