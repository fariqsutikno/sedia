import { and, eq } from "drizzle-orm";
import type { Tx } from "../index";
import { paket, pengguna } from "../schema/orang";
import { hariIni } from "../../lib/rumus/stok";
import { tetapkanAnggaran } from "../../server/uang/anggaran";

const ANGGARAN_CONTOH_TAHUNAN = 15_000_000; // belanja.md §8.1 (ANGGARAN_TAHUN contoh)

/** Penetapan awal anggaran tahun ini oleh Keuangan, supaya sisa anggaran di Belanja punya angka. */
export async function seedAnggaran(tx: Tx, klinikId: string, sekarang: Date): Promise<void> {
  const [keuangan] = await tx.select({ id: pengguna.id }).from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId))
    .where(and(eq(pengguna.klinikId, klinikId), eq(paket.kunci, "keuangan")));
  if (!keuangan) return;
  const hari = hariIni(sekarang);
  await tetapkanAnggaran(klinikId, { tahun: Number(hari.slice(0, 4)), nilai: ANGGARAN_CONTOH_TAHUNAN, pembagian: "pola", tanggal: hari, olehId: keuangan.id }, tx);
}
