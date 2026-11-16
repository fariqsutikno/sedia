import { boolean, check, date, foreignKey, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { kolomJejak } from "../kolom";
import { pengguna } from "./orang";

/** Surat istirahat 1-3 hari (docs/prd-ukk/halaman/pemeriksaan.md, stepper "1–3, bawaan 1"). */
export const HARI_SURAT_MAKS = 3;

export const jenisPasien = pgEnum("jenis_pasien", ["mahasiswi", "pegawai", "tamu"]);
export const jenisKelamin = pgEnum("jenis_kelamin", ["p", "l"]);
export const statusPasien = pgEnum("status_pasien", ["aktif", "alumni", "nonaktif"]);
export const sumberPasien = pgEnum("sumber_pasien", ["impor", "manual"]);
export const hasilKunjungan = pgEnum("hasil_kunjungan", ["kembali", "istirahat", "rujuk", "cukup", "datang"]);
export const statusKunjungan = pgEnum("status_kunjungan", ["berjalan", "jeda", "selesai", "batal"]);

export const pasien = pgTable("pasien", {
  ...kolomJejak(),
  jenis: jenisPasien("jenis").notNull(),
  nomorIdentitas: text("nomor_identitas").notNull(),
  nama: text("nama").notNull(),
  unit: text("unit").notNull(), // prodi atau jabatan
  angkatan: integer("angkatan"),
  asrama: text("asrama"),
  kamar: text("kamar"),
  jenisKelamin: jenisKelamin("jenis_kelamin"),
  tanggalLahir: date("tanggal_lahir"),
  tempatLahir: text("tempat_lahir"),
  alamat: text("alamat"),
  hp: text("hp"),
  golonganDarah: text("golongan_darah"),
  alergi: text("alergi").array(), // null = belum dijawab, [] = tidak ada
  kondisiKronis: text("kondisi_kronis").array(), // sama dengan alergi
  status: statusPasien("status").notNull().default("aktif"),
  sumber: sumberPasien("sumber").notNull(),
  terakhirDiimpor: timestamp("terakhir_diimpor", { withTimezone: true }),
}, (t) => [
  unique("pasien_identitas_uniq").on(t.klinikId, t.nomorIdentitas),
  unique("pasien_klinik_id_uniq").on(t.klinikId, t.id), // sasaran FK komposit
]);

export const wali = pgTable("wali", {
  ...kolomJejak(),
  pasienId: uuid("pasien_id").notNull(),
  urutan: integer("urutan").notNull(),
  hubungan: text("hubungan").notNull(),
  nama: text("nama").notNull(),
  hp: text("hp").notNull(),
  setujuDikabari: boolean("setuju_dikabari").notNull(),
}, (t) => [
  unique("wali_urutan_uniq").on(t.pasienId, t.urutan),
  foreignKey({ name: "wali_pasien_fk", columns: [t.klinikId, t.pasienId], foreignColumns: [pasien.klinikId, pasien.id] }),
  check("wali_urutan_positif", sql`${t.urutan} >= 1`),
]);

export const kunjungan = pgTable("kunjungan", {
  ...kolomJejak(),
  pasienId: uuid("pasien_id").notNull(),
  nomorAntrean: text("nomor_antrean"),
  mulai: timestamp("mulai", { withTimezone: true }).notNull(),
  selesai: timestamp("selesai", { withTimezone: true }),
  vital: jsonb("vital"),
  keluhan: text("keluhan"),
  kodePenyakit: text("kode_penyakit").array(),
  catatan: text("catatan"),
  tindakan: text("tindakan").array(),
  hasil: hasilKunjungan("hasil"),
  hariSurat: integer("hari_surat"),
  rujukTujuan: text("rujuk_tujuan"),
  alasanRujuk: text("alasan_rujuk"),
  kabariWali: boolean("kabari_wali"),
  status: statusKunjungan("status").notNull(),
  alasanBatal: text("alasan_batal"),
  darurat: boolean("darurat").notNull().default(false),
  alasanDarurat: text("alasan_darurat"),
  perawatId: uuid("perawat_id"),
}, (t) => [
  index("kunjungan_pasien_idx").on(t.klinikId, t.pasienId, t.mulai),
  foreignKey({ name: "kunjungan_pasien_fk", columns: [t.klinikId, t.pasienId], foreignColumns: [pasien.klinikId, pasien.id] }),
  foreignKey({ name: "kunjungan_perawat_fk", columns: [t.klinikId, t.perawatId], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  check("kunjungan_hari_surat_valid", sql`${t.hariSurat} is null or ${t.hariSurat} between 1 and ${sql.raw(String(HARI_SURAT_MAKS))}`),
  check("kunjungan_selesai_setelah_mulai", sql`${t.selesai} is null or ${t.selesai} >= ${t.mulai}`),
]);
