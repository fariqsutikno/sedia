export const AMBANG_TREN_PERSEN = 5; // di bawah ini dianggap stabil (katalog.md §3.3)
const PERSEN = 100;

/** Persen perubahan tebakan 4 pekan ke depan dibanding 4 pekan terakhir yang nyata; null bila belum ada pembanding. */
export const persenTren = (nyata: number, depan: number): number | null => (nyata > 0 ? Math.round(((depan - nyata) / nyata) * PERSEN) : null);

/** Label tag tren di kartu penyakit: "✦ naik N%", "✦ turun N%", atau "stabil". */
export function trenTeks(persen: number): { teks: string; ai: boolean } {
  if (persen >= AMBANG_TREN_PERSEN) return { teks: `✦ naik ${persen}%`, ai: true };
  if (persen <= -AMBANG_TREN_PERSEN) return { teks: `✦ turun ${-persen}%`, ai: true };
  return { teks: "stabil", ai: false };
}
