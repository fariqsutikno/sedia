import { eq, and, max } from "drizzle-orm";
import type { Tx } from "../../db";
import { pengaturanVersi } from "../../db/schema/pengaturan";
import { hariIni } from "../../lib/rumus/stok";
import type { Pelaku } from "../belanja/dasar";

/** Menambah satu baris Riwayat versi untuk nilai yang disimpan di tabel lain (batas talangan); berlaku mulai hari ini. */
export async function tambahVersi(tx: Tx, p: Pelaku, kunci: string, isi: unknown, apa: string, sekarang: Date): Promise<void> {
  const [{ terakhir }] = await tx.select({ terakhir: max(pengaturanVersi.nomor) }).from(pengaturanVersi)
    .where(and(eq(pengaturanVersi.klinikId, p.klinikId), eq(pengaturanVersi.kunci, kunci)));
  await tx.insert(pengaturanVersi).values({ klinikId: p.klinikId, kunci, nomor: (terakhir ?? 0) + 1, berlakuMulai: hariIni(sekarang), isi, apa, oleh: p.penggunaId, createdBy: p.penggunaId });
}
