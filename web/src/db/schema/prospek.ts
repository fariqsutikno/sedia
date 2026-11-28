import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Pendaftar daftar tunggu (docs/mockup/landing/prd-landing.md §7.1). Sisi operator: bukan milik klinik, jadi tanpa kolom jejak klinik.
 * Satu baris per nomor WA; daftar ulang menaikkan jumlah_pengajuan, bukan baris baru.
 */
export const prospek = pgTable("prospek", {
  id: uuid("id").primaryKey().defaultRandom(),
  nama: text("nama").notNull(),
  wa: text("wa").notNull().unique(),
  fasilitas: text("fasilitas").notNull(),
  jenisLayanan: text("jenis_layanan").notNull(),
  kota: text("kota").notNull(),
  sumber: text("sumber").notNull().default("langsung"),
  status: text("status").notNull().default("Baru"),
  jumlahPengajuan: integer("jumlah_pengajuan").notNull().default(1),
  izinDihubungiPada: timestamp("izin_dihubungi_pada", { withTimezone: true }).notNull(),
  pertamaMengajukanPada: timestamp("pertama_mengajukan_pada", { withTimezone: true }).notNull().defaultNow(),
  terakhirMengajukanPada: timestamp("terakhir_mengajukan_pada", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("prospek_terakhir_idx").on(t.terakhirMengajukanPada)]);
