import { sql } from "drizzle-orm";
import type { Tx } from "../../db";
import { nomorDokumen } from "../../db/schema/audit";
import { formatNomor, yymmDari } from "../../lib/aturanBelanja";

/** Satu-satunya pembaca tabel nomor_dokumen untuk Belanja. Naik satu secara atomik; nomor tidak dipakai ulang. */
export async function nomorBerikut(tx: Tx, klinikId: string, jenis: "berkas_belanja" | "nota", tanggal: string): Promise<string> {
  const periode = yymmDari(tanggal);
  const [r] = await tx.insert(nomorDokumen).values({ klinikId, jenis, periode, terakhir: 1 }).onConflictDoUpdate({
    target: [nomorDokumen.klinikId, nomorDokumen.jenis, nomorDokumen.periode],
    set: { terakhir: sql`${nomorDokumen.terakhir} + 1`, updatedAt: sql`now()`, version: sql`${nomorDokumen.version} + 1` },
  }).returning({ terakhir: nomorDokumen.terakhir });
  return formatNomor(jenis === "nota" ? "NT" : "PB", periode, r.terakhir);
}
