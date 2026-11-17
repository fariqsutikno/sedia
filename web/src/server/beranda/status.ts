import { eq, sql } from "drizzle-orm";
import type { Tx } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { catatAktivitas } from "../audit/catat";
import type { Pelaku } from "../belanja/dasar";

const URUTAN = ["buka", "istirahat", "tutup"] as const;
export type StatusUkk = (typeof URUTAN)[number];
const NAMA: Record<StatusUkk, string> = { buka: "Buka", istirahat: "Istirahat", tutup: "Tutup" };

/** Buka → Istirahat → Tutup → Buka (beranda.md §3.2). Disimpan di klinik supaya Layar TV dan Kios membaca yang sama; tercatat di Catatan aktivitas. */
export async function putarStatusUkk(tx: Tx, p: Pelaku): Promise<StatusUkk> {
  const [k] = await tx.select({ status: klinik.statusUkk }).from(klinik).where(eq(klinik.id, p.klinikId)).for("update");
  const baru = URUTAN[(URUTAN.indexOf(k.status) + 1) % URUTAN.length];
  await tx.update(klinik).set({ statusUkk: baru, updatedBy: p.penggunaId, updatedAt: sql`now()`, version: sql`${klinik.version} + 1` }).where(eq(klinik.id, p.klinikId));
  await catatAktivitas(tx, { klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Status UKK", objekJenis: "klinik", objekId: p.klinikId, apa: `Status UKK: ${NAMA[k.status]} → ${NAMA[baru]}`, sebelum: { status: k.status }, sesudah: { status: baru } });
  return baru;
}
