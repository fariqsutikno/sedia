export const angka = (n: number): string =>
  n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

export const rp = (n: number): string =>
  "Rp " + Math.round(n).toLocaleString("id-ID", { useGrouping: true }).replace(/ /g, " ");
