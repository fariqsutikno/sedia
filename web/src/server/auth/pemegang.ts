import { and, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { paket, pengguna } from "../../db/schema/orang";
import { bersihkanIzin, izinEfektif, type IzinPenuh } from "./izin";

export type Pemegang = { id: string; izin: IzinPenuh };

/** Izin efektif (paket + ubahan per orang) semua pengguna aktif satu klinik. Satu-satunya cara menghitung "siapa memegang hak apa". */
export async function izinPenggunaAktif(tx: Tx | typeof db, klinikId: string): Promise<Pemegang[]> {
  const baris = await tx.select({ id: pengguna.id, izin: paket.izin, ganti: pengguna.izinOverride }).from(pengguna)
    .innerJoin(paket, and(eq(paket.id, pengguna.paketId), eq(paket.klinikId, pengguna.klinikId)))
    .where(and(eq(pengguna.klinikId, klinikId), eq(pengguna.aktif, true)));
  return baris.map((r) => ({ id: r.id, izin: izinEfektif([bersihkanIzin(r.izin)], bersihkanIzin(r.ganti)) }));
}
