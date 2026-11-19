import { rp } from "../format";
import { bulanPendek, bulanPenuh } from "../tanggal";
import { selisihBermakna } from "./biaya";

export type BarisHitung = { menurutCatatan: number; diLemari: number; harga: number };

const PECAHAN_PER_SATUAN = 100; // stok disimpan dua desimal
const bulat = (n: number) => Math.round(n * PECAHAN_PER_SATUAN) / PECAHAN_PER_SATUAN;
const MULAI_BULAN = 5;
const AKHIR_BULAN = 7;

/** "Opname November" atau "Opname tambahan November" (stok.md §3.5). */
export const judulOpname = (tanggal: string, tambahan: boolean): string =>
  `Opname${tambahan ? " tambahan" : ""} ${bulanPenuh(Number(tanggal.slice(MULAI_BULAN, AKHIR_BULAN)))}`;

export const selisihBaris = (b: Pick<BarisHitung, "menurutCatatan" | "diLemari">): number => bulat(b.diLemari - b.menurutCatatan);
export const adaSelisih = (b: Pick<BarisHitung, "menurutCatatan" | "diLemari">): boolean => selisihBaris(b) !== 0;

/** Nilai selisih bersih bertanda: Σ (di lemari − catatan) × harga beli (stok.md §8). */
export const nilaiSelisih = (baris: readonly BarisHitung[]): number =>
  Math.round(baris.reduce((n, b) => n + selisihBaris(b) * b.harga, 0));

/** Opname bulanan tidak diulang dalam bulan yang sama; yang ditolak tidak dihitung. */
export const bulanSama = (a: string, b: string): boolean => a.slice(0, AKHIR_BULAN) === b.slice(0, AKHIR_BULAN);

/**
 * Cek cocok persediaan (02-rumus.md §4): persediaan awal + belanja − (biaya obat + obat rusak) harus sama dengan nilai stok sekarang.
 * Selisih positif = stok lebih banyak dari catatan; negatif = ada barang keluar yang belum tercatat.
 */
export function cekCocok(m: { awal: number; belanja: number; biayaObat: number; rusak: number; diLemari: number }) {
  const menurutCatatan = m.awal + m.belanja - m.biayaObat - m.rusak;
  const selisih = Math.round(m.diLemari - menurutCatatan);
  return { awal: m.awal, menurutCatatan, diLemari: m.diLemari, selisih, bermakna: selisihBermakna(selisih) };
}

/** "−Rp 200" (minus Unicode) untuk nilai selisih bertanda. */
export const rpBertanda = (n: number): string => (n < 0 ? `−${rp(-n)}` : rp(n));
const AKHIR_TAHUN = 4;
/** "Jun 2027" dari ED YYYY-MM-DD. */
export const edTeks = (ed: string): string => `${bulanPendek(Number(ed.slice(MULAI_BULAN, AKHIR_BULAN)))} ${ed.slice(0, AKHIR_TAHUN)}`;

/** Perubahan stok bertanda bila pengajuan disetujui: rusak = keluar sebanyak jumlah; koreksi = jumlah di lemari − catatan. */
export const selisihPengajuan = (p: { jenis: "rusak" | "koreksi"; menurutCatatan: number; jumlah: number }): number =>
  p.jenis === "rusak" ? -p.jumlah : selisihBaris({ menurutCatatan: p.menurutCatatan, diLemari: p.jumlah });

/** Nilai rupiah yang terbuang (rusak) atau yang selisih (koreksi), selalu positif. */
export const nilaiPengajuan = (p: { jenis: "rusak" | "koreksi"; menurutCatatan: number; jumlah: number; harga: number }): number =>
  Math.round(Math.abs(selisihPengajuan(p)) * p.harga);
