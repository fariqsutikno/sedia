import { and, count, eq, sql, type AnyColumn } from "drizzle-orm";
import type { Tx } from "../../db";
import { barisBelanja, berkasBelanja } from "../../db/schema/belanja";
import { pengguna } from "../../db/schema/orang";
import { catatAktivitas, type JenisAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";

/** Waktu sungguhan (bukan awal transaksi): beberapa baris dalam satu transaksi tetap berurutan di daftar dan Riwayat. */
export const SAAT_INI = sql`clock_timestamp()`;

export type Berkas = typeof berkasBelanja.$inferSelect;
export type Baris = typeof barisBelanja.$inferSelect;
export type Tahap = Berkas["tahap"];
/** Pelaku aksi; hak peran sudah diperiksa di server sebelum sampai ke layanan. */
export type Pelaku = { klinikId: string; penggunaId: string };

/** Mengunci berkas dan memastikan masih di tahap yang diharapkan (dua orang menekan tombol yang sama: yang kedua ditolak). */
export async function kunciBerkas(tx: Tx, klinikId: string, id: string, tahap: readonly Tahap[]): Promise<Berkas> {
  const [b] = await tx.select().from(berkasBelanja).where(and(eq(berkasBelanja.id, id), eq(berkasBelanja.klinikId, klinikId))).for("update");
  if (!b) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!tahap.includes(b.tahap)) throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  return b;
}

export const barisBerkas = (tx: Tx, berkasId: string): Promise<Baris[]> =>
  tx.select().from(barisBelanja).where(eq(barisBelanja.berkasId, berkasId)).orderBy(barisBelanja.createdAt, barisBelanja.id);

/** Satu catatan di Riwayat pengajuan dan Catatan aktivitas. `penggunaId` null = SEDIA ✦. */
export async function catatBerkas(tx: Tx, b: Pick<Berkas, "id" | "klinikId" | "no">, penggunaId: string | null, apa: string, o: { jenis?: JenisAktivitas; alasan?: string; sebelum?: unknown; sesudah?: unknown } = {}): Promise<void> {
  await catatAktivitas(tx, {
    klinikId: b.klinikId, penggunaId, jenis: o.jenis ?? "Belanja", objekJenis: "berkas_belanja", objekId: b.id,
    apa: `${b.no} · ${apa}`, alasan: o.alasan, sebelum: o.sebelum, sesudah: o.sesudah, waktu: SAAT_INI,
  });
}

export async function penggunaAktif(tx: Tx, klinikId: string): Promise<number> {
  const [{ n }] = await tx.select({ n: count() }).from(pengguna).where(and(eq(pengguna.klinikId, klinikId), eq(pengguna.aktif, true)));
  return n;
}

/** Kolom jejak untuk UPDATE: siapa, kapan, dan naik satu versi. */
export const jejakUbah = (t: { version: AnyColumn }, penggunaId: string | null) =>
  ({ updatedBy: penggunaId, updatedAt: sql`now()`, version: sql`${t.version} + 1` });
