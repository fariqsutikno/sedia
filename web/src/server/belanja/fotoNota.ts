import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { nota } from "../../db/schema/belanja";
import { MAKS_BYTE_FOTO, MAKS_MB_FOTO } from "../../lib/aturanFotoNota";
import { GalatSedia } from "../galat";
import { bacaBerkas, simpanBerkas } from "../penyimpanan/berkas";

type Conn = Tx | typeof db;
export { MAKS_BYTE_FOTO };

export type JenisFoto = "image/jpeg" | "image/png" | "image/webp";
const EKSTENSI: Record<JenisFoto, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const JENIS_DARI_EKSTENSI = Object.fromEntries(Object.entries(EKSTENSI).map(([j, e]) => [e, j])) as Record<string, JenisFoto>;

const tolak = (pesan: string) => new GalatSedia("BELANJA_TIDAK_SAH", { pesan });
const PANJANG_KEPALA_BERKAS = 12;

/** Jenis dari isi berkas (tanda awal), bukan dari nama atau Content-Type kiriman. */
export function jenisDariIsi(isi: Uint8Array): JenisFoto | null {
  const kepala = Buffer.from(isi.subarray(0, PANJANG_KEPALA_BERKAS));
  if (kepala.toString("hex").startsWith("ffd8ff")) return "image/jpeg";
  if (kepala.toString("hex").startsWith("89504e470d0a1a0a")) return "image/png";
  if (/^RIFF[\s\S]{4}WEBP$/.test(kepala.toString("latin1"))) return "image/webp";
  return null;
}

const awalanKunci = (klinikId: string) => `nota/${klinikId}/`;
/** Kunci foto hanya sah bila milik klinik ini; mencegah menempelkan foto klinik lain ke nota. */
export const kunciMilikKlinik = (klinikId: string, kunci: string) => kunci.startsWith(awalanKunci(klinikId)) && !kunci.includes("..") && !kunci.endsWith(".baca.json");
export const jenisDariKunci = (kunci: string): JenisFoto | null => JENIS_DARI_EKSTENSI[kunci.slice(kunci.lastIndexOf(".") + 1)] ?? null;

/** Menyimpan foto nota baru (belum menempel ke nota). Nama berkas acak; isi diperiksa. Mengembalikan kunci. */
export async function simpanFotoNota(klinikId: string, isi: Uint8Array): Promise<{ kunci: string; jenis: JenisFoto }> {
  if (!isi.length) throw tolak("Foto kosong. Ambil atau pilih fotonya lagi.");
  if (isi.length > MAKS_BYTE_FOTO) throw tolak(`Foto terlalu besar (maksimal ${MAKS_MB_FOTO} MB). Ambil ulang dengan ukuran lebih kecil.`);
  const jenis = jenisDariIsi(isi);
  if (!jenis) throw tolak("Berkas ini bukan foto JPEG, PNG, atau WebP. Ambil foto nota dengan kamera atau pilih gambar.");
  const kunci = `${awalanKunci(klinikId)}${randomUUID()}.${EKSTENSI[jenis]}`;
  await simpanBerkas(kunci, isi);
  return { kunci, jenis };
}

export type FotoTersimpan = { isi: Buffer; jenis: JenisFoto };

/** Foto yang kuncinya milik klinik ini; null bila bukan milik klinik atau berkas hilang. */
export async function bacaFotoNota(klinikId: string, kunci: string): Promise<FotoTersimpan | null> {
  const jenis = jenisDariKunci(kunci);
  if (!jenis || !kunciMilikKlinik(klinikId, kunci)) return null;
  const isi = await bacaBerkas(kunci);
  return isi && { isi, jenis };
}

/** Foto milik satu nota; klinik disaring dari sesi, jadi nota klinik lain tidak pernah terbuka. */
export async function fotoDariNota(conn: Conn, klinikId: string, notaId: string): Promise<FotoTersimpan | null> {
  const [n] = await conn.select({ kunci: nota.fotoKunci }).from(nota).where(and(eq(nota.id, notaId), eq(nota.klinikId, klinikId)));
  return n?.kunci ? bacaFotoNota(klinikId, n.kunci) : null;
}

export async function adaFotoNota(conn: Conn, klinikId: string, notaId: string): Promise<boolean> {
  const [n] = await conn.select({ kunci: nota.fotoKunci }).from(nota).where(and(eq(nota.id, notaId), eq(nota.klinikId, klinikId)));
  return !!n?.kunci;
}

const kunciHasilBaca = (kunciFoto: string) => `${kunciFoto}.baca.json`;
/** Keluaran mentah baca foto disimpan di samping fotonya, lalu dipindah ke kolom `hasil_baca` saat nota disimpan. */
export const simpanHasilBaca = (kunciFoto: string, hasil: unknown) => simpanBerkas(kunciHasilBaca(kunciFoto), Buffer.from(JSON.stringify(hasil)));
export async function bacaHasilBaca(kunciFoto: string): Promise<unknown> {
  const isi = await bacaBerkas(kunciHasilBaca(kunciFoto));
  return isi ? JSON.parse(isi.toString("utf8")) : null;
}
