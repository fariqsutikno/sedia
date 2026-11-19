// Sebaran kunjungan per kelompok sebagai agregat anonim: tidak ada nama, kamar, atau id orang yang keluar dari fungsi ini.
export type Kedatangan = { pasienId: string; tanggal: string; angkatan: number | null; mahasiswi: boolean };
export type Sebaran = {
  total: number;
  angkatan: { label: string; persen: number }[];
  /** Persen kunjungan per hari, Senin lebih dulu. */
  hari: number[];
  /** Orang yang datang ≥2× dalam 30 hari; null bila kurang dari MIN_ORANG_TAMPIL (kelompok kecil tidak ditampilkan). */
  berulang: number | null;
};

export const HARI_SEBARAN = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Ahd"];
export const HARI_SEBARAN_PENUH = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
export const MIN_KUNJUNGAN_SEBARAN = 30;
/** Konsep §8: kelompok kurang dari lima tidak ditampilkan. */
export const MIN_ORANG_TAMPIL = 5;
const HARI_ULANG = 30;
const MAKS_ANGKATAN = 4;
const PERSEN = 100;
const MS_PER_HARI = 86_400_000;
const HARI_MINGGU_JS = 0;
const INDEKS_AHAD = 6;
const BUKAN_MAHASISWI = "Bukan mahasiswi";
const LAINNYA = "Lainnya";

const ms = (tanggal: string) => { const [t, b, h] = tanggal.split("-").map(Number); return Date.UTC(t, b - 1, h); };
const indeksHari = (tanggal: string) => { const js = new Date(ms(tanggal)).getUTCDay(); return js === HARI_MINGGU_JS ? INDEKS_AHAD : js - 1; };

/** Kode ICD-10 → kelompok dengan awalan terpanjang yang cocok; null bila tak ada. */
export function kelompokDariKode(kode: string, kelompok: readonly { id: string; prefiks: readonly string[] }[]): string | null {
  let terbaik: { id: string; panjang: number } | null = null;
  for (const k of kelompok) {
    for (const p of k.prefiks) {
      if (kode.startsWith(p) && (!terbaik || p.length > terbaik.panjang)) terbaik = { id: k.id, panjang: p.length };
    }
  }
  return terbaik?.id ?? null;
}

/** Sebaran dari daftar kedatangan; null bila terlalu sedikit untuk dibaca. */
export function hitungSebaran(rows: readonly Kedatangan[]): Sebaran | null {
  if (rows.length < MIN_KUNJUNGAN_SEBARAN) return null;
  const persen = (n: number) => Math.round((n / rows.length) * PERSEN);

  const perAngkatan = new Map<string, number>();
  for (const r of rows) {
    const label = r.mahasiswi && r.angkatan !== null ? String(r.angkatan) : BUKAN_MAHASISWI;
    perAngkatan.set(label, (perAngkatan.get(label) ?? 0) + 1);
  }
  const urut = [...perAngkatan].sort(([a], [b]) => (a === BUKAN_MAHASISWI ? 1 : b === BUKAN_MAHASISWI ? -1 : Number(b) - Number(a)));
  const tampil = urut.filter(([, n], i) => n >= MIN_ORANG_TAMPIL && i < MAKS_ANGKATAN);
  const sisa = rows.length - tampil.reduce((s, [, n]) => s + n, 0);
  const angkatan = tampil.map(([label, n]) => ({ label, persen: persen(n) }));
  if (sisa > 0) angkatan.push({ label: LAINNYA, persen: persen(sisa) });

  const hari = Array<number>(HARI_SEBARAN.length).fill(0);
  for (const r of rows) hari[indeksHari(r.tanggal)] += 1;

  const tanggalPerOrang = new Map<string, number[]>();
  for (const r of rows) tanggalPerOrang.set(r.pasienId, [...(tanggalPerOrang.get(r.pasienId) ?? []), ms(r.tanggal)]);
  const ulang = [...tanggalPerOrang.values()].filter((t) => {
    const urutTanggal = [...t].sort((a, b) => a - b);
    return urutTanggal.some((v, i) => i > 0 && v - urutTanggal[i - 1] <= HARI_ULANG * MS_PER_HARI);
  }).length;

  return { total: rows.length, angkatan, hari: hari.map(persen), berulang: ulang >= MIN_ORANG_TAMPIL ? ulang : null };
}
