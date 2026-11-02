import { boolean, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { kolomJejak } from "../kolom";

export const jenisPaket = pgEnum("jenis_paket", ["bawaan", "klinik"]);

export const paket = pgTable("paket", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  jenis: jenisPaket("jenis").notNull(),
  dariPaketId: uuid("dari_paket_id"),
  izin: jsonb("izin").notNull().default({}), // menu -> none|lihat|kerjakan|setujui
  diubahDariBawaan: boolean("diubah_dari_bawaan").notNull().default(false),
});

export const pengguna = pgTable("pengguna", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  username: text("username").notNull(),
  passwordHash: text("password_hash").notNull(),
  pinHash: text("pin_hash"),
  telepon: text("telepon"),
  aktif: boolean("aktif").notNull().default(true),
  paketId: uuid("paket_id").references(() => paket.id),
  izinOverride: jsonb("izin_override"),
  lihatRupiah: boolean("lihat_rupiah").notNull().default(false),
  pins: jsonb("pins").notNull().default([]),
  sidebarMini: boolean("sidebar_mini").notNull().default(false),
  gagalMasuk: integer("gagal_masuk").notNull().default(0),
  terkunciSampai: timestamp("terkunci_sampai", { withTimezone: true }),
  dokter: boolean("dokter").notNull().default(false),
  apotekerPj: boolean("apoteker_pj").notNull().default(false),
}, (t) => [unique("pengguna_username_uniq").on(t.klinikId, t.username)]);

export const sesi = pgTable("sesi", {
  ...kolomJejak(),
  penggunaId: uuid("pengguna_id").notNull().references(() => pengguna.id),
  device: text("device"),
  lastActiveAt: timestamp("last_active_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});
