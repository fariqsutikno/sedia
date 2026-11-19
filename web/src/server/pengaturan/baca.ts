import { and, desc, eq, like, lte } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { pengguna } from "../../db/schema/orang";
import { pengaturan, pengaturanVersi } from "../../db/schema/pengaturan";
import { TARIF_AWAL, type TarifVersi } from "../../lib/acuanBiaya";
import { namaTindakanBerlaku } from "../katalog/tindakan";
import { BAGIAN, KUNCI_BERVERSI, KUNCI_TERSIMPAN, NILAI_BAWAAN, type NilaiPengaturan } from "../../lib/pengaturan";

type Conn = Tx | typeof db;
export type VersiTampil = { nomor: number; berlakuMulai: string; apa: string; oleh: string | null };
export type Jejak = { apa: string; oleh: string | null; kapan: Date };

/** Nilai berlaku semua bagian: baris pengaturan bila ada, selain itu nilai bawaan (ukk: dari baris klinik). */
export async function bacaNilai(conn: Conn, klinikId: string): Promise<NilaiPengaturan> {
  const [rows, [k], tindakan] = await Promise.all([
    conn.select().from(pengaturan).where(eq(pengaturan.klinikId, klinikId)),
    conn.select({ nama: klinik.nama, alamat: klinik.alamat, npwp: klinik.npwp }).from(klinik).where(eq(klinik.id, klinikId)),
    namaTindakanBerlaku(conn, klinikId),
  ]);
  const hasil: NilaiPengaturan = { ...NILAI_BAWAAN, tindakan: tindakan.semua, tindakanCepat: tindakan.cepat, ukk: { ...NILAI_BAWAAN.ukk, nama: k?.nama ?? "", alamat: k?.alamat ?? "", npwp: k?.npwp ?? "" } };
  for (const r of rows) if ((KUNCI_TERSIMPAN as readonly string[]).includes(r.kunci)) (hasil as Record<string, unknown>)[r.kunci] = r.isi;
  // Nilai tersimpan sebelum ada kolom baru tidak memuatnya: lengkapi dari bawaan.
  hasil.ukk = { ...NILAI_BAWAAN.ukk, ...hasil.ukk };
  hasil.kalender = { ...NILAI_BAWAAN.kalender, ...hasil.kalender };
  hasil.wakil = { ...NILAI_BAWAAN.wakil, ...hasil.wakil };
  return hasil;
}

/**
 * Nilai satu bagian berversi seperti berlaku pada `tanggal` (YYYY-MM-DD): versi terakhir yang berlakuMulai ≤ tanggal, atau nilai bawaan bila belum ada.
 * Dipakai surat, laporan, dan LPJ supaya dokumen lama tidak berubah ketika pengaturan diubah kemudian.
 */
export async function nilaiBerlakuPada<K extends "ukk" | "kalender">(conn: Conn, klinikId: string, kunci: K, tanggal: string): Promise<NilaiPengaturan[K]> {
  const [versi] = await conn.select({ isi: pengaturanVersi.isi }).from(pengaturanVersi)
    .where(and(eq(pengaturanVersi.klinikId, klinikId), eq(pengaturanVersi.kunci, kunci), lte(pengaturanVersi.berlakuMulai, tanggal))).orderBy(desc(pengaturanVersi.nomor)).limit(1);
  return { ...NILAI_BAWAAN[kunci], ...(versi?.isi as object | undefined) } as NilaiPengaturan[K];
}

/** Riwayat versi per bagian, terbaru di atas. Versi 0 = nilai awal (tidak disimpan, ditambahkan di UI). */
export async function bacaVersi(conn: Conn, klinikId: string): Promise<Record<string, VersiTampil[]>> {
  const rows = await conn.select({ v: pengaturanVersi, oleh: pengguna.namaPendek, lengkap: pengguna.nama }).from(pengaturanVersi)
    .leftJoin(pengguna, eq(pengguna.id, pengaturanVersi.oleh)).where(eq(pengaturanVersi.klinikId, klinikId)).orderBy(desc(pengaturanVersi.nomor));
  const hasil: Record<string, VersiTampil[]> = Object.fromEntries(KUNCI_BERVERSI.map((k) => [k, []]));
  for (const { v, oleh, lengkap } of rows) hasil[v.kunci]?.push({ nomor: v.nomor, berlakuMulai: v.berlakuMulai, apa: v.apa, oleh: oleh ?? lengkap });
  return hasil;
}

/** Perubahan terakhir tiap bagian dari Catatan aktivitas (jenis Pengaturan, objek `pengaturan:<bagian>`). */
export async function bacaJejak(conn: Conn, klinikId: string): Promise<Record<string, Jejak>> {
  const rows = await conn.select({ a: catatanAktivitas, oleh: pengguna.namaPendek, lengkap: pengguna.nama }).from(catatanAktivitas)
    .leftJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
    .where(and(eq(catatanAktivitas.klinikId, klinikId), eq(catatanAktivitas.jenis, "Pengaturan"), like(catatanAktivitas.objekJenis, "pengaturan:%"))).orderBy(desc(catatanAktivitas.waktu));
  const hasil: Record<string, Jejak> = {};
  for (const { a, oleh, lengkap } of rows) {
    const id = a.objekJenis.slice("pengaturan:".length);
    if (BAGIAN.some((b) => b.id === id) && !hasil[id]) hasil[id] = { apa: a.apa, oleh: oleh ?? lengkap, kapan: a.waktu };
  }
  return hasil;
}

/**
 * Tarif berversi: versi BHP dan versi jasa digabung menurut tanggal berlaku; tiap tanggal membawa nilai terakhir yang ≤ tanggal itu
 * dari masing-masing bagian. Dasar = TARIF_AWAL. Kunjungan lama tetap memakai versi yang berlaku pada tanggalnya (biaya.md B4).
 */
export async function daftarTarif(conn: Conn, klinikId: string): Promise<TarifVersi[]> {
  const rows = await conn.select().from(pengaturanVersi).where(and(eq(pengaturanVersi.klinikId, klinikId))).orderBy(pengaturanVersi.nomor);
  const bhp = rows.filter((r) => r.kunci === "bhp");
  const jasa = rows.filter((r) => r.kunci === "jasa");
  const tanggal = [...new Set([...bhp, ...jasa].map((r) => r.berlakuMulai))].sort();
  const terakhir = <T extends { berlakuMulai: string }>(daftar: T[], t: string): T | undefined => daftar.filter((r) => r.berlakuMulai <= t).at(-1);
  return [TARIF_AWAL, ...tanggal.map((t): TarifVersi => {
    const b = terakhir(bhp, t)?.isi as Record<string, number> | undefined;
    const j = terakhir(jasa, t)?.isi as { dasar: number; tindakan: Record<string, number> } | undefined;
    return { berlakuMulai: t, bhp: b ?? TARIF_AWAL.bhp, jasaDasar: j?.dasar ?? TARIF_AWAL.jasaDasar, jasaTindakan: j?.tindakan ?? TARIF_AWAL.jasaTindakan };
  })];
}
