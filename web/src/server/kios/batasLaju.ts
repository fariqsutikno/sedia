import { GalatSedia } from "../galat";

export const BATAS_CARI_KIOS = 20;
export const JENDELA_CARI_KIOS_MS = 60_000;

// ponytail: per proses (Map di memori), tiap instance menghitung sendiri; naik ke tabel DB bila instance banyak.
const percobaan = new Map<string, number[]>();
let terakhirSapu = 0;

function sapuKedaluwarsa(sekarangMs: number): void {
  if (sekarangMs - terakhirSapu < JENDELA_CARI_KIOS_MS) return;
  terakhirSapu = sekarangMs;
  for (const [kunci, waktu] of percobaan) if (sekarangMs - waktu[waktu.length - 1] >= JENDELA_CARI_KIOS_MS) percobaan.delete(kunci);
}

/** Jendela geser: mencatat satu percobaan (ada maupun tidak hasilnya); lebih dari batas dalam jendela → TERLALU_SERING. */
export function batasiCariKios(kunci: string, sekarang: Date): void {
  const ms = sekarang.getTime();
  sapuKedaluwarsa(ms);
  const masihBerlaku = (percobaan.get(kunci) ?? []).filter((t) => ms - t < JENDELA_CARI_KIOS_MS);
  masihBerlaku.push(ms);
  percobaan.set(kunci, masihBerlaku);
  if (masihBerlaku.length > BATAS_CARI_KIOS) throw new GalatSedia("TERLALU_SERING");
}

/** Hanya untuk tes. */
export const jumlahKunciBatasLaju = () => percobaan.size;
