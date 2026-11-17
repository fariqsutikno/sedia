import { pgEnum, pgTable, text, unique } from "drizzle-orm/pg-core";
import { kolomJejak } from "../kolom";

export const hasilPenandaan = pgEnum("hasil_penandaan", ["wajar", "ditindak"]);

/** Hasil Keuangan memeriksa satu pola tidak biasa. Pelaku = createdBy. Tidak bisa diubah atau dihapus. */
export const penandaanPola = pgTable("penandaan_pola", {
  ...kolomJejak(),
  pola: text("pola").notNull(),
  kunci: text("kunci").notNull(),
  judul: text("judul").notNull(),
  obyek: text("obyek").notNull(),
  hasil: hasilPenandaan("hasil").notNull(),
}, (t) => [unique("penandaan_pola_uniq").on(t.klinikId, t.pola, t.kunci)]);
