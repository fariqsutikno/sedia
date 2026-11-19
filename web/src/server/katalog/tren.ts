import { and, asc, desc, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { aggKunjunganMingguan, perkiraan } from "../../db/schema/ai";
import { kelompokPenyakit } from "../../db/schema/obat";
import { persenTren } from "../../lib/rumus/tren";

type Conn = Tx | typeof db;
const MINGGU_NYATA = 4;

/** Tren per kode penyakit (persen), dari keluaran Perkiraan per kelompok: tebakan 4 pekan ke depan vs 4 pekan terakhir nyata. Kode di luar kelompok layar tidak punya tren. */
export async function trenPerKode(conn: Conn, klinikId: string, kode: string[]): Promise<Record<string, number>> {
  const kelompok = await conn.select({ id: kelompokPenyakit.id, prefiks: kelompokPenyakit.kodeIcd10Prefixes }).from(kelompokPenyakit)
    .where(and(eq(kelompokPenyakit.klinikId, klinikId), eq(kelompokPenyakit.aktif, true))).orderBy(asc(kelompokPenyakit.urutan));
  const [nyata, depan] = await Promise.all([
    conn.select({ kelompokId: aggKunjunganMingguan.kelompokId, jumlah: aggKunjunganMingguan.jumlah }).from(aggKunjunganMingguan)
      .where(eq(aggKunjunganMingguan.klinikId, klinikId)).orderBy(desc(aggKunjunganMingguan.minggu)),
    conn.select({ kelompokId: perkiraan.kelompokId, angka: perkiraan.angka }).from(perkiraan).where(eq(perkiraan.klinikId, klinikId)),
  ]);
  const persenKelompok = new Map<string, number>();
  for (const k of kelompok) {
    const n = nyata.filter((r) => r.kelompokId === k.id).slice(0, MINGGU_NYATA);
    const d = depan.filter((r) => r.kelompokId === k.id);
    if (n.length < MINGGU_NYATA || n.some((r) => r.jumlah === null) || !d.length) continue;
    const p = persenTren(n.reduce((s, r) => s + (r.jumlah ?? 0), 0), d.reduce((s, r) => s + Number(r.angka), 0));
    if (p !== null) persenKelompok.set(k.id, p);
  }
  const hasil: Record<string, number> = {};
  for (const c of kode) {
    const k = kelompok.find((x) => x.prefiks.some((p) => c.startsWith(p)));
    const p = k && persenKelompok.get(k.id);
    if (p !== undefined) hasil[c] = p;
  }
  return hasil;
}
