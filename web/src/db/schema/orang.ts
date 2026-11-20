import { boolean, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { kolomJejak } from "../kolom";

export const jenisPaket = pgEnum("jenis_paket", ["bawaan", "klinik"]);

export const paket = pgTable("paket", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  jenis: jenisPaket("jenis").notNull(),
  dariPaketId: uuid("dari_paket_id"),
  izin: jsonb("izin").notNull().default({}), // menu -> none|lihat|kerjakan|setujui
  diubahDariBawaan: boolean("diubah_dari_bawaan").notNull().default(false),
  kunci: text("kunci"), // peran bawaan, mis. 'perawat', 'keuangan'; null untuk paket lama
  halaman: jsonb("halaman").$type<string[]>().notNull().default([]), // id halaman menu yang boleh
  menuHp: jsonb("menu_hp").$type<string[]>().notNull().default([]), // 4 jalan pintas HP
}, (t) => [unique("paket_kunci_uniq").on(t.klinikId, t.kunci)]); // null tidak bentrok, hanya kunci terisi yang unik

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
  namaPendek: text("nama_pendek"),
  jabatan: text("jabatan"),
  wajibGantiSandi: boolean("wajib_ganti_sandi").notNull().default(false), // sandi sementara (akun baru atau diatur ulang orang lain): wajib diganti sendiri sebelum apa pun
  pinGagal: integer("pin_gagal").notNull().default(0),
  pinTerkunciSampai: timestamp("pin_terkunci_sampai", { withTimezone: true }),
}, (t) => [unique("pengguna_username_uniq").on(t.klinikId, t.username), unique("pengguna_klinik_id_uniq").on(t.klinikId, t.id)]);

export const sesi = pgTable("sesi", {
  ...kolomJejak(),
  penggunaId: uuid("pengguna_id").notNull().references(() => pengguna.id),
  device: text("device"),
  ip: text("ip"),
  tokenHash: text("token_hash").notNull(), // sha256 hex of the cookie token; the token itself is never stored
  csrfHash: text("csrf_hash").notNull(), // sha256 hex of the CSRF token bound to this session
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), // absolute lifetime
  lastActiveAt: timestamp("last_active_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, (t) => [unique("sesi_token_hash_uniq").on(t.tokenHash), index("sesi_pengguna_idx").on(t.penggunaId)]);

// Sign-in attempts; the counters for the IP limit live here so they survive restarts (docs/05-tech.md §9.5).
// klinik_id is the all-zero UUID when the clinic could not be determined (unknown username, several clinics).
export const percobaanMasuk = pgTable("percobaan_masuk", {
  ...kolomJejak(),
  ip: text("ip").notNull(),
  username: text("username").notNull(),
  waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  berhasil: boolean("berhasil").notNull(),
}, (t) => [index("percobaan_ip_idx").on(t.ip, t.waktu), index("percobaan_username_idx").on(t.username, t.waktu)]);

// docs/04-data-rules.md §7.2
export const notifikasi = pgTable("notifikasi", {
  ...kolomJejak(),
  penggunaId: uuid("pengguna_id").notNull().references(() => pengguna.id),
  jenis: text("jenis").notNull(),
  judul: text("judul").notNull(),
  link: text("link"),
  dibaca: boolean("dibaca").notNull().default(false),
}, (t) => [index("notifikasi_pengguna_idx").on(t.penggunaId, t.dibaca)]);
