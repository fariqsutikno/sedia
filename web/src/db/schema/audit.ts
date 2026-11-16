import { boolean, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { kolomJejak } from "../kolom";

export const catatanAktivitas = pgTable("catatan_aktivitas", {
  ...kolomJejak(),
  waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  penggunaId: uuid("pengguna_id"), // null = Sistem
  jenis: text("jenis").notNull(),
  objekJenis: text("objek_jenis").notNull(),
  objekId: uuid("objek_id"),
  apa: text("apa").notNull(),
  alasan: text("alasan"),
  sebelum: jsonb("sebelum"),
  sesudah: jsonb("sesudah"),
  isiKlinis: boolean("isi_klinis").notNull().default(false), // true = disembunyikan dari peran Keuangan
}, (t) => [index("aktivitas_objek_idx").on(t.objekJenis, t.objekId)]);

export const nomorDokumen = pgTable("nomor_dokumen", {
  ...kolomJejak(),
  jenis: text("jenis").notNull(),
  periode: text("periode").notNull(),
  terakhir: integer("terakhir").notNull().default(0),
}, (t) => [unique("nomor_dokumen_uniq").on(t.klinikId, t.jenis, t.periode)]);
