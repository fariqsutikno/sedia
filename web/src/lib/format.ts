export const angka = (n: number): string =>
  n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

export const rp = (n: number): string =>
  "Rp " + Math.round(n).toLocaleString("id-ID", { useGrouping: true }).replace(/ /g, " ");

const JUTA = 1_000_000;
/** "Rp 0,96 jt": ringkas, maksimal dua desimal. */
export const rpJt = (n: number): string => `Rp ${(n / JUTA).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt`;
