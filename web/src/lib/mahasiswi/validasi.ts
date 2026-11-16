// Isian wajib mahasiswi (docs/prd-ukk/04-fitur-tambahan.md §8.1). Dipakai browser, server, dan impor: satu aturan.
import {
  DAFTAR_HUBUNGAN, GOLONGAN_DARAH, KODE_PRODI_TEKS, PRODI, adaGelar, asramaDariNama, hpSah, kamarSah, pecahNim, tanpaSapaan,
} from "./identitas";

export const NAMA_PANJANG_MIN = 3;
export const NAMA_PANJANG_MAKS = 100;
export const ANGKATAN_DIGIT = 4;
export const USIA_MIN_TAHUN = 15;
export const USIA_MAKS_TAHUN = 60;
/** Fasilitas ini hanya asrama putri, jadi jenis kelamin terisi sendiri (§8.1). */
export const JENIS_KELAMIN_FASILITAS = "p" as const;

export type InputWali = { hubungan: string; nama: string; hp: string; setujuDikabari: boolean | null };
export type InputMahasiswi = {
  nim: string; nama: string; tanggalLahir: string; tempatLahir: string; prodi: string; angkatan: number | null;
  diAsrama: boolean; asrama: string; kamar: string; alamat: string; hp: string; golonganDarah: string;
  /** null = belum dijawab; [] = "Tidak ada". */
  alergi: string[] | null; kondisiKronis: string[] | null; wali: InputWali[];
};
/** Kunci = isian (`wali.0.hp` untuk wali pertama); nilai = teks galat pendek. */
export type GalatIsian = Record<string, string>;

export type Blok = "diri" | "kesehatan" | "wali";
const ISIAN_BLOK: Record<Blok, (k: string) => boolean> = {
  diri: (k) => ["tanggalLahir", "tempatLahir", "prodi", "angkatan", "asrama", "kamar", "hp", "alamat"].includes(k),
  kesehatan: (k) => ["golonganDarah", "alergi", "kondisiKronis"].includes(k),
  wali: (k) => k === "wali" || k.startsWith("wali."),
};
/** Galat milik satu blok: data lama yang belum lengkap di blok lain tidak menghalangi perubahan ini. */
export const galatBlok = (blok: Blok, galat: GalatIsian): GalatIsian =>
  Object.fromEntries(Object.entries(galat).filter(([k]) => ISIAN_BLOK[blok](k)));

export const galatNim = (nim: string): string | undefined =>
  pecahNim(nim) ? undefined : `NIM harus berbentuk 2023.03.2532 (kode prodi ${KODE_PRODI_TEKS}).`;

export function galatNama(nama: string): string | undefined {
  const n = nama.trim();
  if (n.length < NAMA_PANJANG_MIN || n.length > NAMA_PANJANG_MAKS) return `Nama ${NAMA_PANJANG_MIN}-${NAMA_PANJANG_MAKS} huruf.`;
  if (adaGelar(n)) return "Tulis nama tanpa gelar atau sapaan.";
  if (!/^[\p{L} '-]+$/u.test(n)) return "Nama hanya huruf, spasi, apostrof, dan tanda hubung.";
}

export function umurTahun(tanggalLahir: string, hariIni: Date): number {
  const [y, m, d] = tanggalLahir.split("-").map(Number);
  const sudahUlangTahun = hariIni.getUTCMonth() + 1 > m || (hariIni.getUTCMonth() + 1 === m && hariIni.getUTCDate() >= d);
  return hariIni.getUTCFullYear() - y - (sudahUlangTahun ? 0 : 1);
}
export function galatTanggalLahir(tgl: string, hariIni: Date): string | undefined {
  const nyata = /^\d{4}-\d{2}-\d{2}$/.test(tgl) && new Date(`${tgl}T00:00:00Z`).toISOString().startsWith(tgl);
  if (!nyata) return "Isi tanggal lahir.";
  const umur = umurTahun(tgl, hariIni);
  if (umur < USIA_MIN_TAHUN || umur > USIA_MAKS_TAHUN) return `Usia harus ${USIA_MIN_TAHUN}-${USIA_MAKS_TAHUN} tahun.`;
}

export const galatHp = (hp: string): string | undefined => (hpSah(hp) ? undefined : "Nomor belum lengkap.");

export function galatAsrama(i: Pick<InputMahasiswi, "diAsrama" | "asrama" | "kamar">): { asrama?: string; kamar?: string } {
  if (!i.diAsrama) return {};
  const a = asramaDariNama(i.asrama);
  return {
    asrama: a ? undefined : "Pilih asrama.",
    kamar: !i.kamar.trim() ? "Isi nomor kamar." : a && !kamarSah(i.kamar.trim().toUpperCase(), a.huruf) ? `Kamar berbentuk ${a.huruf}-12 (huruf ${a.huruf} untuk ${a.nama}).` : undefined,
  };
}

export function galatWali(w: InputWali): { hubungan?: string; nama?: string; hp?: string; setujuDikabari?: string } {
  return {
    hubungan: DAFTAR_HUBUNGAN.includes(w.hubungan) ? undefined : "Pilih hubungan.",
    nama: tanpaSapaan(w.nama).length >= 2 ? undefined : "Isi nama wali.",
    hp: galatHp(w.hp),
    setujuDikabari: w.setujuDikabari === null ? "Pilih Ya atau Tidak." : undefined,
  };
}

/** Urutan kunci = urutan isian di form; galat pertama = isian yang difokuskan. */
export function validasiMahasiswi(i: InputMahasiswi, hariIni: Date): GalatIsian {
  const g: GalatIsian = {};
  const taruh = (k: string, pesan?: string) => { if (pesan) g[k] = pesan; };
  const nim = pecahNim(i.nim);
  taruh("nim", galatNim(i.nim));
  taruh("nama", galatNama(i.nama));
  taruh("tanggalLahir", galatTanggalLahir(i.tanggalLahir, hariIni));
  taruh("prodi", !PRODI.some((p) => p.nama === i.prodi) ? "Pilih program studi." : nim && nim.prodi.nama !== i.prodi ? "Tidak sama dengan kode prodi di NIM." : undefined);
  const tahunIni = hariIni.getUTCFullYear();
  taruh("angkatan", !Number.isInteger(i.angkatan) || String(i.angkatan).length !== ANGKATAN_DIGIT || i.angkatan! > tahunIni ? "Isi angkatan (4 angka, bukan masa depan)."
    : nim && nim.angkatan !== i.angkatan ? "Tidak sama dengan tahun di NIM." : undefined);
  const a = galatAsrama(i);
  taruh("asrama", a.asrama); taruh("kamar", a.kamar);
  taruh("hp", galatHp(i.hp));
  taruh("golonganDarah", i.golonganDarah && !(GOLONGAN_DARAH as readonly string[]).includes(i.golonganDarah) ? "Pilih golongan darah." : undefined);
  taruh("alergi", i.alergi === null ? "Pilih Tidak ada atau isi obatnya." : undefined);
  taruh("kondisiKronis", i.kondisiKronis === null ? "Pilih Tidak ada atau isi kondisinya." : undefined);
  if (!i.wali.length) g.wali = "Isi minimal satu wali.";
  i.wali.forEach((w, n) => Object.entries(galatWali(w)).forEach(([k, pesan]) => taruh(`wali.${n}.${k}`, pesan)));
  return g;
}
