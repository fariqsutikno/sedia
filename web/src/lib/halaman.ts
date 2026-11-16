import { LABEL_FASILITAS } from "./fasilitas";
import type { NamaIkon } from "../components/shell/Ikon";

export type Halaman = {
  id: string;
  label: string;
  ikon: NamaIkon;
  /** Judul grup menempel ke item ini dan hilang bila item tidak terlihat (kerangka.md §3.1). */
  judulGrup?: string;
  /** Layar umum: dibuka di tab sendiri, tanpa kerangka. */
  tabBaru?: boolean;
};

/** Satu-satunya daftar halaman menu: urutan = urutan menu. Siapa boleh melihat apa ada di data paket, bukan di sini. */
export const HALAMAN: readonly Halaman[] = [
  { id: "beranda", label: "Beranda", ikon: "home" },
  { id: "pemeriksaan", label: "Pemeriksaan", ikon: "clipboard-document-list", judulGrup: "Pelayanan" },
  { id: "mahasiswi", label: LABEL_FASILITAS.orang, ikon: "user-group" },
  { id: "stok", label: "Stok", ikon: "archive-box" },
  { id: "belanja", label: "Belanja obat", ikon: "shopping-cart", judulGrup: "Obat & uang" },
  { id: "anggaran", label: "Anggaran & kas", ikon: "banknotes" },
  { id: "biaya", label: "Biaya pelayanan", ikon: "receipt-percent" },
  { id: "perkiraan", label: "Perkiraan", ikon: "arrow-trending-up" },
  { id: "laporan", label: "Laporan", ikon: "chart-bar", judulGrup: "Data" },
  { id: "katalog", label: "Katalog", ikon: "book-open" },
  { id: "aktivitas", label: "Catatan aktivitas", ikon: "clock", judulGrup: "Sistem" },
  { id: "pengaturan", label: "Pengaturan", ikon: "cog-6-tooth" },
  { id: "antrean-tv", label: "Layar TV antrean", ikon: "tv", judulGrup: LABEL_FASILITAS.layarDepan, tabBaru: true },
  { id: "kios", label: "Kios ambil nomor", ikon: "device-phone-mobile", tabBaru: true },
];

export const hrefHalaman = (id: string) => `/${id}`;
export const cariHalaman = (id: string) => HALAMAN.find((h) => h.id === id);

/** Id dari JSON tersimpan: buang yang bukan halaman, urutan tetap dari penyimpanan. */
export const bersihkanHalaman = (json: unknown): string[] =>
  Array.isArray(json) ? json.filter((x): x is string => typeof x === "string" && !!cariHalaman(x)) : [];

/** Menu yang terlihat: halaman dalam paket, urutan menu. */
export const menuDalamPaket = (idPaket: readonly string[]): Halaman[] => HALAMAN.filter((h) => idPaket.includes(h.id));
