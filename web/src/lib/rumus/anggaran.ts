// Hitungan halaman Anggaran & kas (docs/prd-ukk/halaman/anggaran.md §8 R1-R15). Tanpa akses data; bulan 1-12.

export type Pembagian = "pola" | "rata";

const BULAN_PER_TAHUN = 12;
/**
 * Bobot tiap bulan (PRD §7 PolaBulan): musim hujan, UAS, Ramadan lebih besar; libur lebih kecil.
 * [ASUMSI] tetap, belum terbukti oleh data (docs/riset-cuaca-musim.md); tampil sebagai "faktor musim belum terbukti".
 */
const BOBOT_PER_BULAN = { jan: 0.7, feb: 1.1, mar: 1.05, apr: 1, mei: 1, jun: 0.6, jul: 0.6, agu: 0.9, sep: 1, okt: 1, nov: 1.25, des: 1.1 };
export const BOBOT_BULAN: readonly number[] = Object.values(BOBOT_PER_BULAN);
const JUMLAH_BOBOT = BOBOT_BULAN.reduce((s, b) => s + b, 0);

const jumlah = (n: readonly number[]): number => n.reduce((s, x) => s + x, 0);
const potong = (n: readonly number[], dari: number, sampai: number): number[] => n.slice(dari, sampai);

/** R5: jatah tiap bulan (indeks 0 = Januari). */
export const jatahPerBulan = (anggaran: number, pembagian: Pembagian): number[] =>
  BOBOT_BULAN.map((b) => (pembagian === "rata" ? anggaran / BULAN_PER_TAHUN : (anggaran * b) / JUMLAH_BOBOT));

/** Jatah kumulatif sampai tiap bulan. */
export const jatahKumulatif = (anggaran: number, pembagian: Pembagian): number[] =>
  jatahPerBulan(anggaran, pembagian).map((_, i, semua) => jumlah(semua.slice(0, i + 1)));

/** Kumulatif nilai per bulan. */
export const kumulatif = (nilai: readonly number[]): number[] => nilai.map((_, i) => jumlah(nilai.slice(0, i + 1)));

export type Perkiraan = {
  rata: number;
  /** Perkiraan belanja bulan berjalan sampai Desember, satu angka per bulan (indeks 0 = bulan berjalan). */
  perBulan: number[];
  /** R8: yang masih dibutuhkan sampai Desember (bulan berjalan dikurangi yang sudah dibelanjakan). */
  butuh: number;
  /** R9: sisa anggaran dikurangi kebutuhan; negatif = kurang. */
  akhir: number;
  cukup: boolean;
};

/**
 * R6-R9. `belanjaPerBulan` = nilai nota tiap bulan tahun ini. Rata-rata dari bulan yang sudah tertutup;
 * bulan berjalan tidak ikut karena belum penuh. Belum ada bulan tertutup → tanpa perkiraan (butuh 0).
 */
export function perkirakanSisaTahun(m: { belanjaPerBulan: readonly number[]; bulanBerjalan: number; sisa: number }): Perkiraan {
  const tertutup = potong(m.belanjaPerBulan, 0, m.bulanBerjalan - 1);
  const rata = tertutup.length ? jumlah(tertutup) / tertutup.length : 0;
  const perBulan = BOBOT_BULAN.slice(m.bulanBerjalan - 1).map((b) => Math.round(rata * b));
  const sudahBulanIni = m.belanjaPerBulan[m.bulanBerjalan - 1] ?? 0;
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

const awalBulan = (tahun: number, bulan: number): string => `${tahun}-${String(bulan).padStart(2, "0")}-01`;
const akhirBulan = (tahun: number, bulan: number): string =>
  bulan === BULAN_PER_TAHUN ? `${tahun + 1}-01-01` : awalBulan(tahun, bulan + 1);

/** R12: rekap satu bulan dari buku kas (sudah berurut). Saldo awal = saldo baris terakhir sebelum bulan itu. */
export function rekapBulanKas(kas: readonly BarisKasSaldo[], tahun: number, bulan: number) {
  const dari = awalBulan(tahun, bulan);
  const sampai = akhirBulan(tahun, bulan);
  const sebelum = kas.filter((b) => b.tanggal < dari);
  const dalam = kas.filter((b) => b.tanggal >= dari && b.tanggal < sampai);
  const saldoAwal = sebelum.at(-1)?.saldo ?? 0;
  const masuk = jumlah(dalam.map((b) => b.masuk));
  const keluar = jumlah(dalam.map((b) => b.keluar));
  return { saldoAwal, masuk, keluar, saldoAkhir: saldoAwal + masuk - keluar, rincianKeluar: dalam.filter((b) => b.keluar !== 0) };
}

/** Bulan 1..(bulanBerjalan-1) yang bisa dibuat LPJ, terbaru di atas. */
export const bulanLpj = (bulanBerjalan: number): number[] =>
  Array.from({ length: Math.max(0, bulanBerjalan - 1) }, (_, i) => bulanBerjalan - 1 - i);

const PERSEN = 100;
const SATU_DESIMAL = 10;
/** R14: persen satu desimal; batang memakai min(cair, anggaran). */
export const persenCair = (cair: number, anggaran: number): number =>
  anggaran > 0 ? Math.round((Math.min(cair, anggaran) / anggaran) * PERSEN * SATU_DESIMAL) / SATU_DESIMAL : 0;

const NAMA_KE = ["pertama", "kedua", "ketiga", "keempat", "kelima"];
/** Keterangan bawaan pencairan berikutnya menurut jumlah yang sudah ada. */
export const keteranganPencairan = (sudahAda: number): string => `Pencairan ${NAMA_KE[sudahAda] ?? "berikutnya"}`;
