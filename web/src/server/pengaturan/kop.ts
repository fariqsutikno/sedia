import { randomUUID } from "node:crypto";
import type { db } from "../../db";
import { MAKS_BYTE_KOP, MAKS_MB_KOP, MIN_LEBAR_KOP_PX, rasioKopSah } from "../../lib/aturanKop";
import { cariBagian } from "../../lib/pengaturan";
import { ukuranGambar } from "../../lib/rumus/ukuranGambar";
import { GalatSedia } from "../galat";
import { bacaBerkas, simpanBerkas } from "../penyimpanan/berkas";
import { bacaNilai } from "./baca";
import { bolehMengubah, simpanBagian, type SesiPengaturan } from "./simpan";

type JenisKop = "image/png" | "image/jpeg";
const EKSTENSI: Record<JenisKop, string> = { "image/png": "png", "image/jpeg": "jpg" };
const JENIS_DARI_EKSTENSI: Record<string, JenisKop> = { png: "image/png", jpg: "image/jpeg" };
const KEPALA_PNG = "89504e47";
const KEPALA_JPEG = "ffd8ff";
const PANJANG_KEPALA = 4;
const tolak = (pesan: string) => new GalatSedia("PENGATURAN_TIDAK_SAH", { pesan });

const awalanKunci = (klinikId: string) => `kop/${klinikId}/`;
/** Kunci kop hanya sah bila milik klinik ini dan berbentuk nama acak buatan server. */
export const kunciKopMilikKlinik = (klinikId: string, kunci: string): boolean =>
  kunci.startsWith(awalanKunci(klinikId)) && /^[0-9a-f-]{36}\.(png|jpg)$/.test(kunci.slice(awalanKunci(klinikId).length));

/** Jenis dari isi berkas (tanda awal), bukan dari nama atau Content-Type kiriman. */
function jenisDariIsi(isi: Uint8Array): JenisKop | null {
  const awal = Buffer.from(isi.subarray(0, PANJANG_KEPALA)).toString("hex");
  if (awal === KEPALA_PNG) return "image/png";
  return awal.startsWith(KEPALA_JPEG) ? "image/jpeg" : null;
}

/** Mengganti kop surat: isi diperiksa (jenis, ukuran, rasio halaman), disimpan dengan nama acak, lalu dicatat sebagai versi baru Data UKK. */
export async function gantiKop(conn: typeof db, s: SesiPengaturan, isi: Uint8Array, sekarang: Date): Promise<string> {
  if (!bolehMengubah(s.izin, cariBagian("ukk")!.pemilik)) throw new GalatSedia("TIDAK_ADA_IZIN");
  if (!isi.length) throw tolak("Gambar kosong. Pilih berkasnya lagi.");
  if (isi.length > MAKS_BYTE_KOP) throw tolak(`Gambar terlalu besar (maksimal ${MAKS_MB_KOP} MB).`);
  const jenis = jenisDariIsi(isi);
  const ukuran = jenis && ukuranGambar(isi);
  if (!jenis || !ukuran) throw tolak("Berkas ini bukan gambar PNG atau JPG.");
  if (ukuran.lebar < MIN_LEBAR_KOP_PX) throw tolak(`Gambar terlalu kecil: lebar minimal ${MIN_LEBAR_KOP_PX} piksel supaya tajam saat dicetak.`);
  if (!rasioKopSah(ukuran.lebar, ukuran.tinggi)) throw tolak(`Kop harus satu halaman A4 utuh (tinggi sekitar 1,41 × lebar); gambar ini ${ukuran.lebar} × ${ukuran.tinggi} piksel.`);
  const kunci = `${awalanKunci(s.klinikId)}${randomUUID()}.${EKSTENSI[jenis]}`;
  await simpanBerkas(kunci, isi);
  await simpanBagian(conn, s, "ukk", { kop: kunci }, sekarang);
  return kunci;
}

/** Kop unggahan klinik ini; null bila belum pernah mengganti (pakai kop-stdi.png) atau berkasnya hilang. */
export async function bacaKop(conn: typeof db, klinikId: string): Promise<{ isi: Buffer; jenis: JenisKop; kunci: string } | null> {
  const { kop } = (await bacaNilai(conn, klinikId)).ukk;
  const jenis = kop && kunciKopMilikKlinik(klinikId, kop) ? JENIS_DARI_EKSTENSI[kop.slice(kop.lastIndexOf(".") + 1)] : undefined;
  const isi = jenis ? await bacaBerkas(kop) : null;
  return isi && jenis ? { isi, jenis, kunci: kop } : null;
}
