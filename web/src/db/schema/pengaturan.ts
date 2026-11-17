import { check, date, foreignKey, integer, jsonb, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { kolomJejak } from "../kolom";
import { pengguna } from "./orang";

/** Nilai berlaku satu bagian pengaturan per klinik (docs/prd-ukk/halaman/pengaturan.md §7). Tidak ada baris = nilai bawaan di kode. */
export const pengaturan = pgTable("pengaturan", {
  ...kolomJejak(),
  kunci: text("kunci").notNull(),
  isi: jsonb("isi").notNull(),
  nomorVersi: integer("nomor_versi").notNull(),
}, (t) => [unique("pengaturan_kunci_uniq").on(t.klinikId, t.kunci), check("pengaturan_kunci_terisi", sql`${t.kunci} <> ''`)]);

/** Salinan lengkap tiap perubahan; tambah-saja. Keputusan dan surat lama dinilai dengan versi yang berlaku saat itu. */
export const pengaturanVersi = pgTable("pengaturan_versi", {
  ...kolomJejak(),
  kunci: text("kunci").notNull(),
  nomor: integer("nomor").notNull(),
  berlakuMulai: date("berlaku_mulai").notNull(),
  isi: jsonb("isi").notNull(),
  apa: text("apa").notNull(),
  oleh: uuid("oleh").notNull(),
}, (t) => [
  unique("pengaturan_versi_uniq").on(t.klinikId, t.kunci, t.nomor),
  foreignKey({ name: "pengaturan_versi_oleh_fk", columns: [t.klinikId, t.oleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
]);
