import { boolean, check, foreignKey, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { kolomJejak } from "../kolom";
import { obat } from "./obat";

/** Buku induk penyakit klinik (kode ICD-10 tidak berubah setelah dibuat, karena kunjungan lama menyimpan kodenya). Diarsipkan, tidak dihapus. */
export const penyakit = pgTable("penyakit", {
  ...kolomJejak(),
  kode: text("kode").notNull(),
  nama: text("nama").notNull(),
  medis: text("medis").notNull(),
  /** Kata keluhan yang biasa diucapkan, huruf kecil dipisah spasi; dicocokkan di Pemeriksaan. */
  pemicu: text("pemicu").notNull().default(""),
  aktif: boolean("aktif").notNull().default(true),
}, (t) => [unique("penyakit_kode_uniq").on(t.klinikId, t.kode), unique("penyakit_klinik_id_uniq").on(t.klinikId, t.id)]);

/** Paket saran obat per penyakit (aturan tetap, diatur perawat; obat keras tidak pernah masuk). */
export const penyakitPaket = pgTable("penyakit_paket", {
  ...kolomJejak(),
  penyakitId: uuid("penyakit_id").notNull(),
  obatId: uuid("obat_id").notNull(),
  jumlah: integer("jumlah").notNull(),
}, (t) => [
  unique("penyakit_paket_uniq").on(t.penyakitId, t.obatId),
  foreignKey({ name: "penyakit_paket_penyakit_fk", columns: [t.klinikId, t.penyakitId], foreignColumns: [penyakit.klinikId, penyakit.id] }),
  foreignKey({ name: "penyakit_paket_obat_fk", columns: [t.klinikId, t.obatId], foreignColumns: [obat.klinikId, obat.id] }),
  check("penyakit_paket_jumlah_positif", sql`${t.jumlah} > 0`),
]);
