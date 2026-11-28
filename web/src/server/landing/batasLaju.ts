import { GalatSedia } from "../galat";

const MENIT_MS = 60_000;
const JENDELA_MENIT = 10;
const JENDELA_MS = JENDELA_MENIT * MENIT_MS;
const MAKS_PER_JENDELA = 5;
const MAKS_ALAMAT = 5000; // cegah memori membengkak oleh banjir alamat palsu
const percobaan = new Map<string, number[]>();

/**
 * Pembatas pendaftaran per alamat IP, di memori proses.
 * ponytail: satu proses saja dan hilang saat restart; pindah ke tabel bila web dijalankan lebih dari satu replika.
 */
export function batasiPendaftaran(ip: string, sekarang: number = Date.now()): void {
  const baru = (percobaan.get(ip) ?? []).filter((t) => sekarang - t < JENDELA_MS);
  if (baru.length >= MAKS_PER_JENDELA) throw new GalatSedia("TERLALU_SERING");
  baru.push(sekarang);
  if (percobaan.size >= MAKS_ALAMAT && !percobaan.has(ip)) percobaan.clear();
  percobaan.set(ip, baru);
}
