// Hitungan uang dan keputusan Belanja obat (docs/prd-ukk/halaman/belanja.md §8.6-8.7, 02-rumus.md §4). Tanpa akses data.
import { KELIPATAN_KEMASAN } from "./pesan";

export type Putusan = "setuju" | "kurang" | "tunda";
export type BarisUang = { qty: number; qtyDisetujui: number; putusan: Putusan; harga: number };

export const nilaiUsulan = (baris: readonly BarisUang[]): number => baris.reduce((s, b) => s + b.qty * b.harga, 0);
/** Baris ditunda tidak dibeli bulan ini, jadi tidak ikut nilai disetujui. */
export const nilaiSetuju = (baris: readonly BarisUang[]): number =>
  baris.reduce((s, b) => s + (b.putusan === "tunda" ? 0 : b.qtyDisetujui * b.harga), 0);

/** Kurangi bawaan: setengah usulan, dibulatkan ke kelipatan kemasan. */
export const kurangiBawaan = (qty: number): number => Math.round(qty / 2 / KELIPATAN_KEMASAN) * KELIPATAN_KEMASAN;

/** Jumlah disetujui menurut putusan Keuangan. Kurangi dijepit [0, qty] dan tidak harus kelipatan kemasan. */
export function jumlahDisetujui(putusan: Putusan, qty: number, isian?: number): number {
  if (putusan !== "kurang") return qty;
  return Math.min(qty, Math.max(0, Math.trunc(isian ?? kurangiBawaan(qty))));
}

export const hitungPutusan = (baris: readonly Pick<BarisUang, "putusan">[]): Record<Putusan, number> =>
  baris.reduce((h, b) => ({ ...h, [b.putusan]: h[b.putusan] + 1 }), { setuju: 0, kurang: 0, tunda: 0 });

const PERSEN = 100;
const SATU_DESIMAL = 10;
const persen = (nilai: number, dari: number): number => (dari > 0 ? Math.round((nilai / dari) * PERSEN * SATU_DESIMAL) / SATU_DESIMAL : 0);

/** Satu rumus untuk terpakai, komitmen, sisa (02-rumus.md §4); semua halaman memakai ini. `bulanBerjalan` = urutan bulan berjalan di tahun anggaran (1 = bulan mulai). */
export function ringkasUang(m: { anggaran: number; terpakai: number; komitmen: number; bulanBerjalan: number }) {
  const sisa = m.anggaran - m.terpakai - m.komitmen;
  const rata = m.bulanBerjalan > 0 ? m.terpakai / m.bulanBerjalan : 0;
  return {
    ...m, sisa, rata,
    bulanCukup: rata > 0 ? Math.round((sisa / rata) * SATU_DESIMAL) / SATU_DESIMAL : null,
    persenTerpakai: persen(m.terpakai, m.anggaran), persenKomitmen: persen(m.komitmen, m.anggaran),
  };
}
export type RingkasUang = ReturnType<typeof ringkasUang>;
