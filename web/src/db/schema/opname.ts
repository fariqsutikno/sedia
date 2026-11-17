import { bigint, check, date, index, integer, numeric, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { ALASAN_SELISIH, LINGKUP_OPNAME, STATUS_OPNAME } from "../../lib/opname";
import { kolomJejak } from "../kolom";
import { batch } from "./obat";

export const lingkupOpname = pgEnum("lingkup_opname", LINGKUP_OPNAME);
export const statusOpname = pgEnum("status_opname", STATUS_OPNAME);
export const alasanSelisih = pgEnum("alasan_selisih", ALASAN_SELISIH);

/** Satu hitungan stok. Pengaju = createdBy. Stok baru berubah saat disetujui (selisih jadi mutasi `penyesuaian`). */
export const opname = pgTable("opname", {
  ...kolomJejak(),
  judul: text("judul").notNull(),
  tanggal: date("tanggal").notNull(),
  lingkup: lingkupOpname("lingkup").notNull(),
  tambahan: integer("tambahan").notNull().default(0), // 1 = di luar jadwal bulanan
  jumlahBatch: integer("jumlah_batch").notNull(),
  status: statusOpname("status").notNull(),
  /** Nilai seluruh stok (harga beli) tepat setelah opname diputuskan; titik awal cek cocok bulan berikutnya. */
  nilaiPersediaan: bigint("nilai_persediaan", { mode: "number" }),
  diputuskanOleh: uuid("diputuskan_oleh"),
  diputuskanPada: timestamp("diputuskan_pada", { withTimezone: true }),
  alasanTolak: text("alasan_tolak"),
}, (t) => [
  index("opname_klinik_tanggal_idx").on(t.klinikId, t.tanggal),
  check("opname_tambahan_valid", sql`${t.tambahan} in (0, 1)`),
]);

/** Hasil hitung satu batch. Tidak boleh diubah; selisih tanpa alasan ditolak basis data. */
export const opnameBaris = pgTable("opname_baris", {
  ...kolomJejak(),
  opnameId: uuid("opname_id").notNull().references(() => opname.id),
  batchId: uuid("batch_id").notNull().references(() => batch.id),
  menurutCatatan: numeric("menurut_catatan", { precision: 12, scale: 2 }).notNull(),
  diLemari: numeric("di_lemari", { precision: 12, scale: 2 }).notNull(),
  /** Harga beli satuan saat dihitung, agar nilai selisih tetap sama walau harga batch berubah. */
  harga: bigint("harga", { mode: "number" }).notNull(),
  alasan: alasanSelisih("alasan"),
  catatan: text("catatan"),
}, (t) => [
  unique("opname_baris_uniq").on(t.opnameId, t.batchId),
  check("opname_baris_jumlah_valid", sql`${t.menurutCatatan} >= 0 and ${t.diLemari} >= 0`),
  check("opname_baris_selisih_beralasan", sql`${t.diLemari} = ${t.menurutCatatan} or ${t.alasan} is not null`),
]);
