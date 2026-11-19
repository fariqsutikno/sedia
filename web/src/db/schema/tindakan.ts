import { boolean, check, integer, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { kolomJejak } from "../kolom";
import { BOLEH_OLEH } from "../../lib/tindakan";

/**
 * Daftar tindakan klinik: satu-satunya sumber nama tindakan (tarif di `pengaturan_versi` memakai nama ini sebagai kunci).
 * Kunjungan lama menyimpan nama sebagai teks, jadi nama tidak diubah dan baris tidak dihapus: hanya diarsipkan.
 */
export const tindakan = pgTable("tindakan", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  icd9: text("icd9"),
  kategori: text("kategori").notNull(),
  bolehOleh: text("boleh_oleh").notNull(),
  perluVital: boolean("perlu_vital").notNull().default(false),
  tombolCepat: boolean("tombol_cepat").notNull().default(true),
  urutan: integer("urutan").notNull(),
  aktif: boolean("aktif").notNull().default(true),
}, (t) => [
  uniqueIndex("tindakan_nama_uniq").on(t.klinikId, sql`lower(${t.nama})`),
  check("tindakan_boleh_oleh_sah", sql`${t.bolehOleh} in (${sql.raw(BOLEH_OLEH.map((b) => `'${b}'`).join(", "))})`),
  check("tindakan_nama_terisi", sql`${t.nama} <> ''`),
]);
