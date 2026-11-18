import { and, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { pengguna } from "../../db/schema/orang";
import { jenisTulisDari, kunciJenis, MAKS_BARIS, type KunciJenis } from "../../lib/aktivitas";
import { kalimatPerubahan, rapikanTeks } from "../../lib/kalimatAktivitas";
import { ZONA_KLINIK } from "../../lib/zona";
import { catatAktivitas } from "../audit/catat";

type Conn = Tx | typeof db;
export type Saringan = { q: string; orang: string; jenis: KunciJenis | ""; dari: string; sampai: string };
export type BarisAktivitas = {
  id: string; waktu: Date; orangId: string | null; orang: string; orangLengkap: string; jenis: KunciJenis; apa: string; sebelum: string | null; sesudah: string | null; alasan: string | null;
  /** True bila isi klinis disembunyikan dari pembaca ini (hanya Perawat yang melihatnya). */
  tersembunyi: boolean;
};
const BENTUK_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TEKS_TERSEMBUNYI = "Perubahan data kesehatan";
const literal = (kata: string) => `%${kata.replace(/[\\%_]/g, "\\$&")}%`;

/**
 * Catatan aktivitas klinik, terbaru dulu. Pembaca tanpa hak isi klinis tidak pernah menerima apa, sebelum, sesudah, atau alasan
 * baris berisi klinis (dan baris itu tidak ikut pencarian isi), jadi data kesehatan tidak bocor lewat teks atau pencarian.
 */
export async function bacaAktivitas(conn: Conn, klinikId: string, lihatKlinis: boolean, s: Saringan): Promise<{ total: number; baris: BarisAktivitas[]; orang: { id: string; nama: string }[] }> {
  const lokal = sql`(${catatanAktivitas.waktu} AT TIME ZONE ${sql.raw(`'${ZONA_KLINIK}'`)})::date`;
  const cari = s.q.trim();
  const syarat = [
    eq(catatanAktivitas.klinikId, klinikId),
    s.orang === "sistem" ? isNull(catatanAktivitas.penggunaId) : UUID.test(s.orang) ? eq(catatanAktivitas.penggunaId, s.orang) : undefined,
    s.jenis ? inArray(catatanAktivitas.jenis, jenisTulisDari(s.jenis)) : undefined,
    BENTUK_TANGGAL.test(s.dari) ? sql`${lokal} >= ${s.dari}::date` : undefined,
    BENTUK_TANGGAL.test(s.sampai) ? sql`${lokal} <= ${s.sampai}::date` : undefined,
    cari ? and(
      lihatKlinis ? undefined : eq(catatanAktivitas.isiKlinis, false),
      or(sql`${catatanAktivitas.apa} ilike ${literal(cari)} escape '\\'`, sql`${catatanAktivitas.alasan} ilike ${literal(cari)} escape '\\'`,
        sql`${catatanAktivitas.sebelum}::text ilike ${literal(cari)} escape '\\'`, sql`${catatanAktivitas.sesudah}::text ilike ${literal(cari)} escape '\\'`),
    ) : undefined,
  ];
  const [rows, [{ n }], orang] = await Promise.all([
    conn.select({ a: catatanAktivitas, nama: pengguna.namaPendek, lengkap: pengguna.nama }).from(catatanAktivitas).leftJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
      .where(and(...syarat)).orderBy(desc(catatanAktivitas.waktu), desc(catatanAktivitas.createdAt)).limit(MAKS_BARIS),
    conn.select({ n: count() }).from(catatanAktivitas).where(eq(catatanAktivitas.klinikId, klinikId)),
    conn.select({ id: pengguna.id, nama: pengguna.namaPendek, lengkap: pengguna.nama }).from(pengguna).where(eq(pengguna.klinikId, klinikId)).orderBy(pengguna.nama),
  ]);
  return {
    total: n,
    orang: orang.map((o) => ({ id: o.id, nama: o.nama ?? o.lengkap })),
    baris: rows.map(({ a, nama, lengkap }) => {
      const sembunyi = a.isiKlinis && !lihatKlinis;
      // Hanya cara tampil: data tersimpan tidak diubah (catatan audit append-only).
      const ubah = sembunyi ? { sebelum: null, sesudah: null } : kalimatPerubahan(a.sebelum, a.sesudah);
      return {
        id: a.id, waktu: a.waktu, orangId: a.penggunaId, orang: a.penggunaId ? (nama ?? lengkap ?? "—") : "SEDIA", orangLengkap: lengkap ?? "SEDIA", jenis: kunciJenis(a.jenis),
        apa: sembunyi ? TEKS_TERSEMBUNYI : rapikanTeks(a.apa), ...ubah, alasan: sembunyi || !a.alasan ? null : rapikanTeks(a.alasan), tersembunyi: sembunyi,
      };
    }),
  };
}

/** Mengekspor tercatat sebagai aktivitas akses atas nama pengguna (PRD §4). */
export async function catatEkspor(tx: Tx, klinikId: string, penggunaId: string, jumlah: number): Promise<void> {
  await catatAktivitas(tx, { klinikId, penggunaId, jenis: "Ekspor data", objekJenis: "aktivitas", objekId: null, apa: "Ekspor catatan aktivitas", sesudah: `${jumlah} baris (CSV)` });
}
