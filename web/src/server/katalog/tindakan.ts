import { and, asc, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { pengaturan } from "../../db/schema/pengaturan";
import { tindakan } from "../../db/schema/tindakan";
import { TINDAKAN_BAKU } from "../../lib/acuanPemeriksaan";
import { awalTindakan, namaAktif, namaTombolCepat, URUTAN_AWAL, type BolehOleh, type KategoriTindakan, type TindakanKlinik } from "../../lib/tindakan";

type Conn = Tx | typeof db;
const KUNCI_PILIHAN_LAMA = "tindakan";

/** Semua tindakan klinik (aktif dan arsip), menurut urutan lalu nama. Satu-satunya fungsi baca daftar tindakan. */
export async function daftarTindakan(conn: Conn, klinikId: string): Promise<TindakanKlinik[]> {
  const rows = await conn.select().from(tindakan).where(eq(tindakan.klinikId, klinikId)).orderBy(asc(tindakan.urutan), asc(tindakan.nama));
  return rows.map((r) => ({ id: r.id, nama: r.nama, icd9: r.icd9, kategori: r.kategori as KategoriTindakan, bolehOleh: r.bolehOleh as BolehOleh, perluVital: r.perluVital, tombolCepat: r.tombolCepat, urutan: r.urutan, aktif: r.aktif }));
}

/** Daftar pilihan teks lama (Pengaturan › Pilihan tindakan, sebelum pindah ke Katalog); daftar baku bila belum pernah diubah. */
async function namaTindakanLama(conn: Conn, klinikId: string): Promise<string[]> {
  const [baris] = await conn.select({ isi: pengaturan.isi }).from(pengaturan).where(and(eq(pengaturan.klinikId, klinikId), eq(pengaturan.kunci, KUNCI_PILIHAN_LAMA)));
  return Array.isArray(baris?.isi) ? (baris.isi as string[]) : [...TINDAKAN_BAKU];
}

/**
 * Nama yang berlaku untuk Pemeriksaan (tombol cepat) dan tabel tarif Pengaturan (semua yang aktif).
 * Keputusan: klinik yang belum punya satu baris pun di tabel (belum diisi) jatuh ke pilihan teks lama, supaya tak ada klinik yang kehilangan daftar.
 */
export async function namaTindakanBerlaku(conn: Conn, klinikId: string): Promise<{ semua: string[]; cepat: string[] }> {
  const daftar = await daftarTindakan(conn, klinikId);
  if (daftar.length) return { semua: namaAktif(daftar), cepat: namaTombolCepat(daftar) };
  const lama = await namaTindakanLama(conn, klinikId);
  return { semua: lama, cepat: lama };
}

/** Isi awal klinik yang tabelnya masih kosong dari pilihan teks lama (sama dengan migrasi 0025). Tidak melakukan apa pun bila sudah ada isi. */
export async function isiTindakanBawaan(tx: Tx, klinikId: string): Promise<void> {
  const [ada] = await tx.select({ id: tindakan.id }).from(tindakan).where(eq(tindakan.klinikId, klinikId)).limit(1);
  if (ada) return;
  const nama = await namaTindakanLama(tx, klinikId);
  if (!nama.length) return;
  await tx.insert(tindakan).values(nama.map((n, i) => ({ klinikId, nama: n, ...awalTindakan(n), bolehOleh: "perawat_dokter", urutan: URUTAN_AWAL + i })));
}
