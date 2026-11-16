// Pure formulas from docs/04-data-rules.md §7.3.
import { ZONA_KLINIK } from "../zona";

export type BatchHitung = { id: string; ed: string; jumlah: number; hargaBeli: number };

const tanggalJakarta = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_KLINIK });
const hariUtc = (ymd: string) => Date.parse(ymd + "T00:00:00Z") / 86_400_000;

/** Today as YYYY-MM-DD in the clinic zone. */
export const hariIni = (sekarang: Date): string => tanggalJakarta.format(sekarang);

export function hariKeEd(ed: string, sekarang: Date): number {
  return hariUtc(ed) - hariUtc(hariIni(sekarang));
}

export function habisTeks(hari: number): string {
  if (hari < 1) return "habis hari ini";
  if (hari < 2) return "habis besok";
  return `habis dalam ${Math.floor(hari)} hari`;
}

export function habisAtauLama(stok: number, harian: number): string {
  return harian <= 0 || stok / harian > 365 ? "lebih dari setahun" : habisTeks(stok / harian);
}

export const pemakaianJarang = (harian: number): boolean => harian < 1 / 7;

export function risikoEd(batches: BatchHitung[], harian: number, sekarang: Date) {
  const jarang = pemakaianJarang(harian);
  let pakai = 0;
  let sisa = 0;
  let nilai = 0;
  const perBatch: Record<string, number> = {};
  for (const b of [...batches].sort((a, c) => a.ed.localeCompare(c.ed))) {
    const bisa = Math.max(0, harian * hariKeEd(b.ed, sekarang) - pakai);
    const terpakai = Math.min(b.jumlah, bisa);
    pakai += terpakai;
    perBatch[b.id] = b.jumlah - terpakai;
    sisa += perBatch[b.id];
    nilai += perBatch[b.id] * b.hargaBeli;
  }
  return { nilai: jarang ? 0 : nilai, sisa, perBatch, jarang };
}

export function statusStok(
  stokTersedia: number,
  titikPesan: number,
  nilaiBerisiko: number,
  jarang: boolean,
): "Hampir habis" | "Perlu dipakai dulu" | "Cukup" {
  if (stokTersedia <= titikPesan) return "Hampir habis";
  if (nilaiBerisiko > 0 && !jarang) return "Perlu dipakai dulu";
  return "Cukup";
}
