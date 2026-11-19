// Hitungan murni halaman Perkiraan (docs/prd-ukk/halaman/perkiraan.md §3, §8). Tanpa DB dan tanpa React.
import { bulanPendek } from "../tanggal";

/** Nama di layar prototipe; mirrors worker tampilan.KELOMPOK_LAYAR. Kelompok lain memakai nama aslinya. */
const NAMA_LAYAR: Record<string, string> = {
  "Batuk pilek (ISPA)": "Batuk pilek", "Nyeri & demam": "Demam & nyeri", Lambung: "Maag", Diare: "Diare", Kulit: "Gatal kulit",
};
export const namaLayar = (nama: string): string => NAMA_LAYAR[nama] ?? nama;

export const MINGGU_PANAS = 8;
export const TINGKAT_PANAS = 5;
const AMBANG_NAIK_MERAH = 0.05;
const MIN_PEKAN_NAIK = 3;
const RASIO_PUNCAK = 1.25;
const RASIO_LONJAKAN = 1.3;
const PEKAN_PEMBANDING_LONJAKAN = 4;
const MAKS_KALIMAT_MENONJOL = 3;
const HARI_PER_PEKAN = 7;
const HARI_KAMIS_DARI_SENIN = 3;
const PERSEN = 100;
const SATU_DESIMAL = 10;
const KUNCI_TINGGI = 0.99;

export const rata = (a: readonly number[]): number => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

const kePertama = (iso: string) => { const [t, b, h] = iso.split("-").map(Number); return Date.UTC(t, b - 1, h); };
const MS_PER_HARI = 86_400_000;

/** Nomor pekan ISO 8601 untuk Senin `iso` (pekan ditentukan hari Kamis-nya). */
export function noPekan(iso: string): number {
  const kamis = new Date(kePertama(iso) + HARI_KAMIS_DARI_SENIN * MS_PER_HARI);
  const awalTahun = Date.UTC(kamis.getUTCFullYear(), 0, 1);
  return Math.floor((kamis.getTime() - awalTahun) / MS_PER_HARI / HARI_PER_PEKAN) + 1;
}

/** "9–15 Nov" atau "30 Nov–6 Des" untuk pekan yang mulai Senin `iso`. */
export function rentangPekan(iso: string): string {
  const awal = new Date(kePertama(iso));
  const akhir = new Date(kePertama(iso) + (HARI_PER_PEKAN - 1) * MS_PER_HARI);
  const bulanAwal = awal.getUTCMonth() === akhir.getUTCMonth() ? "" : ` ${bulanPendek(awal.getUTCMonth() + 1)}`;
  return `${awal.getUTCDate()}${bulanAwal}–${akhir.getUTCDate()} ${bulanPendek(akhir.getUTCMonth() + 1)}`;
}
export const labelPekan = (iso: string): string => `Pekan ${noPekan(iso)} (${rentangPekan(iso)})`;

/** "+27%" / "−12%" (tanda minus sebenarnya). */
export const persenTeks = (pecahan: number): string => `${pecahan >= 0 ? "+" : "−"}${Math.round(Math.abs(pecahan) * PERSEN)}%`;
/** Merah hanya bila naik lebih dari 5%. */
export const naikMerah = (pecahan: number): boolean => pecahan > AMBANG_NAIK_MERAH;

export type KelompokHitung = {
  nama: string;
  nyata: (number | null)[];
  tebak: (number | null)[];
  depan: number[]; bawah: number[]; atas: number[];
  /** faktor_kelompok.faktor: perkiraan = dasar × faktor. */
  faktor: number;
  meleset: number | null; lama: number | null;
};
export type Gabungan = Omit<KelompokHitung, "faktor"> & { dasar: number };

/** Dasar = perkiraan rata-rata tanpa faktor khusus. */
export const dasarKelompok = (k: Pick<KelompokHitung, "depan" | "faktor">): number => rata(k.depan) / (k.faktor > 0 ? k.faktor : 1);
/** Tambahan kunjungan per pekan akibat faktor: nilai − nilai/faktor (negatif = turun). */
export const tambahanFaktor = (k: Pick<KelompokHitung, "depan" | "faktor">): number => rata(k.depan) - dasarKelompok(k);
/** Perkiraan pekan depan dibanding pekan nyata terakhir yang tercatat (pecahan; 0 bila belum ada pekan nyata). */
export function perubahanDariPekanLalu(nyata: readonly (number | null)[], depan: readonly number[]): number {
  const terakhir = nyata.findLast((v) => v !== null);
  return terakhir ? depan[0] / terakhir - 1 : 0;
}

const jumlahAtauNull = (nilai: (number | null)[]): number | null => {
  const ada = nilai.filter((v): v is number => v !== null);
  return ada.length ? ada.reduce((s, v) => s + v, 0) : null;
};
const rataBulat = (nilai: (number | null)[]): number | null => {
  const ada = nilai.filter((v): v is number => v !== null);
  return ada.length ? Math.round(rata(ada)) : null;
};
const kuadratur = (selisih: number[]): number => Math.sqrt(selisih.reduce((s, v) => s + v * v, 0));

/**
 * Satu kelompok atau jumlah beberapa kelompok. Rentang gabungan memakai akar jumlah kuadrat lebar tiap kelompok,
 * bukan jumlah batas: kelompok jarang bersamaan ekstrem. Untuk satu kelompok hasilnya sama persis dengan batasnya.
 */
export function gabung(nama: string, daftar: KelompokHitung[]): Gabungan {
  const kolom = <T>(ambil: (k: KelompokHitung) => T[]) => ambil(daftar[0]).map((_, i) => daftar.map((k) => ambil(k)[i]));
  const depan = kolom((k) => k.depan).map((v) => v.reduce((s, x) => s + x, 0));
  return {
    nama, meleset: rataBulat(daftar.map((k) => k.meleset)), lama: rataBulat(daftar.map((k) => k.lama)),
    nyata: kolom((k) => k.nyata).map(jumlahAtauNull),
    tebak: kolom((k) => k.tebak).map(jumlahAtauNull),
    depan,
    bawah: kolom((k) => k.bawah).map((v, i) => depan[i] - kuadratur(v.map((b, j) => daftar[j].depan[i] - b))),
    atas: kolom((k) => k.atas).map((v, i) => depan[i] + kuadratur(v.map((a, j) => a - daftar[j].depan[i]))),
    dasar: daftar.reduce((s, k) => s + dasarKelompok(k), 0),
  };
}

/** Pemakaian obat ikut naik-turunnya kunjungan: rata-rata 4 pekan perkiraan ÷ rata-rata 4 pekan nyata terakhir. */
export function faktorObat(depan: readonly number[], nyata: readonly (number | null)[]): number {
  const empat = nyata.filter((v): v is number => v !== null).slice(-depan.length);
  const dasar = rata(empat);
  return dasar > 0 ? rata(depan) / dasar : 1;
}

/**
 * Tebakan SEDIA sepekan sebelumnya untuk tiap pekan nyata, dibalik dari residu relatif h=1 yang disimpan worker
 * ((y − ŷ) ÷ max(ŷ, 1), model terpilih). Residu terakhir = pekan terisi terakhir. Tanpa residu: semua null.
 */
export function tebakanLampau(nyata: readonly (number | null)[], residu: readonly number[] | undefined): (number | null)[] {
  const hasil: (number | null)[] = nyata.map(() => null);
  if (!residu?.length) return hasil;
  let k = residu.length - 1;
  for (let i = nyata.length - 1; i >= 0 && k >= 0; i -= 1) {
    const y = nyata[i];
    if (y === null) continue;
    const langsung = y / (1 + residu[k]);
    hasil[i] = Math.round((langsung >= 1 ? langsung : y - residu[k]) * SATU_DESIMAL) / SATU_DESIMAL;
    k -= 1;
  }
  return hasil;
}

/** Tingkat warna peta panas 0..4 per baris: (n − min) ÷ (maks − min, atau 1) × 0,99, lalu dibagi lima. */
export function tingkatPanas(n: number, min: number, maks: number): number {
  const t = ((n - min) / (maks - min || 1)) * KUNCI_TINGGI; // 0,99 menjaga nilai maksimum di tingkat 4, bukan 5
  return Math.max(0, Math.min(TINGKAT_PANAS - 1, Math.floor(t * TINGKAT_PANAS)));
}

/** WAPE tiap cara → tingkat warna 0..4; makin tepat makin gelap. Batas 20% terbaik dan 50% terburuk (PRD §8.1). */
export const WAPE_TERBAIK = 20;
export const WAPE_TERBURUK = 50;
export function tingkatTepat(wape: number): number {
  const t = 1 - (wape - WAPE_TERBAIK) / (WAPE_TERBURUK - WAPE_TERBAIK);
  return Math.max(0, Math.min(TINGKAT_PANAS - 1, Math.floor(t * TINGKAT_PANAS)));
}

export type SeriPanas = { nama: string; nilai: (number | null)[] };
export type Menonjol = { nama: string; teks: string };

/** Kalimat "Yang menonjol" dari aturan atas 8 pekan terakhir: terus naik, memuncak, melonjak. Maksimal tiga. */
export function yangMenonjol(seri: readonly SeriPanas[], minggu: readonly string[]): Menonjol[] {
  const hasil: Menonjol[] = [];
  for (const { nama, nilai } of seri) {
    if (nilai.length < MIN_PEKAN_NAIK + 1 || nilai.some((v) => v === null)) continue;
    const v = nilai as number[];
    const akhir = v.length - 1;
    let naik = 0;
    while (akhir - naik > 0 && v[akhir - naik] > v[akhir - naik - 1]) naik += 1;
    const puncak = v.indexOf(Math.max(...v));
    const lain = v.filter((_, i) => i !== puncak);
    const lalu = v.slice(-PEKAN_PEMBANDING_LONJAKAN - 1, -1);
    if (naik >= MIN_PEKAN_NAIK) hasil.push({ nama, teks: `terus naik sejak pekan ${noPekan(minggu[akhir - naik])}` });
    else if (puncak < akhir && v[puncak] >= RASIO_PUNCAK * rata(lain)) hasil.push({ nama, teks: `memuncak pekan ${noPekan(minggu[puncak])}` });
    else if (v[akhir] >= RASIO_LONJAKAN * rata(lalu)) hasil.push({ nama, teks: `melonjak pekan ${noPekan(minggu[akhir])}` });
  }
  return hasil.slice(0, MAKS_KALIMAT_MENONJOL);
}

/** Penyebab dalam kurung pada alasan faktor worker ("... naik 23% (musim hujan)"), huruf pertama besar; null bila tak ada. */
export function penyebabFaktor(alasan: string): string | null {
  const m = /\(([^)]+)\)/.exec(alasan);
  return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) : null;
}
/** Faktor musim hujan belum terbukti di data (PRD §11, riset cuaca 15 Nov): tampil dengan label. */
export const musimHujanBelumTerbukti = (alasan: string): boolean => /musim hujan/i.test(alasan);
