// Hitungan halaman Pemeriksaan (docs/prd-ukk/halaman/pemeriksaan.md §8). Tanpa akses data.
import { KODE_PENYAKIT, type KodePenyakit } from "../acuanPemeriksaan";

const MS_PER_MENIT = 60_000;
const MENUNGGU_MINIMAL_MENIT = 1;
/** Dipanggil sekian kali tanpa datang → Dilewati (konsep §3). */
export const PANGGIL_SEBELUM_LEWAT = 2;
const SUHU_DEMAM_C = 38;
const SUHU_RUJUK_C = 39.5;
const SISTOL_TINGGI = 140;
const DIASTOL_TINGGI = 90;
const SISTOL_RENDAH = 90;
const KATA_KELUHAN_MINIMAL = 2; // panjang harus lebih dari ini

export const formatNomor = (seri: string, urut: number): string => `${seri}-${String(urut).padStart(2, "0")}`;
/** Nomor besar di kartu Antrean memakai angkanya saja. */
export const tanpaAwalan = (nomor: string): string => nomor.replace(/^[A-Z]-/, "");

/** Menit menunggu sejak jam daftar, paling sedikit 1. */
export const menitMenunggu = (jamDaftar: Date, sekarang: Date): number =>
  Math.max(MENUNGGU_MINIMAL_MENIT, Math.floor((sekarang.getTime() - jamDaftar.getTime()) / MS_PER_MENIT));

export type Vital = { suhu?: string; tensi?: string; nadi?: string; napas?: string; spo2?: string; gds?: string; bb?: string; nyeri?: string };

/** §8.7: kalimat peringatan dari suhu dan tensi saja; isian lain tanpa ambang. */
export function peringatanVital(v: Vital): string[] {
  const out: string[] = [];
  const suhu = parseFloat((v.suhu ?? "").replace(",", "."));
  if (suhu >= SUHU_DEMAM_C) out.push(`Suhu ${v.suhu}°C: demam${suhu >= SUHU_RUJUK_C ? ", pertimbangkan rujuk" : ""}`);
  const [sistol, diastol] = (v.tensi ?? "").split("/").map((x) => parseInt(x, 10));
  if (sistol >= SISTOL_TINGGI || diastol >= DIASTOL_TINGGI) out.push(`Tensi ${v.tensi}: tinggi`);
  else if (sistol < SISTOL_RENDAH) out.push(`Tensi ${v.tensi}: rendah`);
  return out;
}

const kataKeluhan = (keluhan: string): string[] =>
  keluhan.toLowerCase().split(/[^a-z]+/).filter((k) => k.length > KATA_KELUHAN_MINIMAL);

/** §8.4: banyaknya kata keluhan yang menjadi bagian dari kata pemicu + nama kode. */
export const skorKode = (keluhan: string, k: KodePenyakit): number => {
  const sasaran = `${k.pemicu} ${k.nama.toLowerCase()}`;
  return kataKeluhan(keluhan).filter((w) => sasaran.includes(w)).length;
};

/** Urut ubin: skor turun, lalu kunjungan per bulan turun. Penyaring cocok pada kode, nama, nama medis, atau kata pemicu. */
export function urutkanKode(keluhan: string, saring = ""): { kode: KodePenyakit; skor: number }[] {
  const s = saring.trim().toLowerCase();
  return KODE_PENYAKIT
    .filter((k) => !s || `${k.kode} ${k.nama} ${k.medis} ${k.pemicu}`.toLowerCase().includes(s))
    .map((kode) => ({ kode, skor: skorKode(keluhan, kode) }))
    .sort((a, b) => b.skor - a.skor || b.kode.perBulan - a.kode.perBulan);
}

/** Chip cepat: kata ditambah dengan koma di antara. */
export const tambahKata = (keluhan: string, kata: string): string => (keluhan.trim() ? `${keluhan.trimEnd()}, ${kata}` : kata);

/** Alergi pertama yang termuat (tanpa beda huruf) di nama obat; null bila tidak ada. */
export const alergiKena = (alergi: readonly string[], namaObat: string): string | null =>
  alergi.find((a) => a.trim() && namaObat.toLowerCase().includes(a.trim().toLowerCase())) ?? null;
