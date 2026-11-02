// Stok list parameters, shared by the server (filter/sort) and the client controls. No server imports here.
export const TAB_STOK = ["semua", "hampir_habis", "pakai_dulu", "ed90"] as const;
export const SORT_STOK = ["obat", "sisa", "harian", "habis", "ed", "status"] as const;
export type TabStok = (typeof TAB_STOK)[number];
export type SortStok = (typeof SORT_STOK)[number];
export type ParamStok = { tab: TabStok; cari?: string; sort?: SortStok; dir?: "asc" | "desc" };
