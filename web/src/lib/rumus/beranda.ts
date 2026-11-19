// Hitungan Beranda (docs/prd-ukk/halaman/beranda.md §8). Tanpa akses data; jam dan tanggal dikirim pemanggil.
import { tglPendek } from "../tanggal";

const SEHARI_MS = 86_400_000;
const JAM_PAGI = 4;
const JAM_SIANG = 11;
const JAM_SORE = 15;
const JAM_MALAM = 18;
/** Menunggu lebih dari ini = bulatan kuning di kartu Antrean. */
export const BATAS_ANTRE_LAMA_MENIT = 15;
/** Batch yang kedaluwarsa dalam rentang ini masuk tugas "Pakai dulu". */
export const BATAS_ED_HARI = 60;
/** Batang anggaran kuning bila sisa di bawah ini. */
export const BATAS_SISA_RENDAH_PERSEN = 40;
const TINGGI_BATANG_MAKS_PX = 64;
const TINGGI_BATANG_MIN_PX = 4;
const PERSEN = 100;
/** Kunjungan penyakit naik sekian persen dibanding pekan lalu baru disebut di kartu ✦ (belum ditentukan pemilik, §13.8). */
export const NAIK_MINIMAL_PERSEN = 20;
/** Pekan lalu paling sedikit sekian kunjungan supaya persen naik berarti. */
export const DASAR_NAIK_MINIMAL = 3;
export const JAM_PUNCAK_LEBAR = 3;

/** Salam menurut jam klinik (§13.2: pagi/siang/sore/malam). */
export function sapaanWaktu(jam: number): string {
  if (jam >= JAM_PAGI && jam < JAM_SIANG) return "Selamat pagi";
  if (jam >= JAM_SIANG && jam < JAM_SORE) return "Selamat siang";
  if (jam >= JAM_SORE && jam < JAM_MALAM) return "Selamat sore";
  return "Selamat malam";
}

/** "Selasa, 17 November 2026 · 4 Jumadilawal 1448 H" — Hijriah dari kalender Umm al-Qura bawaan peramban (§13.3). */
export function hijriah(sekarang: Date, zona: string): string {
  const bagian = new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric", timeZone: zona }).formatToParts(sekarang);
  const ambil = (t: string) => bagian.find((b) => b.type === t)?.value ?? "";
  return `${ambil("day")} ${ambil("month")} ${ambil("year").replace(/\D/g, "")} H`;
}

export const hariCukupTeks = (hari: number): string => (hari < 1 ? "habis hari ini" : `cukup ±${Math.floor(hari)} hari`);

/** Selisih hari kalender (YYYY-MM-DD) dari `dari` ke `ke`. */
export const selisihHari = (dari: string, ke: string): number => Math.round((Date.parse(ke) - Date.parse(dari)) / SEHARI_MS);

export function tenggatTeks(hari: number, tenggat: string): string {
  return hari <= 0 ? "Batas ajukan hari ini, supaya barang datang sebelum stok habis"
    : `Paling lambat ${tglPendek(tenggat).replace(" ", ", ")} · ${hari} hari lagi, supaya barang datang sebelum stok habis`;
}

/** Tinggi batang grafik per jam, px. */
export const tinggiBatang = (n: number, maks: number): number => Math.max(maks > 0 ? (n / maks) * TINGGI_BATANG_MAKS_PX : 0, TINGGI_BATANG_MIN_PX);

export const persenSisa = (sisa: number, total: number): number => (total > 0 ? Math.max(0, Math.min(PERSEN, Math.round((sisa / total) * PERSEN))) : 0);
export const sisaRendah = (persen: number): boolean => persen < BATAS_SISA_RENDAH_PERSEN;

/** Rentang jam berurutan (lebar `JAM_PUNCAK_LEBAR`) dengan kunjungan terbanyak; null bila tidak ada kunjungan. */
export function jamPuncak(perJam: ReadonlyMap<number, number>): { dari: number; sampai: number } | null {
  let terbaik: { dari: number; jumlah: number } | null = null;
  for (const jam of perJam.keys()) {
    let jumlah = 0;
    for (let i = 0; i < JAM_PUNCAK_LEBAR; i++) jumlah += perJam.get(jam + i) ?? 0;
    if (jumlah > 0 && (!terbaik || jumlah > terbaik.jumlah)) terbaik = { dari: jam, jumlah };
  }
  return terbaik && { dari: terbaik.dari, sampai: terbaik.dari + JAM_PUNCAK_LEBAR - 1 };
}

/** Persen naik pekan ini terhadap pekan lalu; null bila pekan lalu terlalu sedikit untuk dibandingkan. */
export function persenNaik(ini: number, lalu: number): number | null {
  return lalu >= DASAR_NAIK_MINIMAL ? Math.round(((ini - lalu) / lalu) * PERSEN) : null;
}

const duaDigit = (n: number) => String(n).padStart(2, "0");
/** Nama obat atau penyakit di dalam kalimat yang bisa diketuk (membuka laci profil). */
export type Rujuk = { jenis: "obat" | "penyakit"; id: string; nama: string };
/** Kalimat berpotongan teks biasa dan rujukan nama. */
export type Teks = (string | Rujuk)[];
export const teksBiasa = (t: Teks): string => t.map((x) => (typeof x === "string" ? x : x.nama)).join("");

/** Kalimat ✦ Perawat dari agregat (aturan, bukan model): jam puncak dan kenaikan batuk pilek beserta obat paketnya. */
export function kalimatPerawat(puncak: { dari: number; sampai: number } | null, naikBatukPilek: number | null, obatPaket: readonly (string | Rujuk)[]): Teks {
  const hasil: Teks = [];
  if (puncak) hasil.push(`Jam ${duaDigit(puncak.dari)}–${duaDigit(puncak.sampai)} paling ramai.`);
  if (naikBatukPilek !== null && naikBatukPilek >= NAIK_MINIMAL_PERSEN) {
    hasil.push(`${hasil.length ? " " : ""}Batuk pilek naik ${naikBatukPilek}% minggu ini${obatPaket.length ? ", siapkan " : ""}`);
    obatPaket.forEach((o, i) => { if (i > 0) hasil.push(" dan "); hasil.push(o); });
    hasil.push(".");
  }
  return hasil.length ? hasil : ["Belum cukup data kunjungan untuk saran."];
}

/** Kalimat ✦ Keuangan: cukup atau kurangnya anggaran sampai akhir tahun anggaran (`bulanAkhir`, mis. "Desember") menurut laju belanja (hasil perkirakanSisaTahun). */
export function kalimatKeuangan(adaAnggaran: boolean, tahun: string, akhir: number, bulanAkhir: string, rupiahJt: (n: number) => string): string {
  if (!adaAnggaran) return `Anggaran ${tahun} belum ditetapkan.`;
  return akhir >= 0 ? `Dengan laju belanja sekarang, anggaran ${tahun} cukup sampai ${bulanAkhir}, sisa sekitar ${rupiahJt(akhir)}.`
    : `Dengan laju belanja sekarang, anggaran ${tahun} kurang sekitar ${rupiahJt(-akhir)} sebelum ${bulanAkhir}.`;
}
