import type { HalamanKey } from "../server/auth/izin";

/** Menu pages (docs/03-ui-pages.md §6.1). "cara" (Cara mencoba) is mockup-only and has no page (§13.1). */
export type HalamanMenu = Exclude<HalamanKey, "cara">;

export const HALAMAN: Record<HalamanMenu, { judul: string; href: string; ikon: string }> = {
  hariini: { judul: "Hari ini", href: "/hari-ini", ikon: "hariini" },
  pasien: { judul: "Pasien", href: "/pasien", ikon: "pasien" },
  antrean: { judul: "Antrean", href: "/antrean", ikon: "antrean" },
  periksa: { judul: "Pemeriksaan", href: "/pemeriksaan", ikon: "periksa" },
  resep: { judul: "Resep & obat", href: "/resep-obat", ikon: "resep" },
  kasir: { judul: "Kasir", href: "/kasir", ikon: "kasir" },
  tagihan: { judul: "Tagihan penjamin", href: "/tagihan-penjamin", ikon: "tagihan" },
  perkiraan: { judul: "Perkiraan kebutuhan", href: "/perkiraan", ikon: "perkiraan" },
  usulan: { judul: "Usulan pesanan", href: "/usulan", ikon: "usulan" },
  persetujuan: { judul: "Persetujuan", href: "/persetujuan", ikon: "persetujuan" },
  pesanan: { judul: "Pesanan obat", href: "/pesanan", ikon: "pesanan" },
  terima: { judul: "Terima barang", href: "/terima-barang", ikon: "terima" },
  stok: { judul: "Stok", href: "/stok", ikon: "stok" },
  opname: { judul: "Stok opname", href: "/stok-opname", ikon: "opname" },
  laporan: { judul: "Laporan", href: "/laporan", ikon: "laporan" },
  catatan: { judul: "Catatan aktivitas", href: "/catatan-aktivitas", ikon: "catatan" },
  pengaturan: { judul: "Pengaturan", href: "/pengaturan", ikon: "pengaturan" },
};
