// Hitungan Laporan (docs/prd-ukk/halaman/laporan.md §8). Tanpa akses data. Bulan 1-12.
import { bulanPenuh, bulanPendek, tambahHari } from "../tanggal";
import { awalBulan, awalBulanBerikut, type BulanKalender, type TahunAnggaran } from "./periode";

const BULAN_PER_TRIWULAN = 3;
const PERSEN = 100;
const NOMOR_DOKUMEN = { kunjungan: "01", obat: "02", tanya: "03" } as const;
export type JenisPeriode = "bulan" | "triwulan" | "tahun";
export const JENIS_PERIODE: readonly JenisPeriode[] = ["bulan", "triwulan", "tahun"];
/** `posisi` = urutan bulan-bulannya di tahun anggaran `ta` (mulai 1); `akhir` = bulan kalender terakhirnya. */
export type Periode = { jenis: JenisPeriode; ta: TahunAnggaran; indeks: number; nama: string; posisi: number[]; akhir: BulanKalender; dari: string; sampai: string };

const DUA = (n: number) => String(n).padStart(2, "0");
const ROMAWI = ["I", "II", "III", "IV"];
const jumlahTriwulan = (jumlahBulan: number) => Math.ceil(jumlahBulan / BULAN_PER_TRIWULAN);

/**
 * Periode `indeks` (bulan: urutan bulan, triwulan 1-4, tahun: abaikan) di tahun anggaran `ta`; bulan di urutan sesudah `batas` tidak ikut
 * (`berjalan`: `ta` adalah tahun anggaran berjalan dan `batas` bulan berjalannya, untuk label).
 */
export function bentukPeriode(jenis: JenisPeriode, ta: TahunAnggaran, indeks: number, batas: number, berjalan: boolean): Periode {
  const kandidat = jenis === "bulan" ? [indeks] : jenis === "triwulan" ? Array.from({ length: BULAN_PER_TRIWULAN }, (_, i) => (indeks - 1) * BULAN_PER_TRIWULAN + 1 + i) : ta.bulan.map((_, i) => i + 1);
  const posisi = kandidat.filter((p) => p <= batas && p <= ta.bulan.length);
  const awal = posisi[0] ?? 1;
  const akhirUrut = posisi.at(-1) ?? 1;
  const [bulanAwal, akhir] = [ta.bulan[awal - 1], ta.bulan[akhirUrut - 1]];
  const sedangBerjalan = berjalan && akhirUrut === batas;
  const nama = jenis === "bulan" ? `${bulanPenuh(bulanAwal.bulan)} ${bulanAwal.tahun}${sedangBerjalan ? " (berjalan)" : ""}`
    : jenis === "triwulan" ? `Triwulan ${ROMAWI[indeks - 1]} (${bulanPendek(bulanAwal.bulan)}–${bulanPendek(akhir.bulan)})${sedangBerjalan ? ", berjalan" : ""}`
    : `${ta.nama} (${bulanPendek(ta.bulan[0].bulan)}–${bulanPendek(akhir.bulan)})`;
  return { jenis, ta, indeks, nama, posisi, akhir, dari: awalBulan(bulanAwal.tahun, bulanAwal.bulan), sampai: tambahHari(awalBulanBerikut(akhir.tahun, akhir.bulan), -1) };
}

/** Pilihan periode sebuah jenis untuk tahun anggaran berjalan (bulan: sampai bulan berjalan `urut`; triwulan: yang sudah dimulai). */
export function daftarPeriode(jenis: JenisPeriode, ta: TahunAnggaran, urut: number): Periode[] {
  const jumlah = jenis === "bulan" ? urut : jenis === "triwulan" ? jumlahTriwulan(urut) : 1;
  return Array.from({ length: jumlah }, (_, i) => bentukPeriode(jenis, ta, i + 1, urut, true));
}

/** Pembanding: tahun → bulan yang sama di tahun anggaran sebelumnya (`sebelum`); bulan/triwulan → periode sebelumnya (melewati awal tahun anggaran ke `sebelum`). */
export function pembandingOtomatis(p: Periode, sebelum: TahunAnggaran): Periode {
  const penuh = (ta: TahunAnggaran) => ta.bulan.length;
  if (p.jenis === "tahun") return bentukPeriode("tahun", sebelum, 1, p.posisi.at(-1) ?? 1, false);
  const awalSebelum = p.indeks - 1;
  if (awalSebelum >= 1) return bentukPeriode(p.jenis, p.ta, awalSebelum, penuh(p.ta), false);
  return bentukPeriode(p.jenis, sebelum, p.jenis === "bulan" ? penuh(sebelum) : jumlahTriwulan(penuh(sebelum)), penuh(sebelum), false);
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

/** `arti` = penjelasan bagi pemetaan pertanyaan oleh model (AI-7); periode dipilih di layar, bukan dari pertanyaan. */
export const TEMPLAT = [
  { kunci: "penyakit", judul: "10 besar penyakit", arti: "penyakit atau diagnosis yang paling banyak ditemui, 10 besar ICD" },
  { kunci: "obat", judul: "Obat paling banyak keluar", arti: "obat yang paling banyak dipakai atau keluar, jumlah dan nilainya" },
  { kunci: "surat", judul: "Surat istirahat dan rujukan", arti: "jumlah surat istirahat, rujukan, dan kunjungan yang diwakilkan" },
  { kunci: "tren", judul: "Kunjungan per bulan dibanding tahun lalu", arti: "jumlah kunjungan tiap bulan dan perbandingannya dengan tahun lalu" },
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
