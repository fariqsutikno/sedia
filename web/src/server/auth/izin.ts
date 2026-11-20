// Effective permissions (docs/07-api-spec.md §15.2). Which menu pages a user sees is paket.halaman (src/lib/halaman.ts), not a permission.
export const KUNCI_IZIN = [
  "pasien", "pemeriksaan", "resep", "kasir", "stok", "terima", "opname",
  "pesanan", "persetujuan_pesanan", "persetujuan_pimpinan", "selisih_stok", "laporan", "pengaturan",
] as const;
export type KunciIzin = (typeof KUNCI_IZIN)[number];
export type Level = "none" | "lihat" | "kerjakan" | "setujui";
export type ProfilFasilitas = "klinik_pratama" | "ukk" | "pos_perawat";
export type IzinPaket = Partial<Record<KunciIzin, Level>>;
export type IzinPenuh = Record<KunciIzin, Level>;

const URUTAN: Level[] = ["none", "lihat", "kerjakan", "setujui"];
const adaLevel = (v: unknown): v is Level => URUTAN.includes(v as Level);
export const levelCukup = (punya: Level, minimal: Level) => URUTAN.indexOf(punya) >= URUTAN.indexOf(minimal);

/** Reads a stored JSON permission map, dropping unknown keys and levels. */
export function bersihkanIzin(json: unknown): IzinPaket {
  const out: IzinPaket = {};
  if (json && typeof json === "object" && !Array.isArray(json)) {
    for (const k of KUNCI_IZIN) {
      const v = (json as Record<string, unknown>)[k];
      if (adaLevel(v)) out[k] = v;
    }
  }
  return out;
}

/** Union by max level across packages, then the per-user override replaces the result key by key. */
export function izinEfektif(paket: IzinPaket[], override: IzinPaket): IzinPenuh {
  const hasil = Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])) as IzinPenuh;
  for (const p of paket) {
    for (const k of KUNCI_IZIN) {
      const v = p[k];
      if (v && URUTAN.indexOf(v) > URUTAN.indexOf(hasil[k])) hasil[k] = v;
    }
  }
  for (const k of KUNCI_IZIN) {
    const v = override[k];
    if (v) hasil[k] = v;
  }
  return hasil;
}
