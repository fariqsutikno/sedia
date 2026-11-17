// Hitungan Laporan (docs/prd-ukk/halaman/laporan.md §8). Tanpa akses data. Bulan 1-12.
import { bulanPenuh, bulanPendek } from "../tanggal";

const BULAN_PER_TAHUN = 12;
const BULAN_PER_TRIWULAN = 3;
const PERSEN = 100;
const NOMOR_DOKUMEN = { kunjungan: "01", obat: "02", tanya: "03" } as const;
export type JenisPeriode = "bulan" | "triwulan" | "tahun";
export const JENIS_PERIODE: readonly JenisPeriode[] = ["bulan", "triwulan", "tahun"];
export type Periode = { jenis: JenisPeriode; tahun: number; indeks: number; nama: string; bulan: number[]; dari: string; sampai: string };

const DUA = (n: number) => String(n).padStart(2, "0");
const hariAkhirBulan = (tahun: number, bulan: number) => new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
const ROMAWI = ["I", "II", "III", "IV"];

/** Periode `indeks` (bulan 1-12, triwulan 1-4, tahun: abaikan) di tahun itu; bulan sesudah `batas` (bulan berjalan, bila tahun berjalan) tidak ikut. */
export function bentukPeriode(jenis: JenisPeriode, tahun: number, indeks: number, batas: number, tahunIni: number): Periode {
  const maks = tahun === tahunIni ? batas : BULAN_PER_TAHUN;
  const kandidat = jenis === "bulan" ? [indeks] : jenis === "triwulan" ? Array.from({ length: BULAN_PER_TRIWULAN }, (_, i) => (indeks - 1) * BULAN_PER_TRIWULAN + 1 + i) : Array.from({ length: BULAN_PER_TAHUN }, (_, i) => i + 1);
  const bulan = kandidat.filter((b) => b <= maks);
  const awal = bulan[0] ?? 1;
  const akhir = bulan.at(-1) ?? 1;
  const berjalan = tahun === tahunIni && akhir === batas;
  const nama = jenis === "bulan" ? `${bulanPenuh(indeks)} ${tahun}${berjalan ? " (berjalan)" : ""}`
    : jenis === "triwulan" ? `Triwulan ${ROMAWI[indeks - 1]} (${bulanPendek(awal)}–${bulanPendek(akhir)})${berjalan ? ", berjalan" : ""}`
    : `${tahun} (${bulanPendek(1)}–${bulanPendek(akhir)})`;
  return { jenis, tahun, indeks, nama, bulan, dari: `${tahun}-${DUA(awal)}-01`, sampai: `${tahun}-${DUA(akhir)}-${DUA(hariAkhirBulan(tahun, akhir))}` };
}

/** Pilihan periode sebuah jenis untuk tahun berjalan (bulan: sampai bulan berjalan; triwulan: yang sudah dimulai). */
export function daftarPeriode(jenis: JenisPeriode, tahun: number, batas: number): Periode[] {
  const jumlah = jenis === "bulan" ? batas : jenis === "triwulan" ? Math.ceil(batas / BULAN_PER_TRIWULAN) : 1;
  return Array.from({ length: jumlah }, (_, i) => bentukPeriode(jenis, tahun, i + 1, batas, tahun));
}

/** Pembanding: tahun → bulan yang sama tahun lalu; bulan/triwulan → periode sebelumnya (melewati Januari ke tahun lalu). */
export function pembandingOtomatis(p: Periode, batas: number): Periode {
  if (p.jenis === "tahun") return { ...bentukPeriode("tahun", p.tahun - 1, 1, batas, p.tahun), nama: `${p.tahun - 1} (${bulanPendek(1)}–${bulanPendek(p.bulan.at(-1) ?? 1)})`, bulan: p.bulan, dari: `${p.tahun - 1}-01-01`, sampai: `${p.tahun - 1}-${DUA(p.bulan.at(-1) ?? 1)}-${DUA(hariAkhirBulan(p.tahun - 1, p.bulan.at(-1) ?? 1))}` };
  const sebelum = p.indeks - 1;
  if (sebelum >= 1) return bentukPeriode(p.jenis, p.tahun, sebelum, BULAN_PER_TAHUN, p.tahun);
  return bentukPeriode(p.jenis, p.tahun - 1, p.jenis === "bulan" ? BULAN_PER_TAHUN : BULAN_PER_TAHUN / BULAN_PER_TRIWULAN, BULAN_PER_TAHUN, p.tahun);
}

/** Kalimat perbandingan (§8.1): "naik 13% dari", "turun 5% dari", "sama dengan"; null bila pembanding 0 (tak bisa dibandingkan). */
export function bedaTeks(a: number, b: number): string | null {
  if (b <= 0) return null;
  const d = Math.round((a / b - 1) * PERSEN);
  return d === 0 ? "sama dengan" : d > 0 ? `naik ${d}% dari` : `turun ${-d}% dari`;
}
/** Selisih bertanda untuk kotak angka. */
export function selisih(a: number, b: number): { teks: string; arah: "naik" | "turun" | "tetap" } {
  const d = a - b;
  return d === 0 ? { teks: "tetap", arah: "tetap" } : { teks: `${d > 0 ? "+" : ""}${d.toLocaleString("id-ID")}`, arah: d > 0 ? "naik" : "turun" };
}

export type RekapKunjungan = { n: number; istirahat: number; hariIstirahat: number; rujuk: number; diwakilkan: number; penyakit: { kode: string; kasus: number }[] };
export type BarisKunjungan = { kode: string | null; hasil: string | null; hariSurat: number | null; diwakilkan: boolean };
export function rekapKunjungan(baris: readonly BarisKunjungan[]): RekapKunjungan {
  const peta = new Map<string, number>();
  for (const b of baris) if (b.kode) peta.set(b.kode, (peta.get(b.kode) ?? 0) + 1);
  return {
    n: baris.length, istirahat: baris.filter((b) => b.hasil === "istirahat").length, hariIstirahat: baris.filter((b) => b.hasil === "istirahat").reduce((s, b) => s + (b.hariSurat ?? 0), 0),
    rujuk: baris.filter((b) => b.hasil === "rujuk").length, diwakilkan: baris.filter((b) => b.diwakilkan).length,
    penyakit: [...peta].map(([kode, kasus]) => ({ kode, kasus })).sort((a, b) => b.kasus - a.kasus || a.kode.localeCompare(b.kode)),
  };
}
export const persenDari = (bagian: number, total: number): number => (total > 0 ? Math.round((bagian / total) * PERSEN) : 0);

/**
 * Sembunyikan kelompok kecil dari pembaca tanpa hak klinis (konsep §8): penyakit dengan kasus di bawah `minimal` digabung jadi "Lainnya".
 * Pembaca klinis menerima daftar apa adanya.
 */
export function saringKelompokKecil(penyakit: RekapKunjungan["penyakit"], minimal: number | null): RekapKunjungan["penyakit"] {
  if (minimal === null) return penyakit;
  const besar = penyakit.filter((p) => p.kasus >= minimal);
  const sisa = penyakit.filter((p) => p.kasus < minimal).reduce((s, p) => s + p.kasus, 0);
  return sisa > 0 ? [...besar, { kode: "—", kasus: sisa }] : besar;
}

export const TEMPLAT = [
  { kunci: "penyakit", judul: "10 besar penyakit" }, { kunci: "obat", judul: "Obat paling banyak keluar" },
  { kunci: "surat", judul: "Surat istirahat dan rujukan" }, { kunci: "tren", judul: "Kunjungan per bulan dibanding tahun lalu" },
] as const;
export type KunciTemplat = (typeof TEMPLAT)[number]["kunci"];
export type HasilPetakan = { kunci: KunciTemplat } | { tolak: "orang" | "tak_dikenal" };
/** §3.3: tolak pertanyaan yang menyebut kamar, nama, atau siapa; lalu kata kunci menurut urutan. */
export function petakanPertanyaan(pertanyaan: string): HasilPetakan {
  const q = pertanyaan.toLowerCase();
  if (/kamar|nama|siapa/.test(q)) return { tolak: "orang" };
  if (/penyakit|icd|sakit apa|diagnos/.test(q)) return { kunci: "penyakit" };
  if (/obat|keluar|pakai/.test(q)) return { kunci: "obat" };
  if (/surat|istirahat|rujuk|wakil/.test(q)) return { kunci: "surat" };
  if (/kunjung|bulan|tren|banding|tahun lalu/.test(q)) return { kunci: "tren" };
  return { tolak: "tak_dikenal" };
}

/** CSV untuk Excel: BOM UTF-8, titik koma, tiap sel dalam kutip ganda, kutip dalam sel digandakan.
 * Teks yang diawali = + - @ (atau tab/CR) diberi ' di depan supaya Excel tidak menjalankannya sebagai rumus (CSV injection). */
export function keCsv(kepala: readonly string[], baris: readonly (readonly (string | number)[])[]): string {
  const aman = (v: string | number) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
  const sel = (v: string | number) => `"${String(aman(v)).replace(/"/g, '""')}"`;
  return `﻿${[kepala, ...baris].map((r) => r.map(sel).join(";")).join("\r\n")}`;
}
export const nomorLaporan = (tahun: number, bulanAkhir: number, jenis: keyof typeof NOMOR_DOKUMEN): string => `LP-UKK/${tahun}/${DUA(bulanAkhir)}/${NOMOR_DOKUMEN[jenis]}`;
