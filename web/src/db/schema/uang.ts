import { bigint, check, foreignKey, date, integer, pgEnum, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { kolomJejak } from "../kolom";
import { pengguna } from "./orang";
import { nota } from "./belanja";
import { pemasok } from "./pengadaan";

export const pembagianAnggaran = pgEnum("pembagian_anggaran", ["pola", "rata"]);
export const caraGanti = pgEnum("cara_ganti_talangan", ["transfer", "tunai"]);

// Tambah-saja: versi baru tiap revisi, yang berlaku = nomor tertinggi (anggaran.md §7).
export const anggaranVersi = pgTable("anggaran_versi", {
  ...kolomJejak(),
  tahun: integer("tahun").notNull(), // tahun kalender bulan pertama tahun anggaran
  /** Hari pertama tahun anggaran; kosong pada baris sebelum migrasi 0026 = 1 Januari `tahun`. Dibaca lewat `awalTahunAnggaran`. */
  mulai: date("mulai"),
  nomor: integer("nomor").notNull(), // 0 = penetapan awal
  nilai: bigint("nilai", { mode: "number" }).notNull(),
  pembagian: pembagianAnggaran("pembagian").notNull(),
  tanggal: date("tanggal").notNull(),
  oleh: uuid("oleh").notNull(),
  alasan: text("alasan").notNull(),
}, (t) => [
  uniqueIndex("anggaran_versi_uniq").on(t.klinikId, sql`coalesce(${t.mulai}, make_date(${t.tahun}, 1, 1))`, t.nomor),
  foreignKey({ name: "anggaran_versi_oleh_fk", columns: [t.klinikId, t.oleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  check("anggaran_versi_nilai_nonnegatif", sql`${t.nilai} >= 0`),
  check("anggaran_versi_nomor_nonnegatif", sql`${t.nomor} >= 0`),
  check("anggaran_versi_alasan_terisi", sql`${t.alasan} <> ''`),
]);

/** Hari pertama tahun anggaran sebuah baris `anggaran_versi` (satu-satunya tempat aturan baris lama). */
export const awalTahunAnggaran = sql<string>`coalesce(${anggaranVersi.mulai}, make_date(${anggaranVersi.tahun}, 1, 1))`;

export const danaMasuk = pgTable("dana_masuk", {
  ...kolomJejak(),
  tanggal: date("tanggal").notNull(),
  keterangan: text("keterangan").notNull(),
  jumlah: bigint("jumlah", { mode: "number" }).notNull(),
  dicatatOleh: uuid("dicatat_oleh").notNull(),
}, (t) => [
  check("dana_masuk_jumlah_positif", sql`${t.jumlah} > 0`),
  foreignKey({ name: "dana_masuk_dicatat_oleh_fk", columns: [t.klinikId, t.dicatatOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
]);

export const talangan = pgTable("talangan", {
  ...kolomJejak(),
  dibayarOleh: uuid("dibayar_oleh").notNull(),
  dibayarPada: timestamp("dibayar_pada", { withTimezone: true }).notNull(),
  nilai: bigint("nilai", { mode: "number" }).notNull(),
  pemasokId: uuid("pemasok_id"), // null = toko yang belum terdaftar sebagai pemasok
  tempatBeli: text("tempat_beli").notNull(), // nama toko apa adanya, juga bila pemasokId terisi
  nomorNota: text("nomor_nota"),
  notaId: uuid("nota_id"),
  digantiCara: caraGanti("diganti_cara"),
  digantiPada: date("diganti_pada"),
  digantiOleh: uuid("diganti_oleh"),
}, (t) => [
  foreignKey({ name: "talangan_dibayar_oleh_fk", columns: [t.klinikId, t.dibayarOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  foreignKey({ name: "talangan_diganti_oleh_fk", columns: [t.klinikId, t.digantiOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  foreignKey({ name: "talangan_nota_fk", columns: [t.klinikId, t.notaId], foreignColumns: [nota.klinikId, nota.id] }),
  foreignKey({ name: "talangan_pemasok_fk", columns: [t.klinikId, t.pemasokId], foreignColumns: [pemasok.klinikId, pemasok.id] }),
  check("talangan_nilai_positif", sql`${t.nilai} > 0`),
  check("talangan_diganti_utuh", sql`(${t.digantiCara} is null and ${t.digantiPada} is null and ${t.digantiOleh} is null) or (${t.digantiCara} is not null and ${t.digantiPada} is not null and ${t.digantiOleh} is not null)`),
]);

export const lpjBulanan = pgTable("lpj_bulanan", {
  ...kolomJejak(),
  tahun: integer("tahun").notNull(),
  bulan: integer("bulan").notNull(),
  diserahkanPada: date("diserahkan_pada"),
  diserahkanKepada: text("diserahkan_kepada"),
  dicatatOleh: uuid("dicatat_oleh"),
}, (t) => [
  foreignKey({ name: "lpj_bulanan_dicatat_oleh_fk", columns: [t.klinikId, t.dicatatOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  check("lpj_diserahkan_utuh", sql`(${t.diserahkanPada} is null and ${t.diserahkanKepada} is null and ${t.dicatatOleh} is null) or (${t.diserahkanPada} is not null and ${t.diserahkanKepada} is not null and ${t.dicatatOleh} is not null)`),
  unique("lpj_bulanan_uniq").on(t.klinikId, t.tahun, t.bulan),
  check("lpj_bulan_1_12", sql`${t.bulan} between 1 and 12`),
]);
