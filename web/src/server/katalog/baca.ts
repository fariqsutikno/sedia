import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { berkasBelanja, nota } from "../../db/schema/belanja";
import { obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { katalogPemasok, pemasok } from "../../db/schema/pengadaan";
import { kunjungan } from "../../db/schema/pasien";
import { KODE_PENYAKIT, PAKET_OBAT, PENGGANTI_FUNGSI } from "../../lib/acuanPemeriksaan";
import { hargaTerakhirPerObat } from "../belanja/harga";
import { bacaStokObat, isiObat, type StokObat } from "../stok/baca";

type Conn = Tx | typeof db;
const HARI_DASAR = 90;
const BULAN_HARI = 30;
const MS_HARI = 86_400_000;

export type KartuObat = { id: string; nama: string; isi: string; golongan: "bebas" | "bebas_terbatas" | "keras"; satuan: string; stok: number; harga: number | null; aktif: boolean };
export type KartuPemasok = { id: string; nama: string; jenis: string; alamat: string | null; lamaKirim: number | null; nObat: number; aktif: boolean };
export type KartuPenyakit = { kode: string; nama: string; medis: string; perBulan: number; paket: string[] };
export type Perubahan = { waktu: Date; oleh: string | null; apa: string };

/** Semua obat (aktif dan arsip) dengan stok hidup dan harga terakhir. */
export async function daftarObatKatalog(conn: Conn, klinikId: string, sekarang: Date): Promise<KartuObat[]> {
  const [rows, stok, harga] = await Promise.all([
    conn.select().from(obat).where(eq(obat.klinikId, klinikId)).orderBy(obat.nama), bacaStokObat(klinikId, sekarang, conn), hargaTerakhirPerObat(conn, klinikId),
  ]);
  const stokPeta = new Map(stok.map((s) => [s.obatId, s.stok]));
  return rows.map((o) => ({ id: o.id, nama: o.nama, isi: isiObat(o), golongan: o.golonganObat, satuan: o.satuanJual, stok: stokPeta.get(o.id) ?? 0, harga: harga.get(o.id) ?? o.hargaBeliAcuan ?? null, aktif: o.aktif }));
}

export async function daftarPemasokKatalog(conn: Conn, klinikId: string): Promise<KartuPemasok[]> {
  const [rows, langganan] = await Promise.all([
    conn.select().from(pemasok).where(eq(pemasok.klinikId, klinikId)).orderBy(pemasok.nama),
    conn.select({ pemasokId: katalogPemasok.pemasokId, n: sql<number>`count(*)::int` }).from(katalogPemasok).where(eq(katalogPemasok.klinikId, klinikId)).groupBy(katalogPemasok.pemasokId),
  ]);
  return rows.map((p) => ({ id: p.id, nama: p.nama, jenis: p.jenis, alamat: p.alamat, lamaKirim: p.lamaKirimHari, nObat: langganan.find((l) => l.pemasokId === p.id)?.n ?? 0, aktif: p.aktif }));
}

/** Penyakit baku (kode, nama, paket saran) dengan kunjungan rata-rata per bulan dari 90 hari terakhir. */
export async function daftarPenyakit(conn: Conn, klinikId: string, sekarang: Date): Promise<KartuPenyakit[]> {
  const dasar = new Date(sekarang.getTime() - HARI_DASAR * MS_HARI);
  const rows = await conn.select({ kode: kunjungan.kodePenyakit }).from(kunjungan).where(and(eq(kunjungan.klinikId, klinikId), eq(kunjungan.status, "selesai"), gte(kunjungan.mulai, dasar)));
  const hitung = new Map<string, number>();
  for (const r of rows) { const k = r.kode?.[0]; if (k) hitung.set(k, (hitung.get(k) ?? 0) + 1); }
  const bulan = HARI_DASAR / BULAN_HARI;
  return KODE_PENYAKIT.map((k) => ({ kode: k.kode, nama: k.nama, medis: k.medis, perBulan: Math.round((hitung.get(k.kode) ?? 0) / bulan), paket: (PAKET_OBAT[k.kode] ?? []).map((p) => `${p.nama} ${p.jumlah}`) }))
    .sort((a, b) => b.perBulan - a.perBulan);
}

async function riwayat(conn: Conn, klinikId: string, jenis: string, id: string): Promise<Perubahan[]> {
  const rows = await conn.select({ a: catatanAktivitas, oleh: pengguna.namaPendek, lengkap: pengguna.nama }).from(catatanAktivitas).leftJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
    .where(and(eq(catatanAktivitas.klinikId, klinikId), eq(catatanAktivitas.jenis, "Katalog"), eq(catatanAktivitas.objekJenis, jenis), eq(catatanAktivitas.objekId, id))).orderBy(desc(catatanAktivitas.waktu));
  return rows.map(({ a, oleh, lengkap }) => ({ waktu: a.waktu, oleh: oleh ?? lengkap, apa: a.apa }));
}

export type ProfilObat = {
  obat: typeof obat.$inferSelect; isi: string; stok: StokObat | null; penyakit: { kode: string; nama: string }[];
  isiSama: { id: string; nama: string }[]; pengganti: { id: string; nama: string }[];
  harga: { pemasokId: string; pemasok: string; harga: number | null; tanggal: string | null }[]; riwayat: Perubahan[];
};
export async function profilObat(conn: Conn, klinikId: string, id: string, sekarang: Date): Promise<ProfilObat | null> {
  const [o] = await conn.select().from(obat).where(and(eq(obat.id, id), eq(obat.klinikId, klinikId)));
  if (!o) return null;
  const [semua, stok, harga, rw] = await Promise.all([
    conn.select().from(obat).where(and(eq(obat.klinikId, klinikId), eq(obat.aktif, true))), bacaStokObat(klinikId, sekarang, conn),
    conn.select({ pemasokId: pemasok.id, pemasok: pemasok.nama, harga: katalogPemasok.hargaTerakhir, tanggal: katalogPemasok.fakturTerakhirTgl }).from(katalogPemasok).innerJoin(pemasok, eq(pemasok.id, katalogPemasok.pemasokId))
      .where(and(eq(katalogPemasok.klinikId, klinikId), eq(katalogPemasok.obatId, id))),
    riwayat(conn, klinikId, "obat", id),
  ]);
  const isi = isiObat(o);
  return {
    obat: o, isi, stok: stok.find((s) => s.obatId === id) ?? null,
    penyakit: KODE_PENYAKIT.filter((k) => (PAKET_OBAT[k.kode] ?? []).some((p) => p.nama === o.nama)).map((k) => ({ kode: k.kode, nama: k.nama })),
    isiSama: semua.filter((x) => x.id !== id && isi && isiObat(x) === isi).map((x) => ({ id: x.id, nama: x.nama })),
    pengganti: (PENGGANTI_FUNGSI[o.nama] ?? []).flatMap((n) => semua.filter((x) => x.nama === n).map((x) => ({ id: x.id, nama: x.nama }))),
    harga, riwayat: rw,
  };
}

export type ProfilPemasok = {
  pemasok: typeof pemasok.$inferSelect; obat: { obatId: string; nama: string; harga: number | null; termurah: boolean }[];
  belanja: { berkasId: string; no: string; tanggal: string; total: number }[]; riwayat: Perubahan[];
};
export async function profilPemasok(conn: Conn, klinikId: string, id: string): Promise<ProfilPemasok | null> {
  const [p] = await conn.select().from(pemasok).where(and(eq(pemasok.id, id), eq(pemasok.klinikId, klinikId)));
  if (!p) return null;
  const [harga, semuaHarga, belanja, rw] = await Promise.all([
    conn.select({ obatId: obat.id, nama: obat.nama, harga: katalogPemasok.hargaTerakhir }).from(katalogPemasok).innerJoin(obat, eq(obat.id, katalogPemasok.obatId)).where(and(eq(katalogPemasok.klinikId, klinikId), eq(katalogPemasok.pemasokId, id))).orderBy(obat.nama),
    conn.select({ obatId: katalogPemasok.obatId, harga: katalogPemasok.hargaTerakhir }).from(katalogPemasok).where(eq(katalogPemasok.klinikId, klinikId)),
    conn.select({ berkasId: berkasBelanja.id, no: berkasBelanja.no, tanggal: sql<string>`min(${nota.tanggal})`, total: sql<string>`sum(${nota.nilai})` }).from(nota).innerJoin(berkasBelanja, eq(berkasBelanja.id, nota.berkasId))
      .where(and(eq(nota.klinikId, klinikId), eq(nota.pemasokId, id))).groupBy(berkasBelanja.id).orderBy(desc(sql`min(${nota.tanggal})`)),
    riwayat(conn, klinikId, "pemasok", id),
  ]);
  const termurah = (obatId: string) => Math.min(...semuaHarga.filter((h) => h.obatId === obatId && h.harga).map((h) => h.harga as number));
  return {
    pemasok: p, obat: harga.map((h) => ({ obatId: h.obatId, nama: h.nama, harga: h.harga, termurah: !!h.harga && h.harga <= termurah(h.obatId) })),
    belanja: belanja.map((b) => ({ ...b, total: Number(b.total) })), riwayat: rw,
  };
}
