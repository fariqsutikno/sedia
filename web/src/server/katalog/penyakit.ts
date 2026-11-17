import { and, eq, gte, inArray } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { kunjungan } from "../../db/schema/pasien";
import { penyakit, penyakitPaket } from "../../db/schema/penyakit";
import { KODE_PENYAKIT, PAKET_OBAT, type AcuanPenyakit, type KodePenyakit } from "../../lib/acuanPemeriksaan";

type Conn = Tx | typeof db;
const HARI_DASAR = 90;
const BULAN_HARI = 30;
const MS_HARI = 86_400_000;

/** Isi awal klinik baru: 20 penyakit baku dan paketnya (obat dicari menurut nama di katalog klinik itu; yang tidak ada dilewati). */
export async function isiPenyakitBawaan(tx: Tx, klinikId: string): Promise<void> {
  const [ada] = await tx.select({ id: penyakit.id }).from(penyakit).where(eq(penyakit.klinikId, klinikId)).limit(1);
  if (ada) return;
  const baru = await tx.insert(penyakit).values(KODE_PENYAKIT.map((k) => ({ klinikId, kode: k.kode, nama: k.nama, medis: k.medis, pemicu: k.pemicu }))).returning({ id: penyakit.id, kode: penyakit.kode });
  const obatKlinik = await tx.select({ id: obat.id, nama: obat.nama }).from(obat).where(eq(obat.klinikId, klinikId));
  const baris = baru.flatMap((p) => (PAKET_OBAT[p.kode] ?? []).flatMap((x) => {
    const o = obatKlinik.find((y) => y.nama === x.nama);
    return o ? [{ klinikId, penyakitId: p.id, obatId: o.id, jumlah: x.jumlah }] : [];
  }));
  if (baris.length) await tx.insert(penyakitPaket).values(baris);
}

/** Kunjungan selesai rata-rata per bulan menurut kode utama, dari 90 hari terakhir. */
export async function kunjunganPerBulan(conn: Conn, klinikId: string, sekarang: Date): Promise<Map<string, number>> {
  const dasar = new Date(sekarang.getTime() - HARI_DASAR * MS_HARI);
  const rows = await conn.select({ kode: kunjungan.kodePenyakit }).from(kunjungan).where(and(eq(kunjungan.klinikId, klinikId), eq(kunjungan.status, "selesai"), gte(kunjungan.mulai, dasar)));
  const hitung = new Map<string, number>();
  for (const r of rows) { const k = r.kode?.[0]; if (k) hitung.set(k, (hitung.get(k) ?? 0) + 1); }
  const bulan = HARI_DASAR / BULAN_HARI;
  return new Map([...hitung].map(([k, n]) => [k, Math.round(n / bulan)]));
}

export type PenyakitKlinik = {
  id: string; kode: string; nama: string; medis: string; pemicu: string; aktif: boolean; perBulan: number;
  paket: { obatId: string; nama: string; satuan: string; golongan: "bebas" | "bebas_terbatas" | "keras"; jumlah: number; obatAktif: boolean }[];
};

/** Semua penyakit klinik (aktif dan arsip) dengan paketnya, kunjungan terbanyak dulu. */
export async function bacaPenyakitKlinik(conn: Conn, klinikId: string, sekarang: Date): Promise<PenyakitKlinik[]> {
  const [rows, paket, perBulan] = await Promise.all([
    conn.select().from(penyakit).where(eq(penyakit.klinikId, klinikId)),
    conn.select({ penyakitId: penyakitPaket.penyakitId, obatId: obat.id, nama: obat.nama, satuan: obat.satuanJual, golongan: obat.golonganObat, jumlah: penyakitPaket.jumlah, obatAktif: obat.aktif })
      .from(penyakitPaket).innerJoin(obat, eq(obat.id, penyakitPaket.obatId)).where(eq(penyakitPaket.klinikId, klinikId)).orderBy(obat.nama),
    kunjunganPerBulan(conn, klinikId, sekarang),
  ]);
  return rows.map((p) => ({
    id: p.id, kode: p.kode, nama: p.nama, medis: p.medis, pemicu: p.pemicu, aktif: p.aktif, perBulan: perBulan.get(p.kode) ?? 0,
    paket: paket.filter((x) => x.penyakitId === p.id).map((x) => ({ obatId: x.obatId, nama: x.nama, satuan: x.satuan, golongan: x.golongan, jumlah: x.jumlah, obatAktif: x.obatAktif })),
  })).sort((a, b) => b.perBulan - a.perBulan || a.nama.localeCompare(b.nama, "id"));
}

/** Acuan untuk Pemeriksaan: ubin hanya penyakit aktif; paket hanya obat aktif dan bukan keras (aturan "tidak pernah disarankan"). */
export async function bacaAcuanPenyakit(conn: Conn, klinikId: string, sekarang: Date): Promise<AcuanPenyakit> {
  const semua = await bacaPenyakitKlinik(conn, klinikId, sekarang);
  const aktif = semua.filter((p) => p.aktif);
  return {
    penyakit: aktif.map((p): KodePenyakit => ({ kode: p.kode, nama: p.nama, medis: p.medis, pemicu: p.pemicu, perBulan: p.perBulan })),
    nama: Object.fromEntries(semua.map((p) => [p.kode, p.nama])),
    paket: Object.fromEntries(aktif.map((p) => [p.kode, p.paket.filter((x) => x.obatAktif && x.golongan !== "keras").map((x) => ({ nama: x.nama, jumlah: x.jumlah }))])),
  };
}

/** Kode yang boleh dipilih di kunjungan baru (penyakit aktif). */
export async function kodeAktif(conn: Conn, klinikId: string): Promise<Set<string>> {
  const rows = await conn.select({ kode: penyakit.kode }).from(penyakit).where(and(eq(penyakit.klinikId, klinikId), eq(penyakit.aktif, true)));
  return new Set(rows.map((r) => r.kode));
}

/** Nama penyakit menurut kode, termasuk yang diarsipkan; untuk surat dan laporan. */
export async function namaPenyakit(conn: Conn, klinikId: string, kode: readonly string[]): Promise<Map<string, string>> {
  if (!kode.length) return new Map();
  const rows = await conn.select({ kode: penyakit.kode, nama: penyakit.nama }).from(penyakit).where(and(eq(penyakit.klinikId, klinikId), inArray(penyakit.kode, [...kode])));
  return new Map(rows.map((r) => [r.kode, r.nama]));
}
