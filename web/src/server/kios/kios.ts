import { and, count, eq, inArray, lt } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { antrean, pasien } from "../../db/schema/pasien";
import { formatNim } from "../../lib/mahasiswi/identitas";
import { formatNomor } from "../../lib/rumus/pemeriksaan";
import { hariIni } from "../../lib/rumus/stok";
import { bacaNilai } from "../pengaturan/baca";
import { GalatSedia } from "../galat";
import type { Pelaku } from "../belanja/dasar";
import { ambilNomor, SERI_BIASA, SERI_DARURAT, SERI_WAKIL, type Antrean } from "../pemeriksaan/antrean";

type Conn = Tx | typeof db;
export const KEPERLUAN_KIOS = ["Berobat", "Kontrol", "Surat keterangan", "Darurat"] as const;
export type KeperluanKios = (typeof KEPERLUAN_KIOS)[number];
const BATAS_NIM = 12;

export type NomorTampil = { nomor: string; urutan: number; dipanggil: boolean; darurat: boolean; menunggu: number; sudahAda: boolean };

/** Jumlah yang masih menunggu hari ini (tidak termasuk yang sedang dipanggil). */
export async function jumlahMenunggu(conn: Conn, klinikId: string, sekarang: Date): Promise<number> {
  const [r] = await conn.select({ n: count() }).from(antrean).where(and(eq(antrean.klinikId, klinikId), eq(antrean.tanggal, hariIni(sekarang)), eq(antrean.status, "menunggu")));
  return r.n;
}

async function tampilkan(conn: Conn, klinikId: string, a: Antrean, sudahAda: boolean, sekarang: Date): Promise<NomorTampil> {
  const dipanggil = a.status === "dipanggil";
  const [depan] = a.status === "menunggu"
    ? await conn.select({ n: count() }).from(antrean).where(and(eq(antrean.klinikId, klinikId), eq(antrean.tanggal, a.tanggal), eq(antrean.status, "menunggu"), lt(antrean.posisi, a.posisi)))
    : [{ n: 0 }];
  return { nomor: formatNomor(a.seri, a.urut), urutan: dipanggil ? 0 : depan.n + 1, dipanggil, darurat: a.seri === SERI_DARURAT, menunggu: await jumlahMenunggu(conn, klinikId, sekarang), sudahAda };
}

export type OrangKios = { pasienId: string; nama: string; kamar: string | null; nomor: NomorTampil | null };

/**
 * Mencari mahasiswi atau pegawai aktif dari NIM (persis, setelah diformat). Nama lengkap dan kamar dikembalikan untuk
 * konfirmasi "Benar ini Anda?" (disengaja, sesuai prototipe); tidak ada data lain. NIM tidak ada dan bukan aktif sama-sama null.
 */
export async function cariUntukKios(conn: Conn, klinikId: string, nim: string, sekarang: Date): Promise<OrangKios | null> {
  const teks = nim.trim();
  if (!teks || teks.length > BATAS_NIM * 2) return null;
  const [p] = await conn.select().from(pasien).where(and(eq(pasien.klinikId, klinikId), eq(pasien.status, "aktif"), inArray(pasien.jenis, ["mahasiswi", "pegawai"]), inArray(pasien.nomorIdentitas, [...new Set([teks, formatNim(teks)])])));
  if (!p) return null;
  const [ada] = await conn.select().from(antrean).where(and(eq(antrean.klinikId, klinikId), eq(antrean.tanggal, hariIni(sekarang)), eq(antrean.pasienId, p.id), inArray(antrean.status, ["menunggu", "dipanggil", "dilewati"])));
  return { pasienId: p.id, nama: p.nama, kamar: p.kamar, nomor: ada ? await tampilkan(conn, klinikId, ada, true, sekarang) : null };
}

/** Semua id milik klinik, aktif, dan mahasiswi/pegawai (pengambil teman: mahasiswi ditegakkan ambilNomor). */
async function semuaAktifKios(conn: Conn, klinikId: string, ids: string[]): Promise<boolean> {
  const sah = await conn.select({ id: pasien.id }).from(pasien).where(and(eq(pasien.klinikId, klinikId), eq(pasien.status, "aktif"), inArray(pasien.jenis, ["mahasiswi", "pegawai"]), inArray(pasien.id, ids)));
  return sah.length === new Set(ids).size;
}

/**
 * Mengambil nomor dari kios. Darurat → seri D (di depan antrean biasa); dengan pengambil (teman) → seri W "Diwakilkan"; selain itu seri A.
 * Orang yang sudah punya nomor aktif hari ini mendapat nomornya yang lama (sudahAda).
 */
export async function ambilDiKios(tx: Tx, p: Pelaku, m: { pasienId: string; keperluan: string; pengambilId?: string }, sekarang: Date): Promise<NomorTampil> {
  if ((await bacaNilai(tx, p.klinikId)).antre.cara === "masuk") throw new GalatSedia("DATA_TIDAK_SAH"); // cara "Langsung masuk": kios tidak dipakai
  const dikenal = await semuaAktifKios(tx, p.klinikId, [m.pasienId, ...(m.pengambilId ? [m.pengambilId] : [])]);
  if (!dikenal) throw new GalatSedia("TIDAK_DITEMUKAN");
  const wakil = !!m.pengambilId;
  if (!wakil && !(KEPERLUAN_KIOS as readonly string[]).includes(m.keperluan)) throw new GalatSedia("DATA_TIDAK_SAH");
  const seri = wakil ? SERI_WAKIL : m.keperluan === "Darurat" ? SERI_DARURAT : SERI_BIASA;
  const { antrean: a, baru } = await ambilNomor(tx, p, m.pasienId, sekarang, { seri, diambilOleh: m.pengambilId, keperluan: wakil ? "Diwakilkan" : m.keperluan });
  return tampilkan(tx, p.klinikId, a, !baru, sekarang);
}
