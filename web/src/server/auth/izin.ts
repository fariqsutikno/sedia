// Effective permissions (docs/07-api-spec.md §15.2) and menu visibility (docs/03-ui-pages.md §6.1).
export const KUNCI_IZIN = [
  "pasien", "pemeriksaan", "resep", "kasir", "stok", "terima", "opname",
  "pesanan", "persetujuan_pesanan", "selisih_stok", "laporan", "pengaturan",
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
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function izinEfektif(paket: IzinPaket[], override: IzinPaket, _profil: ProfilFasilitas): IzinPenuh {
  // [ASUMSI] profile only hides menus (menuTerlihat); it does not cap permission keys.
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

export type HalamanKey =
  | "hariini" | "pasien" | "antrean" | "periksa" | "resep" | "kasir" | "tagihan"
  | "perkiraan" | "usulan" | "persetujuan" | "pesanan" | "terima" | "stok" | "opname"
  | "laporan" | "catatan" | "pengaturan" | "cara";

/** §6.1 groups and order. "cara" (Cara mencoba) is the mockup's ungrouped last item. */
export const MENU_GRUP: { grup: string; halaman: HalamanKey[] }[] = [
  { grup: "Pelayanan", halaman: ["hariini", "pasien", "antrean", "periksa", "resep", "kasir", "tagihan"] },
  { grup: "Alur obat", halaman: ["perkiraan", "usulan", "persetujuan", "pesanan", "terima", "stok", "opname"] },
  { grup: "Pemilik", halaman: ["laporan", "catatan", "pengaturan"] },
  { grup: "", halaman: ["cara"] },
];

const KUNCI_HALAMAN: Partial<Record<HalamanKey, KunciIzin>> = {
  pasien: "pasien", antrean: "pasien", periksa: "pemeriksaan", resep: "resep", kasir: "kasir", tagihan: "kasir",
  perkiraan: "stok", usulan: "pesanan", persetujuan: "persetujuan_pesanan", pesanan: "pesanan",
  terima: "terima", stok: "stok", opname: "opname", laporan: "laporan", pengaturan: "pengaturan",
};

// mockup PROFIL_OFF
const PROFIL_OFF: Record<ProfilFasilitas, HalamanKey[]> = {
  klinik_pratama: [], ukk: ["tagihan"], pos_perawat: ["antrean", "kasir", "tagihan", "resep"],
};

/** Menus the user may see: at least `lihat` on the page's key, minus what the facility profile switches off. */
export function menuTerlihat(izin: IzinPenuh, profil: ProfilFasilitas): HalamanKey[] {
  const boleh = (h: HalamanKey): boolean => {
    if (PROFIL_OFF[profil].includes(h)) return false;
    if (h === "hariini" || h === "cara") return true;
    // [ASUMSI] Catatan aktivitas: Laporan:lihat, or Pengaturan:kerjakan (admin sees Hak akses only, §15.2).
    if (h === "catatan") return levelCukup(izin.laporan, "lihat") || levelCukup(izin.pengaturan, "kerjakan");
    return levelCukup(izin[KUNCI_HALAMAN[h]!], "lihat");
  };
  return MENU_GRUP.flatMap((g) => g.halaman).filter(boleh);
}

export function menuBergrup(terlihat: HalamanKey[]) {
  return MENU_GRUP.map((g) => ({ grup: g.grup, halaman: g.halaman.filter((h) => terlihat.includes(h)) }))
    .filter((g) => g.halaman.length > 0);
}
