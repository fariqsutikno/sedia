import { boolean, check, date, integer, jsonb, numeric, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { kolomJejak } from "../kolom";
import { kelompokPenyakit, obat } from "./obat";

// Derived/AI tables: rewritten by upsert on the natural unique key, never part of the append-only triggers (0004).
const angka = (nama: string) => numeric(nama, { precision: 12, scale: 2 });

export const kodeKejadian = pgEnum("kode_kejadian", [
  "musim_hujan", "ujian", "libur_akademik", "orientasi", "ramadan", "libur_nasional", "vaksinasi", "lokal",
]);
// Worker faktor.TAHAP_* mirror these values.
export const tahapPerkiraan = pgEnum("tahap_perkiraan", ["Stok minimum", "Rata-rata pemakaian", "Perkiraan SEDIA"]);
export const sumberRiwayat = pgEnum("sumber_riwayat", ["impor", "contoh"]);
export const statusSinonim = pgEnum("status_sinonim", ["bawaan", "dikonfirmasi", "usulan"]);

// [ASUMSI] Q41: visit history until `kunjungan` exists (Rencana 3).
export const riwayatKunjungan = pgTable("riwayat_kunjungan", {
  ...kolomJejak(),
  tanggal: date("tanggal").notNull(),
  kodeIcd10: text("kode_icd10").notNull(),
  penjamin: text("penjamin"),
  sumber: sumberRiwayat("sumber").notNull(),
  tekstAsli: text("teks_asli"),
  kategoriPasien: text("kategori_pasien"),
});

// Diagnosis text (normalised key) -> ICD-10 code; kodeIcd10 null = not a visit.
export const diagnosaSinonim = pgTable("diagnosa_sinonim", {
  ...kolomJejak(),
  kunci: text("kunci").notNull(),
  kodeIcd10: text("kode_icd10"),
  status: statusSinonim("status").notNull(),
}, (t) => [unique("diagnosa_sinonim_uniq").on(t.klinikId, t.kunci)]);

export const kalenderKejadian = pgTable("kalender_kejadian", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  kodeJenis: kodeKejadian("kode_jenis").notNull(),
  mulai: date("mulai").notNull(),
  selesai: date("selesai").notNull(),
  berulang: boolean("berulang").notNull(),
  tutup: boolean("tutup").notNull().default(false),
  pengaruh: jsonb("pengaruh"),
});

export const aggKunjunganMingguan = pgTable("agg_kunjungan_mingguan", {
  ...kolomJejak(),
  kelompokId: uuid("kelompok_id").notNull().references(() => kelompokPenyakit.id),
  minggu: date("minggu").notNull(),
  jumlah: integer("jumlah"), // null = unknown week (not zero)
  hariBuka: integer("hari_buka").notNull(),
  outlier: boolean("outlier").notNull(),
}, (t) => [unique("agg_kunjungan_mingguan_uniq").on(t.klinikId, t.kelompokId, t.minggu)]);

// [ASUMSI] Q42: substitution/unmet columns stay 0 until Rencana 3.
export const aggPemakaianHarian = pgTable("agg_pemakaian_harian", {
  ...kolomJejak(),
  obatId: uuid("obat_id").notNull().references(() => obat.id),
  tanggal: date("tanggal").notNull(),
  keluarPelayanan: angka("keluar_pelayanan").notNull(),
  takTerlayani: angka("tak_terlayani").notNull(),
  keluarSebagaiPengganti: angka("keluar_sebagai_pengganti").notNull(),
  penggantiUntukIni: angka("pengganti_untuk_ini").notNull(),
  kebutuhanNyata: angka("kebutuhan_nyata").notNull(),
}, (t) => [unique("agg_pemakaian_harian_uniq").on(t.klinikId, t.obatId, t.tanggal)]);

export const perkiraan = pgTable("perkiraan", {
  ...kolomJejak(),
  kelompokId: uuid("kelompok_id").notNull().references(() => kelompokPenyakit.id),
  minggu: date("minggu").notNull(),
  h: integer("h").notNull(),
  angka: angka("angka").notNull(),
  batasBawah: angka("batas_bawah").notNull(),
  batasAtas: angka("batas_atas").notNull(),
  model: text("model").notNull(),
  modelVersi: integer("model_versi").notNull(),
  kasar: boolean("kasar").notNull(),
}, (t) => [
  unique("perkiraan_uniq").on(t.klinikId, t.kelompokId, t.minggu),
  check("perkiraan_h_chk", sql`${t.h} between 1 and 4`),
]);

export const backtest = pgTable("backtest", {
  ...kolomJejak(),
  kelompokId: uuid("kelompok_id").notNull().references(() => kelompokPenyakit.id),
  model: text("model").notNull(),
  wape: numeric("wape", { precision: 8, scale: 4 }).notNull(),
  cakupanRentang: numeric("cakupan_rentang", { precision: 6, scale: 4 }).notNull(),
  pinball10: numeric("pinball_10", { precision: 12, scale: 4 }).notNull(),
  pinball90: numeric("pinball_90", { precision: 12, scale: 4 }).notNull(),
  wapeH112: numeric("wape_h1_12", { precision: 8, scale: 4 }).notNull(),
  cakupanH112: integer("cakupan_h1_12").notNull(), // weeks covered, out of 12
  nOrigin: integer("n_origin").notNull(),
  periode: text("periode").notNull(),
  dipilih: boolean("dipilih").notNull(),
  runDate: date("run_date").notNull(),
}, (t) => [unique("backtest_uniq").on(t.klinikId, t.kelompokId, t.model, t.runDate)]);

export const modelRegistry = pgTable("model_registry", {
  ...kolomJejak(),
  kelompokId: uuid("kelompok_id").notNull().references(() => kelompokPenyakit.id),
  modelKode: text("model_kode").notNull(),
  params: jsonb("params").notNull(),
  trainedAt: timestamp("trained_at", { withTimezone: true }).notNull(),
  dataFrom: date("data_from").notNull(),
  dataTo: date("data_to").notNull(),
  dataHash: text("data_hash").notNull(),
  metrics: jsonb("metrics").notNull(),
  artifactUri: text("artifact_uri"),
  dipilih: boolean("dipilih").notNull(),
  versi: integer("versi").notNull(),
});

export const faktorKelompok = pgTable("faktor_kelompok", {
  ...kolomJejak(),
  kelompokId: uuid("kelompok_id").notNull().references(() => kelompokPenyakit.id),
  faktor: numeric("faktor", { precision: 6, scale: 3 }).notNull(),
  alasan: text("alasan").notNull(),
  tahap: tahapPerkiraan("tahap").notNull(),
  dihitungPada: timestamp("dihitung_pada", { withTimezone: true }).notNull(),
}, (t) => [unique("faktor_kelompok_uniq").on(t.klinikId, t.kelompokId)]);

export const jobRun = pgTable("job_run", {
  ...kolomJejak(),
  job: text("job").notNull(),
  runDate: date("run_date").notNull(),
  status: text("status", { enum: ["berjalan", "berhasil", "gagal"] }).notNull(),
  mulai: timestamp("mulai", { withTimezone: true }).notNull(),
  selesai: timestamp("selesai", { withTimezone: true }),
  baris: integer("baris"),
  galat: text("galat"),
}, (t) => [unique("job_run_uniq").on(t.klinikId, t.job, t.runDate)]);
