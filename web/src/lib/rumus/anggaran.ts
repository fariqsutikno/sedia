// Hitungan halaman Anggaran & kas (docs/prd-ukk/halaman/anggaran.md §8 R1-R15). Tanpa akses data; bulan 1-12.
// Larik per bulan berurutan menurut tahun anggaran (indeks 0 = bulan mulai, lihat periode.ts); `bulan` = nomor bulan kalendernya.
import { awalBulan, awalBulanBerikut } from "./periode";

export type Pembagian = "pola" | "rata";

/**
 * Bobot tiap bulan (PRD §7 PolaBulan): musim hujan, UAS, Ramadan lebih besar; libur lebih kecil.
 * [ASUMSI] tetap, belum terbukti oleh data (docs/riset-cuaca-musim.md); tampil sebagai "faktor musim belum terbukti".
 */
const BOBOT_PER_BULAN = { jan: 0.7, feb: 1.1, mar: 1.05, apr: 1, mei: 1, jun: 0.6, jul: 0.6, agu: 0.9, sep: 1, okt: 1, nov: 1.25, des: 1.1 };
/** Menurut bulan kalender: indeks 0 = Januari, apa pun bulan mulai tahun anggaran. */
export const BOBOT_BULAN: readonly number[] = Object.values(BOBOT_PER_BULAN);
const bobotBulan = (bulan: readonly number[]): number[] => bulan.map((b) => BOBOT_BULAN[b - 1]);

const jumlah = (n: readonly number[]): number => n.reduce((s, x) => s + x, 0);
const potong = (n: readonly number[], dari: number, sampai: number): number[] => n.slice(dari, sampai);

/** R5: jatah tiap bulan tahun anggaran; `bulan` = nomor bulan kalender (1-12) tiap bulannya, berurutan. */
export const jatahPerBulan = (anggaran: number, pembagian: Pembagian, bulan: readonly number[]): number[] => {
  const bobot = bobotBulan(bulan);
  return bobot.map((b) => (pembagian === "rata" ? anggaran / bulan.length : (anggaran * b) / jumlah(bobot)));
};

/** Jatah kumulatif sampai tiap bulan. */
export const jatahKumulatif = (anggaran: number, pembagian: Pembagian, bulan: readonly number[]): number[] =>
  jatahPerBulan(anggaran, pembagian, bulan).map((_, i, semua) => jumlah(semua.slice(0, i + 1)));

/** Kumulatif nilai per bulan. */
export const kumulatif = (nilai: readonly number[]): number[] => nilai.map((_, i) => jumlah(nilai.slice(0, i + 1)));

export type Perkiraan = {
  rata: number;
  /** Perkiraan belanja bulan berjalan sampai akhir tahun anggaran, satu angka per bulan (indeks 0 = bulan berjalan). */
  perBulan: number[];
  /** R8: yang masih dibutuhkan sampai akhir tahun anggaran (bulan berjalan dikurangi yang sudah dibelanjakan). */
  butuh: number;
  /** R9: sisa anggaran dikurangi kebutuhan; negatif = kurang. */
  akhir: number;
  cukup: boolean;
};

/**
 * R6-R9. `belanjaPerBulan` = nilai nota tiap bulan tahun anggaran ini, `bulan` = nomor bulan kalendernya, `urut` = urutan bulan
 * berjalan (1 = bulan mulai). Rata-rata dari bulan yang sudah tertutup; bulan berjalan tidak ikut karena belum penuh.
 * Belum ada bulan tertutup → tanpa perkiraan (butuh 0).
 */
export function perkirakanSisaTahun(m: { belanjaPerBulan: readonly number[]; bulan: readonly number[]; urut: number; sisa: number }): Perkiraan {
  const tertutup = potong(m.belanjaPerBulan, 0, m.urut - 1);
  const rata = tertutup.length ? jumlah(tertutup) / tertutup.length : 0;
  const perBulan = bobotBulan(m.bulan).slice(m.urut - 1).map((b) => Math.round(rata * b));
  const sudahBulanIni = m.belanjaPerBulan[m.urut - 1] ?? 0;
  const butuh = perBulan.length ? Math.max(0, perBulan[0] - sudahBulanIni) + jumlah(perBulan.slice(1)) : 0;
  const akhir = m.sisa - butuh;
  return { rata, perBulan, butuh, akhir, cukup: akhir >= 0 };
}

export type BarisKas = { tanggal: string; ket: string; sub: string; masuk: number; keluar: number };
export type BarisKasSaldo = BarisKas & { saldo: number };

/** R13: tanggal naik, tanggal sama → masuk dulu; saldo kumulatif. */
export function susunBukuKas(baris: readonly BarisKas[]): BarisKasSaldo[] {
  const urut = baris.map((b, i) => ({ b, i })).sort((x, y) =>
    x.b.tanggal.localeCompare(y.b.tanggal) || Number(y.b.masuk > 0) - Number(x.b.masuk > 0) || x.i - y.i);
  let saldo = 0;
  return urut.map(({ b }) => ({ ...b, saldo: (saldo += b.masuk - b.keluar) }));
}

/** R12: rekap satu bulan dari buku kas (sudah berurut). Saldo awal = saldo baris terakhir sebelum bulan itu. */
export function rekapBulanKas(kas: readonly BarisKasSaldo[], tahun: number, bulan: number) {
  const dari = awalBulan(tahun, bulan);
  const sampai = awalBulanBerikut(tahun, bulan);
  const sebelum = kas.filter((b) => b.tanggal < dari);
  const dalam = kas.filter((b) => b.tanggal >= dari && b.tanggal < sampai);
  const saldoAwal = sebelum.at(-1)?.saldo ?? 0;
  const masuk = jumlah(dalam.map((b) => b.masuk));
  const keluar = jumlah(dalam.map((b) => b.keluar));
  return { saldoAwal, masuk, keluar, saldoAkhir: saldoAwal + masuk - keluar, rincianKeluar: dalam.filter((b) => b.keluar !== 0) };
}

const PERSEN = 100;
const SATU_DESIMAL = 10;
/** R14: persen satu desimal; batang memakai min(cair, anggaran). */
export const persenCair = (cair: number, anggaran: number): number =>
  anggaran > 0 ? Math.round((Math.min(cair, anggaran) / anggaran) * PERSEN * SATU_DESIMAL) / SATU_DESIMAL : 0;

const NAMA_KE = ["pertama", "kedua", "ketiga", "keempat", "kelima"];
/** Keterangan bawaan pencairan berikutnya menurut jumlah yang sudah ada. */
export const keteranganPencairan = (sudahAda: number): string => `Pencairan ${NAMA_KE[sudahAda] ?? "berikutnya"}`;

/** Sisa anggaran di bawah ini memunculkan peringatan di Anggaran dan Belanja (anggaran.md §3.9). */
export const AMBANG_PERINGATAN_BAWAAN = 1_000_000;
/** Pilihan cepat di dialog Batas persetujuan; server menerima nominal bulat positif mana pun. */
const RP_100_RIBU = 100_000;
const RP_250_RIBU = 250_000;
const RP_500_RIBU = 500_000;
const RP_1_JUTA = 1_000_000;
const RP_2_5_JUTA = 2_500_000;
const RP_5_JUTA = 5_000_000;
export const PILIHAN_BATAS_TALANGAN = [RP_100_RIBU, RP_250_RIBU, RP_500_RIBU] as const;
export const PILIHAN_BATAS_PIMPINAN = [RP_1_JUTA, RP_2_5_JUTA, RP_5_JUTA] as const;

/** Usulan di atas batas (bukan sama dengan) menunggu pimpinan; batas null = tidak ada. */
export const perluPersetujuanPimpinan = (nilai: number, batas: number | null): boolean => batas !== null && nilai > batas;

/**
 * Nota adalah fakta dan tidak diblokir, tetapi nilai efektif berkas = yang lebih besar antara nilai yang disetujui Keuangan dan total nota.
 * Kelebihan di atas batas yang belum pernah disetujui pimpinan (`nilaiPimpinan`, kosong = belum pernah) menunggu pimpinan.
 */
export const nilaiEfektif = (disetujui: number | null, totalNota: number): number => Math.max(disetujui ?? 0, totalNota);
export const perluPersetujuanKelebihan = (efektif: number, batas: number | null, nilaiPimpinan: number | null): boolean =>
  batas !== null && efektif > batas && efektif > (nilaiPimpinan ?? 0);

/** Peringatan hanya bila anggaran sudah ditetapkan; sisa negatif juga di bawah ambang. */
export const sisaMenipis = (sisa: number, ambang: number, adaAnggaran: boolean): boolean => adaAnggaran && sisa < ambang;
