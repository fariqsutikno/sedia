// Mengubah body JSON yang tidak tepercaya menjadi tipe input. Tidak memvalidasi isi: itu tugas lib/mahasiswi/validasi.
import { formatHp, formatNim, rapikanNama, tanpaSapaan } from "../../lib/mahasiswi/identitas";
import type { Blok, InputMahasiswi, InputWali } from "../../lib/mahasiswi/validasi";
import { GalatSedia } from "../galat";

const teks = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const daftarTeks = (v: unknown): string[] | null =>
  Array.isArray(v) ? [...new Set(v.map(teks).filter(Boolean))] : null; // bukan larik = belum dijawab
const objek = (v: unknown): Record<string, unknown> => {
  if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
  throw new GalatSedia("DATA_TIDAK_SAH");
};

export function masukanWali(v: unknown): InputWali[] {
  if (!Array.isArray(v)) return [];
  return v.map((w) => {
    const o = objek(w);
    return { hubungan: teks(o.hubungan), nama: tanpaSapaan(teks(o.nama)), hp: formatHp(teks(o.hp)), setujuDikabari: typeof o.setujuDikabari === "boolean" ? o.setujuDikabari : null };
  });
}

/** Isian yang tidak dikirim jadi kosong/null; yang dikirim dirapikan (NIM, nama, HP, kamar). */
export function masukanMahasiswi(v: unknown): InputMahasiswi {
  const o = objek(v);
  return {
    nim: formatNim(teks(o.nim)), nama: rapikanNama(teks(o.nama)), tanggalLahir: teks(o.tanggalLahir), tempatLahir: teks(o.tempatLahir),
    prodi: teks(o.prodi), angkatan: typeof o.angkatan === "number" ? o.angkatan : null,
    diAsrama: o.diAsrama !== false, asrama: teks(o.asrama), kamar: teks(o.kamar).toUpperCase(), alamat: teks(o.alamat), hp: formatHp(teks(o.hp)),
    golonganDarah: teks(o.golonganDarah), alergi: daftarTeks(o.alergi), kondisiKronis: daftarTeks(o.kondisiKronis), wali: masukanWali(o.wali),
  };
}

const ISIAN_BLOK: Record<Blok, (keyof InputMahasiswi)[]> = {
  diri: ["tanggalLahir", "tempatLahir", "prodi", "angkatan", "diAsrama", "asrama", "kamar", "alamat", "hp"],
  kesehatan: ["golonganDarah", "alergi", "kondisiKronis"],
  wali: ["wali"],
};

/** Hanya isian milik blok yang benar-benar dikirim; yang tidak dikirim tetap seperti di database (bukan dikosongkan). */
export function masukanBlok(blok: Blok, v: unknown): Partial<InputMahasiswi> {
  const o = objek(v);
  const penuh = masukanMahasiswi(o);
  return Object.fromEntries(ISIAN_BLOK[blok].filter((k) => k in o).map((k) => [k, penuh[k]]));
}
