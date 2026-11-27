import { boolean, check, date, foreignKey, index, integer, jsonb, numeric, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { kolomJejak } from "../kolom";
import { obat } from "./obat";
import { pengguna } from "./orang";

/** Surat istirahat 1-3 hari (docs/prd-ukk/halaman/pemeriksaan.md, stepper "1–3, bawaan 1"). */
export const HARI_SURAT_MAKS = 3;

export const jenisPasien = pgEnum("jenis_pasien", ["mahasiswi", "pegawai", "tamu"]);
export const jenisKelamin = pgEnum("jenis_kelamin", ["p", "l"]);
export const statusPasien = pgEnum("status_pasien", ["aktif", "alumni", "nonaktif"]);
export const sumberPasien = pgEnum("sumber_pasien", ["impor", "manual"]);
export const statusAntrean = pgEnum("status_antrean", ["menunggu", "dipanggil", "dilewati", "selesai", "batal"]);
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
  antreanId: uuid("antrean_id"),
  mulai: timestamp("mulai", { withTimezone: true }).notNull(),
  selesai: timestamp("selesai", { withTimezone: true }),
  vital: jsonb("vital"),
  /** Obat yang diminta lebih banyak dari yang diberikan karena stok kurang: [{obatId, diminta, diberikan}]. Bahan "kebutuhan nyata" Perkiraan. */
  takTerlayani: jsonb("tak_terlayani"),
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

/** Satu nomor antrean per orang per hari. Seri A berobat biasa, D darurat, W diwakilkan; urutan tidak dipakai ulang. */
export const antrean = pgTable("antrean", {
  ...kolomJejak(),
  tanggal: date("tanggal").notNull(),
  seri: text("seri").notNull(),
  urut: integer("urut").notNull(),
  pasienId: uuid("pasien_id").notNull(),
  keperluan: text("keperluan").notNull(),
  jamDaftar: timestamp("jam_daftar", { withTimezone: true }).notNull(),
  status: statusAntrean("status").notNull().default("menunggu"),
  /** Kali dipanggil tanpa datang; 2 = Dilewati (konsep §3). */
  kaliPanggil: integer("kali_panggil").notNull().default(0),
  /** Urutan di daftar menunggu; Jeda menaruh nomor di depan dengan nilai terkecil. */
  posisi: integer("posisi").notNull(),
  /** Seri W: teman yang mengambilkan obat (pasienId = yang sakit). */
  diambilOleh: uuid("diambil_oleh"),
}, (t) => [
  unique("antrean_nomor_uniq").on(t.klinikId, t.tanggal, t.seri, t.urut),
  unique("antrean_klinik_id_uniq").on(t.klinikId, t.id),
  index("antrean_hari_idx").on(t.klinikId, t.tanggal, t.status, t.posisi),
  foreignKey({ name: "antrean_pasien_fk", columns: [t.klinikId, t.pasienId], foreignColumns: [pasien.klinikId, pasien.id] }),
  foreignKey({ name: "antrean_pengambil_fk", columns: [t.klinikId, t.diambilOleh], foreignColumns: [pasien.klinikId, pasien.id] }),
  check("antrean_urut_positif", sql`${t.urut} >= 1`),
]);

export const jenisSurat = pgEnum("jenis_surat", ["SK", "RJ"]);

/** Surat yang diterbitkan saat kunjungan selesai: SK istirahat, RJ rujukan. Nomor urut per jenis per bulan; tidak bisa diubah atau dihapus. */
export const suratKunjungan = pgTable("surat_kunjungan", {
  ...kolomJejak(),
  kunjunganId: uuid("kunjungan_id").notNull().references(() => kunjungan.id),
  jenis: jenisSurat("jenis").notNull(),
  nomor: text("nomor").notNull(),
  /** Kode acak (122 bit) di QR; nomor surat berurutan sehingga tidak boleh jadi alamat publik. */
  kodeCek: text("kode_cek").notNull().default(sql`replace(gen_random_uuid()::text, '-', '')`),
  terbit: timestamp("terbit", { withTimezone: true }).notNull(),
}, (t) => [
  unique("surat_kunjungan_uniq").on(t.kunjunganId, t.jenis),
  unique("surat_nomor_uniq").on(t.klinikId, t.nomor),
  unique("surat_kode_cek_uniq").on(t.kodeCek),
]);

export const aksiSurat = pgEnum("aksi_surat", ["batal", "revisi"]);

/**
 * Jejak surat: pembatalan dan revisi. `surat_kunjungan` tidak pernah berubah (append-only); status dan nomor revisi dibaca dari baris ini.
 * Revisi = terbit ulang bernomor sama dengan akhiran -R{n}; QR (kode_cek) surat lama tetap sah dicek.
 */
export const jejakSurat = pgTable("jejak_surat", {
  ...kolomJejak(),
  suratId: uuid("surat_id").notNull().references(() => suratKunjungan.id),
  aksi: aksiSurat("aksi").notNull(),
  /** Nomor revisi sesudah aksi ini; pembatalan tidak menaikkannya. */
  revisi: integer("revisi").notNull(),
  alasan: text("alasan").notNull(),
}, (t) => [
  unique("jejak_surat_uniq").on(t.suratId, t.aksi, t.revisi),
  index("jejak_surat_idx").on(t.klinikId, t.suratId),
  check("jejak_surat_alasan_isi", sql`length(trim(${t.alasan})) > 0`),
]);

/** Isi klinis kunjungan yang bisa dikoreksi. Obat dan hasil berupa teks catatan: stok dan biaya tidak ikut berubah. */
export type IsiKoreksi = { kodePenyakit: string[]; obat: string; hasil: string };

/** Versi koreksi kunjungan (append-only). Baris `kunjungan` dan `kunjungan_obat` tidak disentuh; isi terkini = `sesudah` koreksi terbaru. */
export const koreksiKunjungan = pgTable("koreksi_kunjungan", {
  ...kolomJejak(),
  kunjunganId: uuid("kunjungan_id").notNull().references(() => kunjungan.id),
  sebelum: jsonb("sebelum").$type<IsiKoreksi>().notNull(),
  sesudah: jsonb("sesudah").$type<IsiKoreksi>().notNull(),
  alasan: text("alasan").notNull(),
}, (t) => [
  index("koreksi_kunjungan_idx").on(t.klinikId, t.kunjunganId, t.createdAt),
  check("koreksi_kunjungan_alasan_isi", sql`length(trim(${t.alasan})) > 0`),
]);

export const kunjunganObat = pgTable("kunjungan_obat", {
  ...kolomJejak(),
  kunjunganId: uuid("kunjungan_id").notNull().references(() => kunjungan.id),
  obatId: uuid("obat_id").notNull().references(() => obat.id),
  jumlah: numeric("jumlah", { precision: 12, scale: 2 }).notNull(),
  aturan: text("aturan").notNull(),
}, (t) => [
  unique("kunjungan_obat_uniq").on(t.kunjunganId, t.obatId),
  check("kunjungan_obat_jumlah_positif", sql`${t.jumlah} > 0`),
]);
