/** Mode per kelompok (PRD perkiraan §11): the worker writes it in model_registry.metrics.mode (worker tampilan.mode_perkiraan). */
export type ModePerkiraan = { mode: "Dasar" | "AI"; alasan: string };

/** Unknown or missing mode counts as Dasar: AI is only claimed when the worker recorded it as proven. */
export function bacaMode(metrics: unknown, nMinggu: number): ModePerkiraan {
  const tersimpan = (metrics as { mode?: { mode?: unknown; alasan?: unknown } } | null)?.mode;
  const ai = tersimpan?.mode === "AI";
  const alasan = typeof tersimpan?.alasan === "string" && tersimpan.alasan ? tersimpan.alasan
    : ai ? "Terbukti lebih tepat dari cara dasar."
      : `Data baru ${nMinggu} minggu. Untuk kelompok ini, perkiraan AI belum terbukti lebih tepat daripada rata-rata, jadi SEDIA memakai rata-rata dulu. AI aktif otomatis begitu terbukti lebih tepat.`;
  return { mode: ai ? "AI" : "Dasar", alasan };
}

/** Nama awam cara yang dipakai kelompok, ditulis worker di metrics.mode.cara; null bila tak ada. */
export function bacaCara(metrics: unknown): string | null {
  const cara = (metrics as { mode?: { cara?: unknown } } | null)?.mode?.cara;
  return typeof cara === "string" && cara ? cara : null;
}

/** Residu relatif h=1 model terpilih (metrics.residu["1"]); kosong bila tak ada. */
export function bacaResidu(metrics: unknown): number[] {
  const residu = (metrics as { residu?: Record<string, unknown> } | null)?.residu?.["1"];
  return Array.isArray(residu) ? residu.filter((r): r is number => typeof r === "number") : [];
}
