/** Perkiraan tunggu per orang (menit), satu sumber untuk kios dan Layar TV. [ASUMSI] nanti dihitung dari waktu periksa nyata (kios.md §8.1). */
export const MENIT_PER_ORANG = 6;

/** Nama ruang pada kapsul Layar TV dan kalimat panggilan suara (satu sumber). */
export const RUANG_PERIKSA = "Ruang Periksa";

/** Dentang dua nada sebelum ucapan (antrean-tv.md §8.3). Gain turun eksponensial dari awal ke akhir. */
export const DENTANG_NADA = [{ frekuensiHz: 660, mulaiDetik: 0 }, { frekuensiHz: 880, mulaiDetik: 0.3 }] as const;
export const DENTANG_DURASI_DETIK = 0.6;
export const DENTANG_GAIN_AWAL = 0.2;
export const DENTANG_GAIN_AKHIR = 0.001;
export const LAJU_UCAP = 0.9;
export const JEDA_UCAP_MS = 700;

/** "A-08" dibaca "A, 8" (bukan "min nol delapan"): seri huruf, angka tanpa nol di depan. */
export function kalimatPanggilan(nomor: string): string {
  const [seri, angka] = nomor.split("-");
  return `Nomor antrean ${seri}, ${Number(angka)}. Silakan ke ${RUANG_PERIKSA.toLowerCase()}.`;
}
